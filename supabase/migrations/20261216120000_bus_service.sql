-- Autoconfirmed passenger signups are not evidence of mailbox ownership.
create table private.staff_mail (
  id uuid primary key references auth.users on delete cascade,
  email text not null
);
revoke all on private.staff_mail from public,anon,authenticated;
-- Preserve staff who completed signup under the previous confirmation policy.
insert into private.staff_mail
select u.id,u.email from auth.users u join public.profiles p on p.id=u.id
where u.email_confirmed_at is not null and u.email is not null and
(p.role in ('ADMIN','DRIVER') or exists(select from public.drivers d where d.id=p.id));

create function private.staff_verified() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select from private.staff_mail m join auth.users u on u.id=m.id and m.email=u.email
    where m.id=auth.uid())
$$;
create or replace function private.confirm_staff() returns boolean language plpgsql security definer set search_path='' as $$
begin
  if auth.jwt()->'amr' @> '[{"method":"magiclink"}]'::jsonb then
    insert into private.staff_mail(id,email)
      select id,email from auth.users where id=auth.uid() and email=auth.jwt()->>'email'
      and email_confirmed_at is not null
      on conflict(id) do update set email=excluded.email;
  end if;
  return private.staff_verified();
end $$;
create function public.confirm_staff() returns boolean language sql security invoker set search_path=''
as $$ select private.confirm_staff() $$;
create function public.staff_verified() returns boolean language sql stable security invoker set search_path=''
as $$ select private.staff_verified() $$;
revoke all on function private.staff_verified(),public.staff_verified(),private.confirm_staff(),public.confirm_staff() from public,anon;
grant execute on function private.staff_verified(),public.staff_verified(),private.confirm_staff(),public.confirm_staff() to authenticated;
alter policy apply on public.drivers with check(id=(select auth.uid()) and status='pending' and (select private.staff_verified()));
create or replace function private.is_admin() returns boolean language sql stable security definer set search_path='' as $$
  select coalesce(auth.jwt()->>'aal'='aal2',false) and private.staff_verified()
    and exists(select from public.profiles where id=auth.uid() and role='ADMIN')
$$;

