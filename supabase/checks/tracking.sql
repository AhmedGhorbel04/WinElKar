-- Run as the owner on a disposable local database after all migrations.
begin;
do $$
declare
  driver uuid := gen_random_uuid();
  passenger uuid := gen_random_uuid();
  operator_id uuid := gen_random_uuid();
  city uuid := gen_random_uuid();
  route uuid := gen_random_uuid();
  vehicle uuid := gen_random_uuid();
  assignment uuid := gen_random_uuid();
  trip uuid := gen_random_uuid();
  fix jsonb;
begin
  insert into auth.users(id,raw_user_meta_data) values(driver,'{}'),(passenger,'{}');
  update public.profiles set role='DRIVER' where id=driver;
  insert into public.drivers(id,status) values(driver,'approved');
  insert into public.cities(id,name_ar,name_fr,name_en,center) values(city,'س','S','S','POINT(10 34)');
  insert into public.transport_operators(id,name) values(operator_id,operator_id::text);
  insert into public.vehicles(id,operator_id,code) values(vehicle,operator_id,'D1');
  insert into public.routes(id,operator_id,city_id,number,name_ar,name_fr,name_en,origin,destination,direction)
    values(route,operator_id,city,'D1','س','S','S','A','B','AB');
  insert into public.driver_assignments(id,driver_id,vehicle_id,route_id,valid_from)
    values(assignment,driver,vehicle,route,now()-interval '1 hour');
  set local role authenticated;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',passenger)::text,true);
  assert public.driver_duties()='[]'::jsonb;
  assert public.start_trip(assignment) is null;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',driver)::text,true);
  assert public.start_trip(gen_random_uuid()) is null;
  trip := public.start_trip(assignment);
  assert trip is not null;
  assert public.driver_duties()->0->>'trip'=trip::text;
  assert public.start_trip(assignment) is null;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',passenger)::text,true);
  assert not public.end_trip(trip);
  reset role;
  update public.trips set started_at=now()-interval '1 hour' where id=trip;
  fix := jsonb_build_object('vehicle_id',vehicle,'trip_id',trip,'source','driver_phone','latitude',34,
    'longitude',10,'heading',20,'speed_kmh',30,'accuracy_m',5,
    'recorded_at',to_char((now()-interval '10 seconds') at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'));
  set local role authenticated;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',passenger)::text,true);
  assert public.ingest_position(fix)='forbidden';
  perform set_config('request.jwt.claims',jsonb_build_object('sub',driver)::text,true);
  assert public.ingest_position(fix||'{"source":"simulator"}')='forbidden';
  assert public.ingest_position(fix||'{"accuracy_m":101}')='invalid';
  assert public.ingest_position(fix||'{"latitude":null}')='invalid';
  assert public.ingest_position(fix||'{"recorded_at":"2000-01-01T00:00:00Z"}')='timestamp';
  assert public.ingest_position(fix||jsonb_build_object('vehicle_id',gen_random_uuid()))='forbidden';
  assert public.ingest_position(fix)='accepted';
  assert public.ingest_position(fix)='replay';
  fix := fix||jsonb_build_object('recorded_at',to_char(now() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'));
  assert public.ingest_position(fix)='rate';
  reset role;
  alter table public.live_positions disable trigger touch;
  update public.live_positions set updated_at=now()-interval '5 seconds' where vehicle_id=vehicle;
  alter table public.live_positions enable trigger touch;
  insert into private.simulators values(vehicle,driver);
  set local role authenticated;
  assert public.ingest_position(fix)='forbidden';
  fix := fix||'{"source":"simulator"}';
  assert public.ingest_position(fix||'{"longitude":12}')='movement';
  assert public.ingest_position(fix||'{"longitude":10.0003}')='accepted';
  assert (select longitude=10.0003 from public.live_positions where vehicle_id=vehicle);
  reset role;
  assert (select count(*)=1 from public.position_history where trip_id=trip);
  update public.position_history set recorded_at=now()-interval '8 days' where trip_id=trip;
  perform private.expire_positions();
  assert not exists(select from public.position_history where trip_id=trip);
  set local role authenticated;
  assert not (public.driver_duties()->0->>'eligible')::boolean;
  assert public.end_trip(trip);
  assert not public.end_trip(trip);
  assert public.start_trip(assignment) is null;
  assert not exists(select from public.live_positions where vehicle_id=vehicle);
  assert public.ingest_position(fix)='forbidden';
end $$;
rollback;
