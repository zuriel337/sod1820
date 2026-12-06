-- DRY RUN on the throwaway database (v3, refreshed 6.12.2026): Aabb's real timeline (8 messages: 3 replies in the first minute; 5.12 two identical copies 23 s apart under one parent, a copy under a second parent; 70 min later a copy under a third parent and a different short text)
-- replayed through the proposed policy. Bodies are synthetic with the same shape (the live bodies are not copied). Everything is rolled back.
\set ON_ERROR_STOP on
begin;
create temp table sim(step text, outcome text);
create function pg_temp.as_(p_uid uuid, p_body text, p_parent uuid) returns text language plpgsql as $$
declare v uuid; n int;
begin perform set_config('test.uid', p_uid::text, true);
  select count(*) into n from public.research_contributions where author_user_id = p_uid;
  v := public.add_contribution('תגובה', 'community_2029', p_body, null, null, p_parent, null, null, null, null);
  return case when (select count(*) from public.research_contributions where author_user_id = p_uid) = n then 'existing message returned, nothing new stored'
              else 'stored as ' || (select status from public.research_contributions where id = v) end;
exception when others then return 'refused: ' || sqlerrm; end $$;
insert into public.users(id, email, username, display_name, created_at) values ('3a727905-777b-44f5-8645-b812534bf365', 'aabb@test.invalid', 'Aabb', 'Aabb', now() - interval '4 seconds');
insert into public.users(id, email, username, display_name) values ('00000000-0000-0000-0000-0000000000f1', 'owner@test.invalid', 'owner', 'owner');
insert into public.research_contributions(id, author_user_id, author_name, intent, origin, status, body, created_at) values
 ('391da508-6e61-4001-97d4-54a4720ddf47','00000000-0000-0000-0000-0000000000f1','owner','חידוש','community_2029','approved','שרשור א', now() - interval '3 days'),
 ('a4c5848d-ce03-452b-ae2e-2ca1f2f0d47e','00000000-0000-0000-0000-0000000000f1','owner','חידוש','community_2029','approved','שרשור ב', now() - interval '3 days'),
 ('906b446c-1b2f-4c21-aa8e-f63912b6560b','00000000-0000-0000-0000-0000000000f1','owner','חידוש','community_2029','approved','שרשור ג', now() - interval '3 days'),
 ('2baade43-0dc3-4723-8662-bbc900662618','00000000-0000-0000-0000-0000000000f1','owner','חידוש','community_2029','approved','שרשור ד', now() - interval '3 days'),
 ('e30404d7-6df0-4773-81b0-81d30a5d7d5a','00000000-0000-0000-0000-0000000000f1','owner','חידוש','community_2029','approved','שרשור ה', now() - interval '3 days'),
 ('12e091c6-3ddc-45ac-be58-1ad1e797b268','00000000-0000-0000-0000-0000000000f1','owner','חידוש','community_2029','approved','שרשור ו', now() - interval '3 days');
-- 3.12: three replies in the first minute of the account
insert into sim select '3.12 reply 1 (4 s after sign-up, 26 chars)', pg_temp.as_('3a727905-777b-44f5-8645-b812534bf365', 'תגובה קצרה ראשונה של חשבון חדש', '906b446c-1b2f-4c21-aa8e-f63912b6560b');
insert into sim select '3.12 reply 2', pg_temp.as_('3a727905-777b-44f5-8645-b812534bf365', 'תגובה שנייה בשרשור אחר לגמרי', '2baade43-0dc3-4723-8662-bbc900662618');
insert into sim select '3.12 reply 3', pg_temp.as_('3a727905-777b-44f5-8645-b812534bf365', 'תגובה שלישית ושונה בשרשור שלישי', 'e30404d7-6df0-4773-81b0-81d30a5d7d5a');
update public.research_contributions set created_at = created_at - interval '2 days' where author_user_id = '3a727905-777b-44f5-8645-b812534bf365';
-- 5.12: the same 15-character text twice under one parent, then once under another
insert into sim select '5.12 copy 1 (same place A)', pg_temp.as_('3a727905-777b-44f5-8645-b812534bf365', 'טקסט זהה חוזר', '391da508-6e61-4001-97d4-54a4720ddf47');
insert into sim select '5.12 copy 2 (same place A, 23 s later)', pg_temp.as_('3a727905-777b-44f5-8645-b812534bf365', 'טקסט זהה חוזר', '391da508-6e61-4001-97d4-54a4720ddf47');
insert into sim select '5.12 copy 3 (other place B)', pg_temp.as_('3a727905-777b-44f5-8645-b812534bf365', 'טקסט זהה חוזר', 'a4c5848d-ce03-452b-ae2e-2ca1f2f0d47e');
-- 70 minutes later (rate window passed)
update public.research_contributions set created_at = created_at - interval '70 minutes' where author_user_id = '3a727905-777b-44f5-8645-b812534bf365';
insert into sim select '5.12 +70 min copy 4 (third place C)', pg_temp.as_('3a727905-777b-44f5-8645-b812534bf365', 'טקסט זהה חוזר', '12e091c6-3ddc-45ac-be58-1ad1e797b268');
insert into sim select '5.12 +70 min a different short text (place B)', pg_temp.as_('3a727905-777b-44f5-8645-b812534bf365', 'תגובה אחרת קצרה', 'a4c5848d-ce03-452b-ae2e-2ca1f2f0d47e');
\pset tuples_only on
select step || '  =>  ' || outcome from sim;
select 'rows stored for the account: ' || count(*) || ' (live today: 8, 3 of them hidden by staff)' from public.research_contributions where author_user_id = '3a727905-777b-44f5-8645-b812534bf365';
select 'visible to the public now: ' || count(*) || ' (live today: 5 approved, of which 3 identical)' from public.research_contributions where author_user_id = '3a727905-777b-44f5-8645-b812534bf365' and status = 'approved';
select 'held for staff: ' || count(*) || ' -> reasons ' || coalesce(string_agg(distinct array_to_string(g.risk_codes, ','), ' | '), '-') from public.community_guest_posts g join public.research_contributions r on r.id = g.contribution_id where r.author_user_id = '3a727905-777b-44f5-8645-b812534bf365' and g.kind = 'account_hold';
select 'final state: ' || state || ', clean=' || clean_count from public.community_account_standing_v1 where user_id = '3a727905-777b-44f5-8645-b812534bf365';
rollback;
