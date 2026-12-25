-- Behaviour of 01-apply.sql on a throwaway database (fixtures and helpers of ../community-account-trust-20261206). Every case prints PASS or FAIL.
\set QUIET on
\pset format unaligned
\pset tuples_only on
create schema c; create table c.r(n serial, name text, ok boolean);
\o /dev/null
create function c.ok(a text, b boolean) returns void language sql as $$ insert into c.r(name, ok) values (a, coalesce(b, false)) $$;
create function c.person(p_name text, p_age interval) returns uuid language sql as $$ insert into public.users(email, username, display_name, role, community_moderator, created_at) values (p_name || '@test.invalid', p_name, p_name, 'user', false, now() - p_age) returning id $$;
create function c.say(p_uid uuid, p_intent text, p_body text, p_parent uuid) returns text language plpgsql as $$
declare v uuid; begin perform set_config('test.uid', p_uid::text, false); v := public.add_contribution(p_intent, 'community_2029', p_body, null, null, p_parent, null, null, null, null);
  return (select status from public.research_contributions where id = v); exception when others then return 'err:' || sqlerrm; end $$;
create function c.why(p_uid uuid) returns text[] language sql as $$ select g.risk_codes from public.community_guest_posts g join public.research_contributions r on r.id = g.contribution_id where r.author_user_id = p_uid order by r.created_at desc limit 1 $$;
insert into public.research_contributions(author_user_id, author_name, intent, origin, status, body, created_at) select c.person('root', '300 days'), 'root', 'חידוש', 'community_2029', 'approved', b, now() - interval '2 days' from unnest(array['שורש א','שורש ב']) b;
create temp table w as select c.person('new', '10 minutes') fresh, c.person('new2', '10 minutes') link, c.person('new3', '10 minutes') spread, c.person('new4', '10 minutes') research, c.person('old', '300 days') trusted, c.person('sus', '300 days') sus,
  (select id from public.research_contributions where body = 'שורש א' limit 1) a, (select id from public.research_contributions where body = 'שורש ב' limit 1) b;
update public.users set created_at = greatest(created_at, timestamptz '2026-12-08') where username in ('new','new2','new3','new4');
select c.ok('a comment of a new account is published at once', c.say(fresh, 'תגובה', 'תודה רבה על ההסבר', a) = 'approved') from w;
select c.ok('nothing of it waits in the review list', not exists (select 1 from public.community_guest_posts g join public.research_contributions r on r.id = g.contribution_id, w where r.author_user_id = w.fresh));
select c.ok('research of the same new account still waits: ' || k, c.say(research, k, 'דבר לעץ: ' || k, a) = 'pending') from w, unnest(array['חידוש','מקור']) k;
select c.ok('a link of a new account is still held', c.say(link, 'תגובה', 'ראו https://example.com/x', a) = 'pending' and 'link' = any(c.why(link))) from w;
select c.say(spread, 'תגובה', 'אותו משפט בדיוק בכל מקום', a) from w;
select c.ok('one text spread over places is still held', c.say(spread, 'תגובה', 'אותו משפט בדיוק בכל מקום', b) = 'pending' and 'repeat_spread' = any(c.why(spread))) from w;
insert into public.community_account_standing_v1(user_id, state) select trusted, 'trusted' from w on conflict (user_id) do update set state = 'trusted';
select c.say(trusted, 'תגובה', 'קצר', a) from w;
create temp table e as select r.id, w.trusted uid from public.research_contributions r, w where r.author_user_id = w.trusted;
select set_config('test.uid', uid::text, false) from e;
select public.community_edit_message(id, (select string_agg('מילה' || g, ' ') from generate_series(1, 120) g)) from e;
select c.ok('a trusted account that lengthens its comment stays published', (select status from public.research_contributions r join e on e.id = r.id) = 'approved');
insert into public.community_account_standing_v1(user_id, state, suspended_until) select sus, 'suspended', now() + interval '7 days' from w on conflict (user_id) do update set state = 'suspended', suspended_until = excluded.suspended_until;
select c.ok('a suspended account still cannot write', c.say(sus, 'תגובה', 'שלום', a) like 'err:community_write_suspended%') from w;
\o
select case when ok then 'PASS ' else 'FAIL ' end || name from c.r order by n;