-- Multiple choices per driver, exclusive vehicle reservations and one active trip.
alter function private.manage_transit(text,jsonb) rename to manage_resource;
revoke execute on function private.manage_resource(text,jsonb) from authenticated;
create function private.manage_transit(kind text,fields jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  driver uuid;
  bus uuid;
  line uuid;
  job uuid;
begin
  if not private.is_admin() then raise insufficient_privilege; end if;
  if kind <> 'assign' then return private.manage_resource(kind,fields); end if;
  driver := (fields->>'driver_id')::uuid;
  bus := (fields->>'vehicle_id')::uuid;
  line := (fields->>'route_id')::uuid;
  perform 1 from public.drivers d join public.profiles p on p.id=d.id
    join public.vehicles v on v.id=bus join public.routes r on r.id=line and r.operator_id=v.operator_id
    where d.id=driver and d.status='approved' and p.role='DRIVER' and v.active and r.active
    and not exists(select from private.simulators s where s.vehicle_id=bus or s.driver_id=driver)
    for update of d,v,r;
  if not found or exists(select from public.driver_assignments where vehicle_id=bus and
    (valid_until is null or valid_until>now())) then raise exception 'Unavailable'; end if;
  insert into public.driver_assignments(driver_id,vehicle_id,route_id) values(driver,bus,line) returning id into job;
  insert into public.audit_logs(actor_id,operation,resource,resource_id) values(auth.uid(),'create','assign',job);
  return job;
end $$;
revoke all on function private.manage_transit(text,jsonb) from public,anon;
grant execute on function private.manage_transit(text,jsonb) to authenticated;
create or replace function public.manage_transit(kind text,fields jsonb) returns uuid language sql security invoker
set search_path='' as $$ select private.manage_transit(kind,fields) $$;

-- Keep one summary per bus and line. Never publish driver or trip identifiers.
create table private.bus_cycles (
  vehicle uuid references public.vehicles on delete cascade,
  line uuid references public.routes on delete cascade,
  origin uuid references public.stops on delete cascade,
  journey uuid not null,
  at_stop timestamptz,
  departed timestamptz,
  returned timestamptz,
  elapsed integer,
  primary key(vehicle,line)
);
revoke all on private.bus_cycles from public,anon,authenticated;
create function private.record_cycle() returns trigger language plpgsql security definer set search_path='' as $$
declare
  first_stop uuid;
  meters float8;
  state private.bus_cycles%rowtype;
begin
  if new.source='simulator' or new.accuracy_m>50 then return new; end if;
  select s.id,extensions.st_distance(s.location,extensions.st_setsrid(
    extensions.st_makepoint(new.longitude,new.latitude),4326)::extensions.geography)
    into first_stop,meters from public.route_stops rs join public.stops s on s.id=rs.stop_id
    where rs.route_id=new.route_id order by rs.position limit 1;
  if not found then return new; end if;
  select * into state from private.bus_cycles where vehicle=new.vehicle_id and line=new.route_id;
  if not found or state.origin<>first_stop then
    insert into private.bus_cycles(vehicle,line,origin,journey) values(new.vehicle_id,new.route_id,first_stop,new.trip_id)
    on conflict(vehicle,line) do update set origin=first_stop,journey=new.trip_id,at_stop=null,departed=null,returned=null,elapsed=null
    returning * into state;
  elsif state.journey<>new.trip_id then
    state.at_stop:=null;
    state.departed:=null;
    update private.bus_cycles set journey=new.trip_id,at_stop=null,departed=null
      where vehicle=new.vehicle_id and line=new.route_id;
  end if;
  if meters<=75 then
    if state.departed is not null and new.recorded_at>state.departed then
      update private.bus_cycles set returned=new.recorded_at,
        elapsed=round(extract(epoch from new.recorded_at-state.departed)),departed=null,at_stop=new.recorded_at
        where vehicle=new.vehicle_id and line=new.route_id;
    else
      update private.bus_cycles set at_stop=new.recorded_at where vehicle=new.vehicle_id and line=new.route_id;
    end if;
  elsif meters>=200 and state.at_stop is not null then
    update private.bus_cycles set departed=state.at_stop,at_stop=null where vehicle=new.vehicle_id and line=new.route_id;
  end if;
  return new;
end $$;
revoke all on function private.record_cycle() from public,anon,authenticated;
create trigger record_bus_cycle after insert or update on public.live_positions
for each row execute function private.record_cycle();

create or replace function private.bus_directory(city uuid) returns table(id uuid,name text,route uuid,returned timestamptz,elapsed integer)
language sql stable security definer set search_path='' as $$
  select v.id,v.code,a.route_id,c.returned,c.elapsed from public.vehicles v
  join lateral (
    select route_id from public.driver_assignments
    where vehicle_id=v.id and valid_from<=now()
    order by (valid_until is null or valid_until>now()) desc, valid_from desc,id limit 1
  ) a on true
  join public.routes r on r.id=a.route_id and r.operator_id=v.operator_id
  left join private.bus_cycles c on c.vehicle=v.id and c.line=r.id and c.origin=(
    select stop_id from public.route_stops where route_id=r.id order by position limit 1)
  where private.has_profile() and v.active and r.active and r.city_id=city
    and not exists(select from private.simulators s where s.vehicle_id=v.id)
  order by v.code,v.id
$$;
create function public.bus_directory(city uuid) returns table(id uuid,name text,route uuid,returned timestamptz,elapsed integer)
language sql stable security invoker set search_path='' as $$ select * from private.bus_directory(city) $$;
revoke all on function private.bus_directory(uuid),public.bus_directory(uuid) from public,anon;
grant execute on function private.bus_directory(uuid),public.bus_directory(uuid) to authenticated;
notify pgrst,'reload schema';
