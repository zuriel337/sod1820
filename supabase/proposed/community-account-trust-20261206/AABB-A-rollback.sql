-- Rollback of AABB-A-review.sql (v2, F5): restores the EXACT previous state/counters recorded by the apply (decision log). If the account is no longer in review
-- (two staff releases already returned it), nothing is changed. The log keeps every entry. Nothing here hides, deletes or blocks anything.
begin;
set local lock_timeout = '5s';
do $rb$
declare e jsonb; n int;
begin
  select detail into e from public.community_account_events_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365' and detail->>'payload' = 'AABB-A' order by id desc limit 1;
  if e is null then raise exception 'no AABB-A apply record in the decision log'; end if;
  update public.community_account_standing_v1 set state = e->>'prev_state', staff_releases_in_row = (e->>'prev_releases')::int, strikes = (e->>'prev_strikes')::int, updated_at = now()
    where user_id = '3a727905-777b-44f5-8645-b812534bf365' and state = 'review';
  get diagnostics n = row_count;
  perform public.community_trust_log_v1('3a727905-777b-44f5-8645-b812534bf365', 'state_change', null, array['owner_decision_review_reverted'], jsonb_build_object('payload', 'AABB-A-rollback', 'restored', n = 1, 'prev_state', e->>'prev_state'));
end $rb$;
commit;
