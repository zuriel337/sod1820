-- AABB-A payload on the throwaway database: guard, effect, rollback, and refusal when the account history differs.
\set ON_ERROR_STOP on
\pset tuples_only on
insert into public.users(id, email, username, display_name, created_at) values ('3a727905-777b-44f5-8645-b812534bf365', 'aabb@test.invalid', 'Aabb', 'Aabb', now() - interval '2 days');
insert into public.research_contributions(author_user_id, author_name, intent, origin, status, body, created_at) select '3a727905-777b-44f5-8645-b812534bf365', 'Aabb', 'תגובה', 'community_2029', 'approved', 'גוף ' || g, now() - interval '1 day' from generate_series(1, 5) g;
do $$ begin begin perform 1; execute 'select 1'; end; end $$;
-- guard: history differs (5 rows instead of 6) -> refused
\set ON_ERROR_STOP off
\o /dev/null
\i AABB-A-review.sql
\o
\set ON_ERROR_STOP on
rollback;
insert into public.research_contributions(author_user_id, author_name, intent, origin, status, body, created_at) values ('3a727905-777b-44f5-8645-b812534bf365', 'Aabb', 'תגובה', 'community_2029', 'approved', 'גוף 6', now() - interval '1 day');
select public.community_standing_v1('3a727905-777b-44f5-8645-b812534bf365');
update public.community_account_standing_v1 set strikes = 1 where user_id = '3a727905-777b-44f5-8645-b812534bf365';
\o /dev/null
\i AABB-A-review.sql
\o
select 'after AABB-A: ' || state from public.community_account_standing_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365';
select 'message count unchanged: ' || count(*) from public.research_contributions where author_user_id = '3a727905-777b-44f5-8645-b812534bf365';
\o /dev/null
\i AABB-A-rollback.sql
\o
select 'after rollback: ' || state || ' strikes=' || strikes || ' releases=' || staff_releases_in_row from public.community_account_standing_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365';
select 'previous state restored exactly: ' || (state = 'probation' and strikes = 1 and staff_releases_in_row = 0) from public.community_account_standing_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365';
select 'log entries kept: ' || count(*) from public.community_account_events_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365' and reasons && array['owner_decision_review','owner_decision_review_reverted'];
