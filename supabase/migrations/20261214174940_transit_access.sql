-- Return longitude before latitude for GeoJSON and MapLibre. Keep all reads under caller RLS.
create view public.station_points with (security_invoker=true) as
select id,city_id,name_ar,name_fr,name_en,accessible,
       extensions.st_x(location::extensions.geometry) as longitude,
       extensions.st_y(location::extensions.geometry) as latitude
from public.stops;
create view public.route_lines with (security_invoker=true) as
select route_id,extensions.st_asgeojson(path,6)::jsonb as shape
from public.route_shapes;
revoke all on public.station_points,public.route_lines from public,anon,authenticated;
grant select on public.station_points,public.route_lines to authenticated;

-- Audit role changes even when a database owner provisions the first administrator.
create function private.log_role_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into public.audit_logs(actor_id,operation,resource,resource_id)
  values(auth.uid(),old.role || ' -> ' || new.role,'profiles',new.id);
  return new;
end $$;
revoke execute on function private.log_role_change() from public,anon,authenticated;
create trigger role_change after update of role on public.profiles
for each row when (old.role is distinct from new.role)
execute function private.log_role_change();

-- Do not allow a deleted account to keep using its unexpired token for transit reads.
create function private.has_profile() returns boolean
language sql stable security invoker set search_path='' as $$
  select exists(select 1 from public.profiles where id=(select auth.uid()))
$$;
revoke execute on function private.has_profile() from public,anon;
grant execute on function private.has_profile() to authenticated;
do $$
declare target text;
begin
  foreach target in array array['cities','transport_operators','routes','stops','route_stops',
      'route_shapes','service_calendars','live_positions']
  loop
    execute format('alter policy read_transit on public.%I using ((select private.has_profile()))',target);
  end loop;
end $$;
