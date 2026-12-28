-- PROPOSED, not applied. The acceptance account (docs/site-check-2029.md) is not a subscriber and not a member of the public count.
-- Registration adds every new account to public.subscribers; this removes the one row that belongs to the acceptance account, right after it is created.
-- Run once. It stops without a change unless there is exactly one such account, an ordinary free member, with exactly one such row.
begin;
do $$
declare v_email text; v_rows integer;
begin
  select email into strict v_email from auth.users where email like '%@acceptance.sod1820.invalid';
  if not exists (select 1 from public.users u join auth.users a on a.id = u.id where a.email = v_email and u.role = 'user' and u.tier = 'free') then
    raise exception 'the acceptance account is not an ordinary free member';
  end if;
  delete from public.subscribers where lower(email) = lower(v_email) and source = 'site-signup';
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then raise exception 'expected one mailing row, found %', v_rows; end if;
end $$;
commit;
