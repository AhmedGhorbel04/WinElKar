-- Return eligible assignments plus any open trip the caller still needs to end.
create function private.driver_duties() returns jsonb language sql stable
security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'assignment',a.id,'vehicle',v.id,'code',v.code,'line',r.number,'destination',r.destination,
    'trip',t.id,'started',t.started_at,'until',a.valid_until,'eligible',eligibility.allowed)
    order by t.id nulls last,a.valid_from,a.id),'[]'::jsonb)
  from public.driver_assignments a
  join public.drivers d on d.id=a.driver_id
  join public.profiles p on p.id=d.id
  join public.vehicles v on v.id=a.vehicle_id
  join public.routes r on r.id=a.route_id
  left join public.trips t on t.assignment_id=a.id and t.ended_at is null
  cross join lateral (select p.role='DRIVER' and d.status='approved' and v.active and r.active
    and r.operator_id=v.operator_id and a.valid_from<=now()
    and (a.valid_until is null or now()<a.valid_until)
    and not exists(select from private.simulators s where s.driver_id=d.id or s.vehicle_id=v.id)
    as allowed) eligibility
  where d.id=auth.uid() and (eligibility.allowed or t.id is not null)
$$;

create function private.start_trip(assignment uuid) returns uuid language plpgsql
security definer set search_path='' as $$
declare
  target uuid;
  result uuid;
begin
  select a.vehicle_id into target from public.driver_assignments a
    join public.drivers d on d.id=a.driver_id
    join public.profiles p on p.id=d.id
    join public.vehicles v on v.id=a.vehicle_id
    join public.routes r on r.id=a.route_id
    where a.id=assignment and a.driver_id=auth.uid()
    for share of a,d,p,v,r;
  if not found or not exists(select from jsonb_array_elements(private.driver_duties()) duty
    where duty->>'assignment'=assignment::text and (duty->>'eligible')::boolean)
    then return null; end if;
  -- The partial unique indexes serialize competing starts for a driver or vehicle.
  insert into public.trips(assignment_id,vehicle_id,driver_id)
    values(assignment,target,auth.uid()) on conflict do nothing returning id into result;
  return result;
end $$;

create function private.end_trip(trip uuid) returns boolean language plpgsql
security definer set search_path='' as $$
begin
  update public.trips set ended_at=clock_timestamp()
    where id=trip and driver_id=auth.uid() and ended_at is null;
  return found;
end $$;

create function public.driver_duties() returns jsonb language sql security invoker
  set search_path='' as $$ select private.driver_duties() $$;
create function public.start_trip(assignment uuid) returns uuid language sql security invoker
  set search_path='' as $$ select private.start_trip(assignment) $$;
create function public.end_trip(trip uuid) returns boolean language sql security invoker
  set search_path='' as $$ select private.end_trip(trip) $$;
revoke all on function private.driver_duties(),private.start_trip(uuid),private.end_trip(uuid),
  public.driver_duties(),public.start_trip(uuid),public.end_trip(uuid) from public,anon;
grant execute on function private.driver_duties(),private.start_trip(uuid),private.end_trip(uuid),
  public.driver_duties(),public.start_trip(uuid),public.end_trip(uuid) to authenticated;
