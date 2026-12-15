begin;
select plan(1);
do $$
declare
 a uuid:=gen_random_uuid();
 b uuid:=gen_random_uuid();
 city uuid;
 stop uuid;
 feedback uuid;
begin
 insert into auth.users(id,raw_user_meta_data) values(a,'{}'),(b,'{}');
 insert into public.cities(name_ar,name_fr,name_en,center) values('س','S','S','POINT(10 34)') returning id into city;
 insert into public.stops(city_id,name_ar,name_fr,name_en,location) values(city,'س','S','S','POINT(10 34)') returning id into stop;
 set local role authenticated;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
 insert into public.favorites(user_id,stop_id) values(a,stop);
 insert into public.reports(user_id,body) values(a,'Test feedback') returning id into feedback;
 insert into public.reports(user_id,body) select a,'Test feedback' from generate_series(1,4);
 begin
   insert into public.reports(user_id,body) values(a,'One more');
   raise exception 'Throttle missed';
 exception when raise_exception then if sqlerrm<>'Report limit reached' then raise; end if;end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b)::text,true);
 assert not exists(select from public.favorites where stop_id=stop);
 assert not exists(select from public.reports where id=feedback);
 delete from public.favorites where stop_id=stop;
 assert not found;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a)::text,true);
 delete from public.favorites where stop_id=stop;
 assert found;
 reset role;
end $$;
select pass('favorites and feedback stay private, reports are rate limited');
select * from finish();
rollback;
