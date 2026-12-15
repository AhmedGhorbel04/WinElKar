-- Empty in production. Only a database owner may provision a simulator pair.
create table private.simulators (
  vehicle_id uuid primary key references public.vehicles,
  driver_id uuid unique not null references public.drivers
);
revoke all on private.simulators from public, anon, authenticated;

create table private.gps_policy (
  singleton boolean primary key default true check(singleton),
  sample_interval interval not null check(sample_interval>interval '0'),
  retention interval not null check(retention>=sample_interval)
);
insert into private.gps_policy values(true,interval '1 minute',interval '7 days');
revoke all on private.gps_policy from public,anon,authenticated;
create function private.expire_positions() returns void language sql set search_path='' as $$
  delete from public.position_history where recorded_at<now()-(select retention from private.gps_policy);
  delete from public.live_positions where recorded_at<now()-interval '1 hour';
$$;
revoke all on function private.expire_positions() from public,anon,authenticated;
do $$ begin
  if exists(select from pg_available_extensions where name='pg_cron')
      and 'pg_cron'=any(string_to_array(replace(current_setting('shared_preload_libraries'),' ',''),',')) then
    create extension if not exists pg_cron;
  end if;
  if exists(select from pg_extension where extname='pg_cron') then
    perform cron.schedule('expire-gps','0 * * * *','select private.expire_positions()');
  end if;
end $$;

create function private.ingest_position(fix jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare
  actor uuid := auth.uid();
  vehicle uuid;
  trip uuid;
  route uuid;
  stamp timestamptz;
  lat float8;
  lon float8;
  accuracy float8;
  speed float8;
  bearing float8;
  previous public.live_positions%rowtype;
  point extensions.geography;
  simulated boolean;
begin
  if actor is null then return 'forbidden'; end if;
  if fix is null or jsonb_typeof(fix) <> 'object' or pg_column_size(fix)>4096
    or not (fix ?& array['vehicle_id','trip_id','latitude','longitude','accuracy_m','speed_kmh','heading','recorded_at','source'])
    or exists(select from jsonb_each(fix) e where
      case when e.key in ('vehicle_id','trip_id','recorded_at','source') then jsonb_typeof(e.value)<>'string'
           when e.key in ('latitude','longitude','accuracy_m','speed_kmh','heading') then jsonb_typeof(e.value)<>'number'
           else true end)
    or fix->>'recorded_at' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}([.][0-9]{1,6})?Z$'
    then return 'invalid'; end if;
  vehicle := (fix->>'vehicle_id')::uuid;
  trip := (fix->>'trip_id')::uuid;
  stamp := (fix->>'recorded_at')::timestamptz;
  lat := (fix->>'latitude')::float8;
  lon := (fix->>'longitude')::float8;
  accuracy := (fix->>'accuracy_m')::float8;
  speed := (fix->>'speed_kmh')::float8;
  bearing := (fix->>'heading')::float8;
  if lat not between -90 and 90 or lon not between -180 and 180
    or accuracy not between 0 and 100 or speed not between 0 and 150
    or bearing<0 or bearing::real>=360 then return 'invalid'; end if;
  if stamp not between now()-interval '120 seconds' and now()+interval '5 seconds'
    then return 'timestamp'; end if;

  -- Serialize submissions, including the first fix when no live row exists.
  select a.route_id into route from public.trips t
    join public.driver_assignments a on a.id=t.assignment_id
    join public.drivers d on d.id=t.driver_id
    join public.profiles p on p.id=d.id
    join public.vehicles v on v.id=t.vehicle_id
    join public.routes r on r.id=a.route_id and r.operator_id=v.operator_id
    where t.id=trip and t.vehicle_id=vehicle and t.driver_id=actor
      and p.role='DRIVER' and d.status='approved' and v.active and r.active
      and t.ended_at is null and t.started_at<=least(stamp,now())
      and a.valid_from<=least(stamp,now())
      and (a.valid_until is null or a.valid_until>greatest(now(),stamp))
    for update of t for share of a,d,p,v,r;
  if not found then return 'forbidden'; end if;
  simulated := exists(select from private.simulators s where s.vehicle_id=vehicle and s.driver_id=actor);
  if (fix->>'source') <> (case when simulated then 'simulator' else 'driver_phone' end)
    or (not simulated and exists(select from private.simulators s where s.vehicle_id=vehicle or s.driver_id=actor))
    then return 'forbidden'; end if;

  point := extensions.st_setsrid(extensions.st_makepoint(lon,lat),4326)::extensions.geography;
  select * into previous from public.live_positions where vehicle_id=vehicle;
  if found then
    if stamp<=previous.recorded_at then return 'replay'; end if;
    if now()-previous.updated_at<interval '2 seconds' then return 'rate'; end if;
    if extensions.st_distance(point,extensions.st_setsrid(
      extensions.st_makepoint(previous.longitude,previous.latitude),4326)::extensions.geography)
      > (150.0/3.6)*extract(epoch from stamp-previous.recorded_at)+accuracy+previous.accuracy_m
      then return 'movement'; end if;
  end if;
  insert into public.live_positions(vehicle_id,route_id,trip_id,latitude,longitude,heading,speed_kmh,accuracy_m,recorded_at,source)
  values(vehicle,route,trip,lat,lon,bearing,speed,accuracy,stamp,fix->>'source')
  on conflict(vehicle_id) do update set route_id=excluded.route_id,trip_id=excluded.trip_id,
    latitude=excluded.latitude,longitude=excluded.longitude,heading=excluded.heading,
    speed_kmh=excluded.speed_kmh,accuracy_m=excluded.accuracy_m,recorded_at=excluded.recorded_at,source=excluded.source;
  if not exists(select from public.position_history where trip_id=trip and
      recorded_at>stamp-(select sample_interval from private.gps_policy)) then
    insert into public.position_history(trip_id,location,recorded_at) values(trip,point,stamp);
  end if;
  return 'accepted';
exception when data_exception or check_violation then return 'invalid';
end $$;
revoke all on function private.ingest_position(jsonb) from public,anon;
grant execute on function private.ingest_position(jsonb) to authenticated;
create function public.ingest_position(fix jsonb) returns text language sql security invoker
set search_path='' as $$ select private.ingest_position(fix) $$;
revoke all on function public.ingest_position(jsonb) from public,anon;
grant execute on function public.ingest_position(jsonb) to authenticated;

create function private.clear_trip_position() returns trigger language plpgsql security definer
set search_path='' as $$
begin
  delete from public.live_positions where trip_id=new.id;
  return new;
end $$;
revoke all on function private.clear_trip_position() from public,anon,authenticated;
create trigger clear_position after update of ended_at on public.trips
for each row when (new.ended_at is not null) execute function private.clear_trip_position();

do $$ begin
  if not exists(select from pg_publication_tables where pubname='supabase_realtime'
      and schemaname='public' and tablename='live_positions') then
    alter publication supabase_realtime add table public.live_positions;
  end if;
end $$;
