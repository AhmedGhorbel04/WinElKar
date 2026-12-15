-- Local disposable Supabase only. Pass garden_driver and palm_driver as psql variables.
-- Both IDs must belong to new, dedicated demo passengers.
begin;
insert into public.cities(name_ar,name_fr,name_en,center)
select 'صفاقس','Sfax','Sfax','POINT(10.7603 34.7406)'
where not exists(select from public.cities where lower(name_fr)='sfax');

create function pg_temp.demo_trip(driver uuid, line text, shape text)
returns table(vehicle_id uuid, trip_id uuid)
language plpgsql as $$
declare
  operator uuid;
  route uuid;
  assignment uuid;
begin
  update public.profiles set role='DRIVER' where id=driver and role='PASSENGER';
  if not found then raise exception 'Expected a new demo passenger'; end if;
  insert into public.drivers(id,status) values(driver,'approved');
  insert into public.transport_operators(name) values('DEMO '||driver) returning id into operator;
  insert into public.vehicles(operator_id,code) values(operator,line) returning id into vehicle_id;
  insert into private.simulators values(vehicle_id,driver);
  insert into public.routes(operator_id,city_id,number,name_ar,name_fr,name_en,origin,destination,direction)
    values(operator,(select id from public.cities where lower(name_fr)='sfax' limit 1),
      line,'عرض تجريبي','DÉMO','DEMO','A','B','AB') returning id into route;
  insert into public.route_shapes(route_id,path) values(route,extensions.st_geomfromtext(shape,4326));
  insert into public.driver_assignments(driver_id,vehicle_id,route_id,valid_until)
    values(driver,vehicle_id,route,now()+interval '1 hour') returning id into assignment;
  insert into public.trips(assignment_id,vehicle_id,driver_id)
    values(assignment,vehicle_id,driver) returning id into trip_id;
  return next;
end $$;
select * from pg_temp.demo_trip(:'garden_driver','D1',
  'LINESTRING(10.7401 34.7533,10.744 34.7496,10.7508 34.7474,10.7556 34.74396,10.7603 34.7406,10.7658 34.7372,10.7728 34.7344)');
select * from pg_temp.demo_trip(:'palm_driver','D2',
  'LINESTRING(10.7426 34.7299,10.749 34.73488,10.7552 34.7379,10.7603 34.7406,10.764 34.7466,10.771 34.7542)');
commit;
