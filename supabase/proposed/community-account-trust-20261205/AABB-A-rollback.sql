-- Rollback of AABB-A-review.sql: back to probation (the state the policy would have given the account). The log keeps both entries.
begin;
set local lock_timeout = '5s';
update public.community_account_standing_v1 set state = 'probation', staff_releases_in_row = 0, updated_at = now() where user_id = '3a727905-777b-44f5-8645-b812534bf365' and state = 'review';
select public.community_trust_log_v1('3a727905-777b-44f5-8645-b812534bf365', 'state_change', null, array['owner_decision_review_reverted'], jsonb_build_object('payload', 'AABB-A-rollback'));
commit;
