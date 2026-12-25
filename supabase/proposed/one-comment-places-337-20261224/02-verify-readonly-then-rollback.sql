-- REVIEW ONLY, NOT APPLIED. Run AFTER 01 is applied, as service_role in ONE transaction that always ends in ROLLBACK: nothing is kept.
-- Expected: every statement marked REFUSE raises the named error, every statement marked ALLOW inserts one row (rolled back at the end).
BEGIN;
-- a guest / no account (request.jwt.claims without sub): REFUSE community_account_required
select set_config('request.jwt.claims', '{"role":"anon"}', true);
-- insert into public.research_contributions (origin,intent,body,status,target_type,target_id) values ('community_2029','תגובה','x','pending','post','5147');   -- REFUSE
-- a registered account on a non-public or unbound place: REFUSE place_not_public (number 358, topic, book, journey, post 0, a draft post id)
-- a registered account on a public post, intent תגובה, parent null: ALLOW; parent in ANOTHER place: REFUSE place_wrong_thread
-- other origins, other target types, home/community: unchanged (not matched by the guard)
select public.community_place_public_v1('number','358') as number_closed_expected_false,
       public.community_place_public_v1('constructor','1') as unknown_expected_false,
       public.community_place_public_v1('post','0') as zero_expected_false;
ROLLBACK;
