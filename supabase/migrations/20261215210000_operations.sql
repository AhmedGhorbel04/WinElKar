-- Never grant general table writes to a browser. Check both role and MFA at the RPC boundary.
create function private.manage_transit(kind text, fields jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  target uuid;
  creating boolean;
  city uuid;
  operator uuid;
  lon float8;
  lat float8;
  shape extensions.geometry;
  driver uuid;
  bus uuid;
  line uuid;
  decision text;
  sequence_ids uuid[];
  entry text;
begin
  if not private.is_admin() then raise insufficient_privilege; end if;
  if jsonb_typeof(fields) is distinct from 'object' or pg_column_size(fields)>300000
    then raise exception 'Invalid input'; end if;
  target := nullif(fields->>'id','')::uuid;
  creating := target is null;
  target := coalesce(target,gen_random_uuid());
  for entry in select unnest(case kind
    when 'city' then array['name_ar','name_fr','name_en']
    when 'stop' then array['name_ar','name_fr','name_en','city_id']
    when 'route' then array['name_ar','name_fr','name_en','city_id','operator_id','number','origin','destination','direction']
    when 'operator' then array['name']
    when 'vehicle' then array['code','operator_id']
    else array[]::text[] end)
  loop
    if coalesce(length(btrim(fields->>entry)),0) not between 1 and 120 then raise exception 'Invalid field'; end if;
  end loop;
  if kind in ('city','stop') then
    lon := (fields->>'longitude')::float8;
    lat := (fields->>'latitude')::float8;
    if lon is null or lat is null or lon not between -180 and 180 or lat not between -90 and 90 then raise exception 'Invalid location'; end if;
    shape := extensions.st_setsrid(extensions.st_makepoint(lon,lat),4326);
  end if;
  city := (fields->>'city_id')::uuid;
  operator := (fields->>'operator_id')::uuid;
  case kind
  when 'operator' then
    if creating then insert into public.transport_operators(id,name) values(target,fields->>'name');
    else update public.transport_operators set name=fields->>'name' where id=target; end if;
  when 'city' then
    if creating then insert into public.cities(id,name_ar,name_fr,name_en,center)
      values(target,fields->>'name_ar',fields->>'name_fr',fields->>'name_en',shape::extensions.geography);
    else update public.cities set name_ar=fields->>'name_ar',name_fr=fields->>'name_fr',name_en=fields->>'name_en',center=shape::extensions.geography where id=target; end if;
  when 'stop' then
    if creating then insert into public.stops(id,city_id,name_ar,name_fr,name_en,location,accessible)
      values(target,city,fields->>'name_ar',fields->>'name_fr',fields->>'name_en',shape::extensions.geography,nullif(fields->>'accessible','')::boolean);
    else update public.stops set name_ar=fields->>'name_ar',name_fr=fields->>'name_fr',name_en=fields->>'name_en',
      location=shape::extensions.geography,accessible=nullif(fields->>'accessible','')::boolean where id=target and city_id=city; end if;
  when 'vehicle' then
    if creating then insert into public.vehicles(id,operator_id,code,active) values(target,operator,fields->>'code',(fields->>'active')::boolean);
    else update public.vehicles set code=fields->>'code',active=(fields->>'active')::boolean where id=target and operator_id=operator
      and not exists(select from public.trips where vehicle_id=target and ended_at is null); end if;
  when 'route' then
    if creating then insert into public.routes(id,city_id,operator_id,name_ar,name_fr,name_en,number,origin,destination,direction,active)
      values(target,city,operator,fields->>'name_ar',fields->>'name_fr',fields->>'name_en',fields->>'number',fields->>'origin',
        fields->>'destination',fields->>'direction',(fields->>'active')::boolean);
    else update public.routes set name_ar=fields->>'name_ar',name_fr=fields->>'name_fr',name_en=fields->>'name_en',
      number=fields->>'number',origin=fields->>'origin',destination=fields->>'destination',direction=fields->>'direction',
      active=(fields->>'active')::boolean where id=target and city_id=city and operator_id=operator
      and not exists(select from public.trips t join public.driver_assignments a on a.id=t.assignment_id where a.route_id=target and t.ended_at is null);
    end if;
    if not found then raise exception 'Route unavailable'; end if;
    select array_agg(value::uuid order by ordinality) into sequence_ids
      from jsonb_array_elements_text(fields->'stops') with ordinality;
    if coalesce(cardinality(sequence_ids),0) not between 2 and 500 or
      exists(select from unnest(sequence_ids) s where not exists(select from public.stops where id=s and city_id=city))
      then raise exception 'Invalid stops'; end if;
    delete from public.route_stops where route_id=target;
    insert into public.route_stops(route_id,stop_id,position)
      select target,s,ord from unnest(sequence_ids) with ordinality as ids(s,ord);
    if fields->>'shape' is not null then
      shape := extensions.st_geomfromgeojson(fields->>'shape');
      if extensions.st_geometrytype(shape)<>'ST_LineString' or extensions.st_srid(shape)<>4326
        or not extensions.st_isvalid(shape) or extensions.st_isempty(shape)
        or not extensions.st_coveredby(shape,extensions.st_makeenvelope(-180,-90,180,90,4326))
        then raise exception 'Invalid path'; end if;
      insert into public.route_shapes(route_id,path) values(target,shape)
        on conflict(route_id) do update set path=excluded.path;
    else delete from public.route_shapes where route_id=target;
      perform 1;
    end if;
  when 'review' then
    decision := fields->>'status';
    if decision not in ('approved','rejected') then raise exception 'Invalid status'; end if;
    update public.drivers set status=decision where id=target and status='pending';
    if not found then raise exception 'Already reviewed'; end if;
    update public.profiles set role=case when decision='approved' then 'DRIVER' else 'PASSENGER' end where id=target and role='PASSENGER';
  when 'assign' then
    driver := (fields->>'driver_id')::uuid;
    bus := (fields->>'vehicle_id')::uuid;
    line := (fields->>'route_id')::uuid;
    perform 1 from public.drivers d join public.profiles p on p.id=d.id
      join public.vehicles v on v.id=bus join public.routes r on r.id=line and r.operator_id=v.operator_id
      where d.id=driver and d.status='approved' and p.role='DRIVER' and v.active and r.active
      and not exists(select from private.simulators s where s.vehicle_id=bus or s.driver_id=driver)
      for update of d,v,r;
    if not found or exists(select from public.driver_assignments where (driver_id=driver or vehicle_id=bus)
      and (valid_until is null or valid_until>now())) then raise exception 'Unavailable'; end if;
    insert into public.driver_assignments(id,driver_id,vehicle_id,route_id) values(target,driver,bus,line);
  when 'release' then
    perform 1 from public.driver_assignments where id=target for update;
    update public.driver_assignments set valid_until=clock_timestamp() where id=target and valid_until is null
      and not exists(select from public.trips where assignment_id=target and ended_at is null);
  when 'resolve' then
    update public.reports set resolved=true where id=target and not resolved;
  else raise exception 'Unknown operation';
  end case;
  if not found then raise exception 'Record unavailable'; end if;
  insert into public.audit_logs(actor_id,operation,resource,resource_id)
    values(auth.uid(),coalesce(decision,case when creating then 'create' else 'update' end),kind,target);
  return target;
end $$;
create function public.manage_transit(kind text, fields jsonb) returns uuid language sql security invoker
set search_path='' as $$ select private.manage_transit(kind,fields) $$;
revoke all on function private.manage_transit(text,jsonb),public.manage_transit(text,jsonb) from public,anon;
grant execute on function private.manage_transit(text,jsonb),public.manage_transit(text,jsonb) to authenticated;
create view public.city_points with(security_invoker=true) as
select id,name_ar,name_fr,name_en,extensions.st_x(center::extensions.geometry) longitude,
  extensions.st_y(center::extensions.geometry) latitude from public.cities;
revoke all on public.city_points from public,anon;
grant select on public.city_points to authenticated;
notify pgrst,'reload schema';
