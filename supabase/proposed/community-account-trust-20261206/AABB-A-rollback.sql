-- Rollback of AABB-A-review.sql (v3). Restores the EXACT previous state/counters recorded by the apply, but ONLY if no staff decision came after the apply:
-- if any staff release, staff hide or state change was logged for the account after the AABB-A entry, or the account is no longer in review, NOTHING is changed (the skip is logged).
-- A later staff decision is never overwritten. The log keeps every entry. Nothing here hides, deletes or blocks anything.
begin;
set local lock_timeout = '5s';
do $rb$
declare e_id bigint; e jsonb; v_later int; n int;
begin
  select id, detail into e_id, e from public.community_account_events_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365' and detail->>'payload' = 'AABB-A' order by id desc limit 1;
  if e_id is null then raise exception 'no AABB-A apply record in the decision log'; end if;
  select count(*) into v_later from public.community_account_events_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365' and id > e_id and kind in ('staff_release','staff_hide','state_change');
  if v_later > 0 then
    perform public.community_trust_log_v1('3a727905-777b-44f5-8645-b812534bf365', 'state_change', null, array['owner_decision_review_revert_skipped'], jsonb_build_object('payload', 'AABB-A-rollback', 'reason', 'later_staff_decision_or_state_change', 'later_events', v_later));
    return;
  end if;
  update public.community_account_standing_v1 set state = e->>'prev_state', staff_releases_in_row = (e->>'prev_releases')::int, strikes = (e->>'prev_strikes')::int, updated_at = now()
    where user_id = '3a727905-777b-44f5-8645-b812534bf365' and state = 'review';
  get diagnostics n = row_count;
  perform public.community_trust_log_v1('3a727905-777b-44f5-8645-b812534bf365', 'state_change', null, array['owner_decision_review_reverted'], jsonb_build_object('payload', 'AABB-A-rollback', 'restored', n = 1, 'prev_state', e->>'prev_state'));
end $rb$;
commit;
