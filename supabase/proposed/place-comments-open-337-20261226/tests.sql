-- Behaviour of 01-apply.sql on a throwaway database holding the verbatim live definitions. Every case prints PASS or FAIL.
-- Every case uses its own account created after the 7.12.2026 cut-off (the cohort the old rule holds), so rate limits never mix cases.
\set QUIET on
\pset format unaligned
\pset tuples_only on
create schema c; create table c.r(n serial, name text, ok boolean);
\o /dev/null
create function c.ok(a text, b boolean) returns void language sql as $$ insert into c.r(name, ok) values (a, coalesce(b, false)) $$;
create function c.np(p_name text) returns uuid language sql as $$ insert into public.users(email, username, display_name, role, created_at) values (p_name || '@example.test', p_name, p_name, 'user', greatest(now() - interval '10 minutes', timestamptz '2026-12-08')) returning id $$;
create function c.old(p_name text) returns uuid language sql as $$ insert into public.users(email, username, display_name, role, created_at) values (p_name || '@example.test', p_name, p_name, 'user', now() - interval '300 days') returning id $$;
-- one call of add_contribution as that account; returns the stored status, or 'err:...'
create function c.say(p_uid uuid, p_intent text, p_body text, p_parent uuid, p_ttype text, p_tid text) returns text language plpgsql as $$
declare v uuid; begin perform set_config('test.uid', p_uid::text, false);
  v := public.add_contribution(p_intent, 'community_2029', p_body, p_ttype, p_tid, p_parent, null, null, null, null);
  return (select status from public.research_contributions where id = v); exception when others then return 'err:' || sqlerrm; end $$;
create function c.why(p_uid uuid) returns text[] language sql as $$ select coalesce(g.risk_codes, '{}') from public.community_guest_posts g join public.research_contributions r on r.id = g.contribution_id where r.author_user_id = p_uid order by r.created_at desc limit 1 $$;
create function c.msg(p_uid uuid) returns uuid language sql as $$ select id from public.research_contributions where author_user_id = p_uid order by created_at desc limit 1 $$;
-- two old roots: one message in the community room, one comment placed on a post
create temp table root as select c.old('root') uid;
insert into public.research_contributions(author_user_id, author_name, intent, origin, status, body, target_type, target_id, created_at)
  select uid, 'root', 'תגובה', 'community_2029', 'approved', 'שורש חדר', 'home', 'community', now() - interval '200 days' from root;
insert into public.research_contributions(author_user_id, author_name, intent, origin, status, body, target_type, target_id, created_at)
  select uid, 'root', 'תגובה', 'community_2029', 'approved', 'שורש פוסט', 'post', '5147', now() - interval '200 days' from root;
