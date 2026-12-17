begin;
select plan(1);
do $$
declare
  admin_id uuid:=gen_random_uuid();
  applicant uuid:=gen_random_uuid();
  city uuid;
  company uuid;
  first_stop uuid;
  last_stop uuid;
  bus uuid;
  line uuid;
  job uuid;
  second_bus uuid;
  journey uuid;
  names jsonb:='{"name_ar":"تجربة","name_fr":"Essai","name_en":"Test","latitude":34.74,"longitude":10.76}';
  path jsonb;
begin
  insert into auth.users(id,raw_user_meta_data) values(admin_id,'{}'),(applicant,'{}');
  insert into private.staff_mail(id,email) values(admin_id,'admin@test.local'),(applicant,'driver@test.local');
  update auth.users set email=case when id=admin_id then 'admin@test.local' else 'driver@test.local' end where id in (admin_id,applicant);
  update public.profiles set role='ADMIN' where id=admin_id;
  set local role authenticated;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',applicant,'aal','aal2')::text,true);
  insert into public.drivers(id) values(applicant);
  begin
    perform public.manage_transit('city',names);
    raise exception 'Passenger gained access';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'aal','aal1')::text,true);
  begin
    perform public.manage_transit('city',names);
    raise exception 'MFA bypass';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'aal','aal2')::text,true);
  perform public.manage_transit('review',jsonb_build_object('id',applicant,'status','approved'));
  assert (select role='DRIVER' from public.profiles where id=applicant);
  city:=public.manage_transit('city',names);
  company:=public.manage_transit('operator',jsonb_build_object('name',admin_id::text));
  names:=names||jsonb_build_object('city_id',city,'operator_id',company,'active',true);
  first_stop:=public.manage_transit('stop',names);
  last_stop:=public.manage_transit('stop',names||'{"latitude":34.75}');
  bus:=public.manage_transit('vehicle',names||'{"code":"A1"}');
  perform public.manage_transit('vehicle',names||jsonb_build_object('id',bus,'code','A2'));
  assert (select code='A2' from public.vehicles where id=bus);
  path:=names||jsonb_build_object('stops',array[first_stop,last_stop])||
    '{"number":"T","direction":"out","origin":"A","destination":"B","shape":{"type":"LineString","coordinates":[[10.76,34.74],[10.76,34.75]]}}';
  line:=public.manage_transit('route',path);
  assert (select stop_id=last_stop from public.route_stops where route_id=line and position=2);
  begin
    perform public.manage_transit('route',path||jsonb_build_object('id',line,'stops',array[first_stop,gen_random_uuid()]));
    raise exception 'Bad order accepted';
  exception when raise_exception then if sqlerrm<>'Invalid stops' then raise; end if;end;
  assert (select count(*)=2 from public.route_stops where route_id=line);
  job:=public.manage_transit('assign',jsonb_build_object('driver_id',applicant,'route_id',line,'vehicle_id',bus));
  second_bus:=public.manage_transit('vehicle',names||'{"code":"B2"}');
  perform public.manage_transit('assign',jsonb_build_object('driver_id',applicant,'route_id',line,'vehicle_id',second_bus));
  begin
    perform public.manage_transit('assign',jsonb_build_object('driver_id',applicant,'route_id',line,'vehicle_id',bus));
    raise exception 'Duplicate reservation';
  exception when raise_exception then if sqlerrm<>'Unavailable' then raise; end if; end;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',applicant,'aal','aal1')::text,true);
  assert jsonb_array_length(public.driver_duties())=2;
  journey:=public.start_trip(job);
  assert journey is not null;
  assert public.start_trip((select id from public.driver_assignments where vehicle_id=second_bus)) is null;
  reset role;
  insert into public.live_positions(vehicle_id,route_id,trip_id,latitude,longitude,accuracy_m,recorded_at,source)
    values(bus,line,journey,34.74,10.76,8,now(),'driver_phone');
  update public.live_positions set latitude=34.741,recorded_at=now()+interval '1 minute' where vehicle_id=bus;
  update public.live_positions set latitude=34.74,recorded_at=now()+interval '2 minutes' where vehicle_id=bus;
  assert (select returned is null from public.bus_directory(city) where id=bus);
  update public.live_positions set latitude=34.745,recorded_at=now()+interval '4 minutes' where vehicle_id=bus;
  update public.live_positions set latitude=34.74,recorded_at=now()+interval '12 minutes' where vehicle_id=bus;
  update public.live_positions set recorded_at=now()+interval '13 minutes' where vehicle_id=bus;
  set local role authenticated;
  assert public.end_trip(journey);
  assert (select name='A2' and elapsed=600 and returned=now()+interval '12 minutes' from public.bus_directory(city) where id=bus);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'aal','aal2')::text,true);
  perform public.manage_transit('release',jsonb_build_object('id',job));
  assert (select valid_until is not null from public.driver_assignments where id=job);
  assert (select elapsed=600 from public.bus_directory(city) where id=bus);
  assert (select count(*)>=10 from public.audit_logs where actor_id=admin_id);
  reset role;
end $$;
select pass('MFA, approval, editing, ordered stops, atomic rollback, assignments and audit');
select * from finish();
rollback;
