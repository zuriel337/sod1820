-- AABB-A payload on the throwaway database (v3): evidence guard (exact 8 ids), effect, rollback to the exact previous state, and NO overwrite of a later staff decision.
\set ON_ERROR_STOP on
\pset tuples_only on
insert into public.users(id, email, username, display_name, created_at) values ('3a727905-777b-44f5-8645-b812534bf365', 'aabb@test.invalid', 'Aabb', 'Aabb', '2026-12-03 20:31:22+00'::timestamptz);
create temp table aabb_rows as select * from (values
 ('3b8cc769-04d6-40de-8ceb-ab568a94f11c','3a727905-777b-44f5-8645-b812534bf365','Aabb','תגובה','community_2029','approved','גוף 1', '2026-12-03 20:31:26+00'::timestamptz, null),
 ('866dcfca-0a2d-4b08-81de-f733a13b87bd','3a727905-777b-44f5-8645-b812534bf365','Aabb','תגובה','community_2029','hidden','גוף 2', '2026-12-03 20:32:06+00'::timestamptz, now()),
 ('5f5236aa-616a-434d-b509-109bcd1983a4','3a727905-777b-44f5-8645-b812534bf365','Aabb','תגובה','community_2029','hidden','גוף 3', '2026-12-03 20:32:43+00'::timestamptz, now()),
 ('5ce50df8-50ea-41b8-af60-ef3afb162edd','3a727905-777b-44f5-8645-b812534bf365','Aabb','תגובה','community_2029','approved','גוף 4', '2026-12-05 19:50:57+00'::timestamptz, null),
 ('33d35ee6-754d-47bd-8969-0a5f7f05528c','3a727905-777b-44f5-8645-b812534bf365','Aabb','תגובה','community_2029','approved','גוף 5', '2026-12-05 19:51:20+00'::timestamptz, null),
 ('ac50c0fc-7c46-427d-bd8f-161b52541179','3a727905-777b-44f5-8645-b812534bf365','Aabb','תגובה','community_2029','hidden','גוף 6', '2026-12-05 19:52:47+00'::timestamptz, now()),
 ('b7697118-309d-4c4c-8f49-34213c5157fc','3a727905-777b-44f5-8645-b812534bf365','Aabb','תגובה','community_2029','approved','גוף 7', '2026-12-05 21:03:00+00'::timestamptz, null),
 ('1e2a4dc5-42ec-487e-82c9-4856fe0a5f0e','3a727905-777b-44f5-8645-b812534bf365','Aabb','תגובה','community_2029','approved','גוף 8', '2026-12-05 21:03:29+00'::timestamptz, null)) v(id, uid, nm, intent, origin, status, body, created_at, deleted_at);
-- guard: history differs (7 messages instead of the 8 read) -> refused
insert into public.research_contributions(id, author_user_id, author_name, intent, origin, status, body, created_at, deleted_at)
  select id::uuid, uid::uuid, nm, intent, origin, status, body, created_at, deleted_at from aabb_rows where id <> '1e2a4dc5-42ec-487e-82c9-4856fe0a5f0e';
\set ON_ERROR_STOP off
\o /dev/null
\i AABB-A-review.sql
\o
\set ON_ERROR_STOP on
rollback;
-- the same history as live: the 8th message arrives (8 messages, 3 of them hidden by staff)
insert into public.research_contributions(id, author_user_id, author_name, intent, origin, status, body, created_at, deleted_at)
  select id::uuid, uid::uuid, nm, intent, origin, status, body, created_at, deleted_at from aabb_rows where id = '1e2a4dc5-42ec-487e-82c9-4856fe0a5f0e';
select public.community_standing_v1('3a727905-777b-44f5-8645-b812534bf365');
update public.community_account_standing_v1 set strikes = 1 where user_id = '3a727905-777b-44f5-8645-b812534bf365';
\o /dev/null
\i AABB-A-review.sql
\o
select 'after AABB-A: ' || state from public.community_account_standing_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365';
select 'message count unchanged: ' || count(*) || ' (approved ' || count(*) filter (where status = 'approved') || ', hidden ' || count(*) filter (where status = 'hidden') || ')' from public.research_contributions where author_user_id = '3a727905-777b-44f5-8645-b812534bf365';
-- (a) no staff decision after the apply: the exact previous state returns
\o /dev/null
\i AABB-A-rollback.sql
\o
select 'after rollback: ' || state || ' strikes=' || strikes || ' releases=' || staff_releases_in_row from public.community_account_standing_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365';
select 'previous state restored exactly: ' || (state = 'probation' and strikes = 1 and staff_releases_in_row = 0) from public.community_account_standing_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365';
-- (b) a staff decision after the apply: the rollback must NOT overwrite it
\o /dev/null
\i AABB-A-review.sql
\o
select public.community_trust_log_v1('3a727905-777b-44f5-8645-b812534bf365', 'staff_release', null, '{}');
update public.community_account_standing_v1 set staff_releases_in_row = 1, updated_at = now() where user_id = '3a727905-777b-44f5-8645-b812534bf365';
\o /dev/null
\i AABB-A-rollback.sql
\o
select 'later staff decision kept (state stays review, releases=1): ' || (state = 'review' and staff_releases_in_row = 1) from public.community_account_standing_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365';
select 'skip logged: ' || count(*) from public.community_account_events_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365' and reasons && array['owner_decision_review_revert_skipped'];
select 'log entries kept: ' || count(*) from public.community_account_events_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365' and reasons && array['owner_decision_review','owner_decision_review_reverted','owner_decision_review_revert_skipped'];
