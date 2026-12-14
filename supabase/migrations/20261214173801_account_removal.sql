-- Limit removal to the current passenger with a recent, non-revoked session.
create function private.remove_passenger() returns void
language plpgsql security definer set search_path = '' as $$
declare
  account uuid := auth.uid();
begin
  if account is null or not exists (
    select 1 from auth.sessions s
    where s.user_id=account and s.id=(auth.jwt()->>'session_id')::uuid
      and s.created_at > now()-interval '5 minutes'
  ) or not exists (
    select 1 from public.profiles p where p.id=account and p.role='PASSENGER' for update
  ) then
    raise exception 'Recent passenger sign-in required' using errcode='42501';
  end if;
  delete from auth.sessions where user_id=account;
  delete from auth.users where id=account;
end $$;
revoke execute on function private.remove_passenger() from public,anon;
grant execute on function private.remove_passenger() to authenticated;

create function public.remove_my_account() returns void language sql
security invoker set search_path = '' as $$ select private.remove_passenger() $$;
revoke execute on function public.remove_my_account() from public,anon;
grant execute on function public.remove_my_account() to authenticated;
