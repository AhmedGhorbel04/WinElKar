-- Share only derived distance and smoothed speed. History stays private.
alter table public.live_positions add column recent_speed real, add column along_m double precision;
create function private.measure_position() returns trigger language plpgsql set search_path='' as $$
declare
  point extensions.geometry:=extensions.st_setsrid(extensions.st_makepoint(new.longitude,new.latitude),4326);
begin
  new.recent_speed:=new.speed_kmh;
  if tg_op='UPDATE' and old.trip_id=new.trip_id and new.recorded_at-old.recorded_at<interval '60 seconds' then
    new.recent_speed:=0.5*new.speed_kmh+0.5*coalesce(old.recent_speed,old.speed_kmh,new.speed_kmh);
  end if;
  select extensions.st_length(extensions.st_linesubstring(path,0,extensions.st_linelocatepoint(path,point))::extensions.geography)
    into new.along_m from public.route_shapes where route_id=new.route_id
      and extensions.st_dwithin(path::extensions.geography,point::extensions.geography,100);
  return new;
end $$;
revoke all on function private.measure_position() from public,anon,authenticated;
create trigger measure before insert or update on public.live_positions for each row execute function private.measure_position();

create index on public.reports(user_id,created_at);
create function private.limit_reports() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.user_id is distinct from auth.uid() then raise insufficient_privilege; end if;
  perform 1 from public.profiles where id=auth.uid() for update;
  if (select count(*) from public.reports where user_id=auth.uid() and created_at>now()-interval '10 minutes')>=5
    then raise exception 'Report limit reached'; end if;
  return new;
end $$;
revoke all on function private.limit_reports() from public,anon,authenticated;
create trigger limit_reports before insert on public.reports for each row execute function private.limit_reports();
notify pgrst,'reload schema';
