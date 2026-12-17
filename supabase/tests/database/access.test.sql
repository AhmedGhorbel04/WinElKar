begin isolation level repeatable read;
select plan(22);
insert into auth.users(id,raw_user_meta_data) values
 ('10000000-0000-4000-8000-000000000001','{"role":"ADMIN","display_name":"Test"}'),
 ('10000000-0000-4000-8000-000000000002','{}'),
 ('10000000-0000-4000-8000-000000000003','{}');
update auth.users set email='admin-rls@example.test' where id='10000000-0000-4000-8000-000000000002';
insert into private.staff_mail(id,email) values ('10000000-0000-4000-8000-000000000002','admin-rls@example.test');
update public.profiles set role='ADMIN' where id='10000000-0000-4000-8000-000000000002';
update public.profiles set role='DRIVER' where id='10000000-0000-4000-8000-000000000003';
insert into public.drivers(id,status) values ('10000000-0000-4000-8000-000000000003','approved');
-- Compare the MFA view to the owner's snapshot, including existing demo accounts.
do $$ begin
  perform set_config('test.profile_count',(select count(*)::text from public.profiles),true);
end $$;
set local role anon;
select throws_ok('select * from public.station_points','42501',null,'anonymous cannot enumerate stations');
select throws_ok('select * from public.profiles','42501',null,'anonymous access denied');
set local role authenticated;
set local request.jwt.claims='{"sub":"10000000-0000-4000-8000-000000000001","aal":"aal1"}';
select is((select role from public.profiles),'PASSENGER','signup ignores role metadata');
select is((select count(*) from public.profiles),1::bigint,'profiles isolated');
select is((select count(*) from public.audit_logs),0::bigint,'cannot view admin audit');
select is((select private.has_profile()),true,'passenger can access transit');
select throws_ok('select public.remove_my_account()','42501',null,'deletion requires recent sign-in');
select is((select count(*) from public.drivers),0::bigint,'private driver data');
select throws_ok($$update public.profiles set role='ADMIN'$$,'42501',null,'role immutable');
select is(public.confirm_staff(),false,'passenger session cannot claim staff verification');
select throws_ok($$insert into public.drivers(id) values(auth.uid())$$,'42501',null,'unverified passenger cannot apply');
select throws_ok($$insert into public.drivers(id,status) values(auth.uid(),'approved')$$,'42501',null,'cannot self approve');
select throws_ok('insert into public.live_positions default values','42501',null,'cannot inject locations');
select throws_ok('insert into public.trips default values','42501',null,'cannot start trip directly');
select throws_ok('insert into public.routes default values','42501',null,'cannot change route');
select throws_ok('select * from public.position_history','42501',null,'history private');
select throws_ok($$insert into public.reports(user_id,body) values('10000000-0000-4000-8000-000000000002','example')$$,'42501',null,'no impersonation');
set local request.jwt.claims='{"sub":"10000000-0000-4000-8000-000000000003","aal":"aal1"}';
select is((select count(*) from public.drivers),1::bigint,'driver sees own approval');
set local request.jwt.claims='{"sub":"10000000-0000-4000-8000-000000000002","aal":"aal1"}';
select is((select count(*) from public.profiles),1::bigint,'admin requires MFA');
set local request.jwt.claims='{"sub":"10000000-0000-4000-8000-000000000002","aal":"aal2"}';
select is((select count(*) from public.profiles),current_setting('test.profile_count')::bigint,'MFA admin can review accounts');
select is((select count(*) from public.audit_logs where resource_id in ('10000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000003')),2::bigint,'role changes audited');
set local request.jwt.claims='{"sub":"10000000-0000-4000-8000-000000000004","aal":"aal1"}';
select is((select private.has_profile()),false,'unknown account lacks transit access');
select * from finish();
rollback;