create temp table w as select (select id from public.research_contributions where body = 'שורש חדר') room_root, (select id from public.research_contributions where body = 'שורש פוסט') post_root;
-- ---- the new behaviour: a comment placed inside a site place, by an account of the new cohort, is published at once
select c.ok('a new-cohort comment placed on a ' || t || ' is published at once', c.say(c.np('p_' || t), 'תגובה', 'תגובה יפה על ' || t, null, t, 'x-' || t) = 'approved') from unnest(array['post','number','topic','book','journey']) t;
select c.ok('a reply to a placed comment, with no target of its own, is published at once', c.say(c.np('r1'), 'תגובה', 'מסכים איתך לגמרי', post_root, null, null) = 'approved') from w;
select c.ok('a reply under a placed comment with the same place is published at once', c.say(c.np('r2'), 'תגובה', 'ועוד תשובה קטנה', post_root, 'post', '5147') = 'approved') from w;
select c.ok('nothing of these waits in the review list', not exists (select 1 from public.community_guest_posts g join public.research_contributions r on r.id = g.contribution_id where r.author_user_id in (select id from public.users where username ~ '^(p_|r1|r2)') and g.kind = 'account_hold')) ;
-- ---- unchanged: the community room keeps the rule for the new cohort
select c.ok('a comment of a new account in the community room still waits', c.say(c.np('room1'), 'תגובה', 'שלום לכולם בחדר', null, 'home', 'community') = 'pending');
select c.ok('...with the new-account reason', 'new_account_owner_review' = any(c.why((select id from public.users where username = 'room1'))));
select c.ok('a reply to a room message with no target still waits', c.say(c.np('room2'), 'תגובה', 'תשובה לחדר בלי יעד', room_root, null, null) = 'pending') from w;
select c.ok('a reply to a room message with the home target still waits', c.say(c.np('room3'), 'תגובה', 'עוד תשובה לחדר', room_root, 'home', 'community') = 'pending') from w;
select c.ok('a comment with no target at all (the legacy shape) still waits', c.say(c.np('room4'), 'תגובה', 'בלי יעד בכלל', null, null, null) = 'pending');
-- ---- unchanged: research kinds still wait, even inside a place
select c.ok('research kind still waits inside a place: ' || k, c.say(c.np('k_' || k), k, 'דבר לעץ: ' || k, null, 'post', '5201') = 'pending') from unnest(array['חידוש','מקור','תצפית','קשר']) k;
-- ---- unchanged: spam signals still hold a placed comment of an account that is not trusted
create temp table lk as select c.np('lk') uid;
select c.ok('a link in a placed comment is still held, with the link reason', c.say(uid, 'תגובה', 'ראו https://example.com/x', null, 'post', '5202') = 'pending' and 'link' = any(c.why(uid))) from lk;
-- ---- the setting does not leak from one call to the next inside one transaction (one DO block = one transaction)
do $t$ declare r1 text; r2 text; u uuid; begin
  u := c.np('tx');
  r1 := c.say(u, 'תגובה', 'ראשונה במקום', null, 'post', '5203');
  r2 := c.say(u, 'תגובה', 'שנייה בחדר', null, 'home', 'community');
  insert into c.r(name, ok) values ('a placed comment then a room comment in ONE transaction: placed published, room still held', r1 = 'approved' and r2 = 'pending');
  insert into c.r(name, ok) values ('the setting is cleared after the call', coalesce(current_setting('community.place_comment', true), '') = '');
end $t$;
-- ---- an old account is not affected either way
create temp table od as select c.old('oldacct') uid;
select c.ok('an old account is published in both', c.say(uid, 'תגובה', 'עוד תגובה במקום', null, 'post', '5204') = 'approved' and c.say(uid, 'תגובה', 'עוד תגובה בחדר', null, 'home', 'community') = 'approved') from od;
-- ---- edits of a placed comment of a new account
create temp table e as select c.np('editor') uid;
select c.say(uid, 'תגובה', 'תגובה קצרה', null, 'post', '5205') from e;
select set_config('test.uid', uid::text, false) from e;
select public.community_edit_message(c.msg(uid), 'תגובה קצרה עם תוספת קטנה') from e;
select c.ok('a short edit of a placed comment of a new account is applied and stays published', (select body = 'תגובה קצרה עם תוספת קטנה' and status = 'approved' from public.research_contributions r, e where r.id = c.msg(e.uid))) ;
select public.community_edit_message(c.msg(uid), (select string_agg('מילה' || g, ' ') from generate_series(1, 120) g)) from e;
select c.ok('a placed comment grown far beyond its size is held (edit_growth is as it was)', (select status = 'pending' from public.research_contributions r, e where r.id = c.msg(e.uid)));
-- ---- suspension
create temp table s as select c.np('sus') uid;
insert into public.community_account_standing_v1(user_id, state, suspended_until) select uid, 'suspended', now() + interval '7 days' from s on conflict (user_id) do update set state = 'suspended', suspended_until = now() + interval '7 days';
select c.ok('a suspended account still cannot write inside a place', c.say(uid, 'תגובה', 'שלום', null, 'post', '5206') like 'err:community_write_suspended%') from s;
-- ---- anonymous visitors are still refused
select set_config('test.uid', '', false);
do $t$ declare m text; begin
  begin perform public.add_contribution('תגובה', 'community_2029', 'אורח', 'post', '5207', null, null, null, null, null); m := 'accepted';
  exception when others then m := sqlerrm; end;
  insert into c.r(name, ok) values ('a visitor without an account still cannot comment inside a place', m = 'community_account_required');
end $t$;
\o
select case when ok then 'PASS ' else 'FAIL ' end || name from c.r order by n;
