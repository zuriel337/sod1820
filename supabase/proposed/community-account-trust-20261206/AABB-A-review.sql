-- SEPARATE APPROVAL - NOT APPLIED (v3, evidence refreshed 6.12.2026 03:55Z). Account Aabb (3a727905-777b-44f5-8645-b812534bf365): return to REVIEW (every new message waits for a person) - nothing is removed, nobody is blocked, no message is hidden.
-- Requires PROPOSAL.sql to be applied first (the standing table). Two staff releases in a row return the account to probation automatically; this payload sets the state only.
-- No determination about intent or identity is made. A suspension is deliberately NOT part of this payload (the policy itself suspends on persisted flooding evidence).
-- Evidence guard: the account must have EXACTLY the eight messages read on 6.12 (ids only, md5 of the sorted id list 289046e98de0d97006efaae179e34726); statuses may differ (staff already hid three: that is a staff decision, not a change of evidence).
-- A different history (new message, removal) aborts the payload so the evidence is read again.
begin;
set local lock_timeout = '5s';
do $guard$
declare v_name text; v_n int; v_key text;
begin
  if to_regclass('public.community_account_standing_v1') is null then raise exception 'PROPOSAL.sql is not applied'; end if;
  select coalesce(nullif(display_name,''), nullif(username,'')) into v_name from public.users where id = '3a727905-777b-44f5-8645-b812534bf365';
  if v_name is distinct from 'Aabb' then raise exception 'unexpected account name: %', v_name; end if;
  select count(*), md5(string_agg(id::text, ',' order by id::text)) into v_n, v_key from public.research_contributions where author_user_id = '3a727905-777b-44f5-8645-b812534bf365';
  if v_n <> 8 or v_key is distinct from '289046e98de0d97006efaae179e34726' then raise exception 'account history changed since the review (expected the 8 messages read on 6.12; found %)', v_n; end if;
end $guard$;
select public.community_standing_v1('3a727905-777b-44f5-8645-b812534bf365');
-- the exact previous values are written to the decision log (before the change) so AABB-A-rollback.sql can restore them
select public.community_trust_log_v1(user_id, 'state_change', null, array['owner_decision_review'], jsonb_build_object('payload', 'AABB-A', 'prev_state', state, 'prev_releases', staff_releases_in_row, 'prev_strikes', strikes))
  from public.community_account_standing_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365';
update public.community_account_standing_v1 set state = 'review', staff_releases_in_row = 0, suspended_until = null, suspend_reason = null, updated_at = now() where user_id = '3a727905-777b-44f5-8645-b812534bf365' and state in ('probation','trusted');
do $verify$ begin if (select state from public.community_account_standing_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365') <> 'review' then raise exception 'not in review'; end if; end $verify$;
commit;
