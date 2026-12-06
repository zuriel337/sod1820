-- SEPARATE APPROVAL - NOT APPLIED. Account Aabb (3a727905-777b-44f5-8645-b812534bf365): return to REVIEW (every new message waits for a person) - nothing is removed, nobody is blocked, no message is hidden.
-- Requires PROPOSAL.sql to be applied first (the standing table). Two staff releases in a row return the account to probation automatically; this payload sets the state only.
-- No determination about intent or identity is made. A suspension is deliberately NOT part of this payload (the policy itself suspends on persisted flooding evidence).
begin;
set local lock_timeout = '5s';
do $guard$
declare v_name text;
begin
  if to_regclass('public.community_account_standing_v1') is null then raise exception 'PROPOSAL.sql is not applied'; end if;
  select coalesce(nullif(display_name,''), nullif(username,'')) into v_name from public.users where id = '3a727905-777b-44f5-8645-b812534bf365';
  if v_name is distinct from 'Aabb' then raise exception 'unexpected account name: %', v_name; end if;
  if (select count(*) from public.research_contributions where author_user_id = '3a727905-777b-44f5-8645-b812534bf365') <> 6 then raise exception 'account history changed since the review (expected 6 messages)'; end if;
end $guard$;
select public.community_standing_v1('3a727905-777b-44f5-8645-b812534bf365');
-- the exact previous values are written to the decision log (before the change) so AABB-A-rollback.sql restores them exactly
select public.community_trust_log_v1(user_id, 'state_change', null, array['owner_decision_review'], jsonb_build_object('payload', 'AABB-A', 'prev_state', state, 'prev_releases', staff_releases_in_row, 'prev_strikes', strikes))
  from public.community_account_standing_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365';
update public.community_account_standing_v1 set state = 'review', staff_releases_in_row = 0, suspended_until = null, suspend_reason = null, updated_at = now() where user_id = '3a727905-777b-44f5-8645-b812534bf365' and state in ('probation','trusted');
do $verify$ begin if (select state from public.community_account_standing_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365') <> 'review' then raise exception 'not in review'; end if; end $verify$;
commit;
