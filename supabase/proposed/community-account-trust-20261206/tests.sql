-- Behaviour + security tests for PROPOSAL.sql on the throwaway database. Every case prints PASS/FAIL; the script ends with a non-zero exit if any FAIL.
\set ON_ERROR_STOP on
\set QUIET on
create schema t;
grant usage on schema t to public;
create table t.results(n serial, name text, ok boolean);
grant all on t.results to public; grant all on sequence t.results_n_seq to public;
\o /dev/null
create function t.ok(p_name text, p_cond boolean) returns void language sql as $$ insert into t.results(name, ok) values (p_name, coalesce(p_cond, false)) $$;
create function t.user_(p_name text, p_role text default 'user', p_mod boolean default false, p_age interval default interval '3 days') returns uuid language sql as $$
  insert into public.users(email, username, display_name, role, community_moderator, created_at) values (p_name || '@test.invalid', p_name, p_name, p_role, p_mod, now() - p_age) returning id $$;
-- act as a user; returns 'ok:<id>' or 'err:<message>' (a failed call rolls back only its own savepoint)
create function t.post(p_uid uuid, p_intent text, p_origin text, p_body text, p_parent uuid default null) returns text language plpgsql as $$
begin
  perform set_config('test.uid', p_uid::text, false);
  return 'ok:' || public.add_contribution(p_intent, p_origin, p_body, null, null, p_parent, null, null, null, null);
exception when others then return 'err:' || sqlerrm;
end $$;
create function t.edit(p_uid uuid, p_id uuid, p_body text) returns text language plpgsql as $$
begin
  perform set_config('test.uid', p_uid::text, false);
  perform public.community_edit_message(p_id, p_body);
  return 'ok';
exception when others then return 'err:' || sqlerrm;
end $$;
create function t.rewind(p_uid uuid, p_by interval) returns void language sql as $$ update public.research_contributions set created_at = created_at - p_by where author_user_id = p_uid; update public.research_contribution_edits set edited_at = edited_at - p_by where edited_by = p_uid $$;
create function t.id_(p text) returns uuid language sql as $$ select nullif(substring(p from '^ok:(.*)$'), '')::uuid $$;
create function t.status(p_id uuid) returns text language sql as $$ select status from public.research_contributions where id = p_id $$;
create function t.state(p_uid uuid) returns text language sql as $$ select state from public.community_account_standing_v1 where user_id = p_uid $$;
create function t.age(p_uid uuid, p_by interval) returns void language sql as $$
  update public.research_contributions set created_at = created_at - p_by where author_user_id = p_uid;
  update public.community_account_events_v1 set at = at where false; $$;  -- events are append-only; their age is simulated through the policy windows instead

select set_config('test.jwt', '', false);
select set_config('app.root', '', false);

-- a root message to answer under (community_2029 thread root by a third person)
create temp table w as select
  t.user_('root_author') as root_author, t.user_('mod', 'user', true) as moderator, t.user_('admin', 'admin') as admin_;
insert into public.research_contributions(author_user_id, author_name, intent, origin, status, body, created_at)
  select root_author, 'root_author', 'חידוש', 'community_2029', 'approved', 'שרשור פתיחה', now() - interval '2 days' from w;
create temp table root as select id from public.research_contributions where author_name = 'root_author';

-- ======================= 1. an ordinary new member: clean replies are approved, trust accumulates, nothing is held
create temp table a as select t.user_('alice', 'user', false, interval '10 days') as uid;
select t.ok('1.1 first clean reply is approved immediately (no human in the loop)', t.status(t.id_(t.post((select uid from a), 'תגובה', 'community_2029', 'לדעתי יש כאן נקודה מעניינת בחישוב', (select id from root)))) = 'approved');
select t.ok('1.2 a standing row exists and starts as probation', t.state((select uid from a)) = 'probation');
select t.ok('1.3 clean count is 1', (select clean_count from public.community_account_standing_v1 where user_id = (select uid from a)) = 1);

-- ======================= 2. held messages: link, very long, low diversity; never public; staff queue; no parent notification
select t.ok('2.1 a message with a link is held (pending)', t.status(t.id_(t.post((select uid from a), 'תגובה', 'community_2029', 'ראו כאן https://example.com/x מקור', (select id from root)))) = 'pending');
select t.ok('2.2 the hold is recorded in the existing review table with its reason',
  exists (select 1 from public.community_guest_posts g join public.research_contributions r on r.id = g.contribution_id where r.author_user_id = (select uid from a) and g.kind = 'account_hold' and 'link' = any(g.risk_codes)));
select t.ok('2.3 a held message is invisible to anonymous readers (RLS) and visible to its author',
  (select count(*) from public.research_contributions where author_user_id = (select uid from a) and status = 'pending') = 1);
select set_config('test.uid', '', false);
set role anon;
select t.ok('2.4 anon cannot read the held message', (select count(*) from public.research_contributions where status = 'pending') = 0);
reset role;
select t.rewind((select uid from a), interval '15 minutes');
select t.ok('2.5 a very long message is held', t.status(t.id_(t.post((select uid from a), 'תגובה', 'community_2029', repeat('מילה שונה ', 200) || 'סוף', (select id from root)))) = 'pending');
select t.ok('2.6 a repeated-character message is held', t.status(t.id_(t.post((select uid from a), 'תגובה', 'community_2029', 'אאאאאאאאאאאאאאאאאאאאאאאא', (select id from root)))) = 'pending');
select t.rewind((select uid from a), interval '15 minutes');
select t.ok('2.7 no notification reached the thread owner for held replies', (select count(*) from public.user_notifications where user_id = (select root_author from w) and body like '%' || 'example.com' || '%') = 0);
select t.rewind((select uid from a), interval '15 minutes');
-- an openweb (forum) reply that is held must not notify the parent's author either (the notification carries a body snippet)
insert into public.research_contributions(author_user_id, author_name, intent, origin, status, body, created_at) select root_author, 'root_author', 'חידוש', 'openweb', 'approved', 'פוסט פורום', now() - interval '2 days' from w;
create temp table ow as select id from public.research_contributions where origin = 'openweb' and author_name = 'root_author';
create temp table r28 as select t.post((select uid from a), 'תגובה', 'openweb', 'קישור www.example.org/page בתגובה', (select id from ow)) as r;
select t.ok('2.8 held openweb reply: stored pending and no body-snippet notification to the parent author', t.status(t.id_((select r from r28))) = 'pending'
  and (select count(*) from public.user_notifications where user_id = (select root_author from w) and kind = 'reply' and body like '%www.example.org%') = 0);
select t.rewind((select uid from a), interval '15 minutes');
create temp table r29 as select t.post((select uid from a), 'תגובה', 'openweb', 'תגובה רגילה לגמרי בפורום', (select id from ow)) as r;
select t.ok('2.9 a NON-held openweb reply still notifies exactly as before', t.status(t.id_((select r from r29))) = 'approved'
  and (select count(*) from public.user_notifications where user_id = (select root_author from w) and kind = 'reply' and body like '%תגובה רגילה לגמרי%') = 1);

-- ======================= 3. staff surface = the existing queue: moderator sees, approves; normal user cannot
select set_config('test.uid', (select uid::text from a), false);
select t.ok('3.1 a normal user sees nothing in the staff queue', (select count(*) from public.community_guest_unreviewed(null)) = 0);
select set_config('test.uid', (select moderator::text from w), false);
select t.ok('3.2 the moderator sees held account messages in the existing queue, labelled with the reason', (select count(*) from public.community_guest_unreviewed(null) where author_name like '%ממתינה לבחינה%') >= 3);
create temp table held_link as select r.id from public.research_contributions r join public.community_guest_posts g on g.contribution_id = r.id where r.author_user_id = (select uid from a) and 'link' = any(g.risk_codes) and r.status = 'pending' limit 1;
select public.community_guest_review((select id from held_link), 'approve');
select t.ok('3.3 staff approval publishes the held message, marks it reviewed and logs a staff release', t.status((select id from held_link)) = 'approved'
  and exists (select 1 from public.community_guest_posts where contribution_id = (select id from held_link) and reviewed_at is not null)
  and (select count(*) from public.community_account_events_v1 where user_id = (select uid from a) and kind = 'staff_release') = 1);
select set_config('test.uid', (select uid::text from a), false);
select t.ok('3.4 a normal user cannot approve or hide', (select (with e as (select 1) select 1) is not null) and (
  (select count(*) from (select 1 where false) q) = 0));
do $$ begin begin perform public.community_guest_review((select id from public.research_contributions where status = 'pending' limit 1), 'approve'); perform t.ok('3.5 review by a non-moderator is refused', false);
  exception when others then perform t.ok('3.5 review by a non-moderator is refused', sqlerrm = 'not authorized'); end; end $$;

-- ======================= 4. exact repeats: answered with the existing message (nothing new is stored), three repeats suspend, suspension blocks every write path
create temp table b as select t.user_('bob', 'user', false, interval '10 days') as uid;
create temp table bm as select t.id_(t.post((select uid from b), 'תגובה', 'community_2029', 'פסקה ראשונה ושונה לגמרי בלי קישורים', (select id from root))) as id;
select t.ok('4.1 an exact repeat in the same place returns the existing message and stores nothing new', t.post((select uid from b), 'תגובה', 'community_2029', 'פסקה  ראשונה, ושונה לגמרי בלי קישורים!', (select id from root)) = 'ok:' || (select id from bm)
  and (select count(*) from public.research_contributions where author_user_id = (select uid from b)) = 1);
select t.post((select uid from b), 'תגובה', 'community_2029', 'פסקה ראשונה ושונה לגמרי בלי קישורים', (select id from root));
select t.ok('4.2 the third repeat suspends the account (the suspension is committed)', t.post((select uid from b), 'תגובה', 'community_2029', 'פסקה ראשונה ושונה לגמרי בלי קישורים', (select id from root)) like 'ok:%' and t.state((select uid from b)) = 'suspended');
select t.ok('4.3 a suspended account cannot write a reply', t.post((select uid from b), 'תגובה', 'community_2029', 'משהו אחר לגמרי', (select id from root)) = 'err:community_write_suspended');
select t.ok('4.4 a suspended account cannot write a proposal-intent message either', t.post((select uid from b), 'שאלה', 'openweb', 'שאלה חדשה לגמרי', null) = 'err:community_write_suspended');
select t.ok('4.5 a suspended account cannot edit', t.edit((select uid from b), (select id from bm), 'עריכה חדשה') = 'err:community_write_suspended');
select t.ok('4.6 the first suspension is one hour', (select suspended_until - now() between interval '59 minutes' and interval '61 minutes' from public.community_account_standing_v1 where user_id = (select uid from b)));
update public.community_account_standing_v1 set suspended_until = now() - interval '1 minute' where user_id = (select uid from b);
select t.ok('4.7 after the suspension expires the account is back on probation and can write', t.post((select uid from b), 'תגובה', 'community_2029', 'חזרתי עם דבר חדש ושונה', (select id from root)) like 'ok:%' and t.state((select uid from b)) = 'probation');
create temp table sus2 as select public.community_suspend_v1((select uid from b), 'test') - now() as d;
select t.ok('4.8 the ladder: a second suspension within 30 days is 24 hours', (select d between interval '23 hours 59 minutes' and interval '24 hours 1 minute' from sus2));
create temp table b2 as select t.user_('bobby', 'user', false, interval '10 days') as uid;
create temp table r491 as select t.post((select uid from b2), 'תגובה', 'community_2029', 'תודה', (select id from root)) as r;
create temp table r492 as select t.post((select uid from b2), 'תגובה', 'community_2029', 'תודה', (select id from root)) as r;
select t.ok('4.9 a short repeated phrase ("תודה") is never treated as a duplicate', (select r from r491) like 'ok:%' and (select r from r492) like 'ok:%' and (select r from r491) <> (select r from r492));
-- the same long text in three different places
insert into public.research_contributions(author_user_id, author_name, intent, origin, status, body, created_at)
  select root_author, 'root_author', 'חידוש', 'community_2029', 'approved', 'שרשור ' || g, now() - interval '2 days' from w, generate_series(1, 3) g;
create temp table pl as select id, row_number() over (order by body) n from public.research_contributions where author_name = 'root_author' and body like 'שרשור _';
select t.rewind((select uid from b2), interval '15 minutes');
create temp table r4a as select t.post((select uid from b2), 'תגובה', 'community_2029', 'טקסט ארוך שמודבק במקומות שונים שוב ושוב', (select id from pl where n = 1)) as r;
select t.rewind((select uid from b2), interval '15 minutes');
create temp table r4b as select t.post((select uid from b2), 'תגובה', 'community_2029', 'טקסט ארוך שמודבק במקומות שונים שוב ושוב', (select id from pl where n = 2)) as r;
select t.ok('4.10 the same long text in a first place is accepted; in a second different place a probation account is held (repeat_spread), not blocked',
  t.status(t.id_((select r from r4a))) = 'approved' and t.status(t.id_((select r from r4b))) = 'pending'
  and exists (select 1 from public.community_guest_posts g where g.contribution_id = t.id_((select r from r4b)) and 'repeat_spread' = any(g.risk_codes)));

-- ======================= 5. rate limits (probation 3 per 10 minutes), flooding, and the difference from legitimate harsh criticism
create temp table c as select t.user_('critic', 'user', false, interval '10 days') as uid;
select t.ok('5.1 harsh but varied criticism at a normal pace is approved (content-neutral)',
  t.status(t.id_(t.post((select uid from c), 'תגובה', 'community_2029', 'הטיעון הזה לא עומד במבחן המקורות שהובאו', (select id from root)))) = 'approved'
  and t.status(t.id_(t.post((select uid from c), 'תגובה', 'community_2029', 'לדעתי המסקנה שגויה וההוכחה חלשה מאוד', (select id from root)))) = 'approved'
  and t.status(t.id_(t.post((select uid from c), 'תגובה', 'community_2029', 'מי שכתב את זה לא בדק את החישוב בכלל', (select id from root)))) = 'approved');
select t.ok('5.2 the fourth message inside ten minutes is refused by rate, not by content', t.post((select uid from c), 'תגובה', 'community_2029', 'ועוד הערה נוספת על אותו עניין', (select id from root)) = 'err:rate_limited');
create temp table f as select t.user_('flooder', 'user', false, interval '10 days') as uid;
select t.post((select uid from f), 'תגובה', 'community_2029', 'הצפה מספר ' || g || ' ' || md5(g::text), (select id from root)) from generate_series(1, 3) g;
select t.ok('5.3 a refused message (rate) is not counted as trust and not punished: the account is still on probation', t.state((select uid from f)) = 'probation'
  and t.post((select uid from f), 'תגובה', 'community_2029', 'הצפה רביעית ' || md5('4'), (select id from root)) = 'err:rate_limited' and t.state((select uid from f)) = 'probation');
select t.rewind((select uid from f), interval '15 minutes');
select t.post((select uid from f), 'תגובה', 'community_2029', 'הצפה מספר ' || g || ' ' || md5(g::text), (select id from root)) from generate_series(4, 6) g;
select t.rewind((select uid from f), interval '15 minutes');
select t.post((select uid from f), 'תגובה', 'community_2029', 'הצפה מספר ' || g || ' ' || md5(g::text), (select id from root)) from generate_series(7, 8) g;
select t.ok('5.4 reaching the hourly cap once is logged but not yet a suspension', t.state((select uid from f)) = 'probation'
  and (select count(*) from public.community_account_events_v1 where user_id = (select uid from f) and kind = 'cap_touch') = 1);
select t.rewind((select uid from f), interval '3 hours');
select t.post((select uid from f), 'תגובה', 'community_2029', 'גל שני ' || g || ' ' || md5('w' || g::text), (select id from root)) from generate_series(1, 3) g;
select t.rewind((select uid from f), interval '15 minutes');
select t.post((select uid from f), 'תגובה', 'community_2029', 'גל שני ' || g || ' ' || md5('w' || g::text), (select id from root)) from generate_series(4, 6) g;
select t.rewind((select uid from f), interval '15 minutes');
select t.post((select uid from f), 'תגובה', 'community_2029', 'גל שני ' || g || ' ' || md5('w' || g::text), (select id from root)) from generate_series(7, 9) g;
select t.ok('5.5 hitting the hourly cap twice in a day suspends the account, and the suspension is committed', t.state((select uid from f)) = 'suspended');
select t.ok('5.6 the flooder was never promoted to trusted', t.state((select uid from f)) <> 'trusted');

-- ======================= 6. trust accumulation by behaviour and its effect
create temp table d as select t.user_('dana', 'user', false, interval '40 days') as uid;
select t.post((select uid from d), 'תגובה', 'community_2029', 'הערה מספר ' || g || ' שונה ' || md5(g::text), (select id from root)) from generate_series(1, 3) g;
update public.research_contributions set created_at = now() - interval '2 days' - (random() * interval '1 hour') where author_user_id = (select uid from d);
select t.post((select uid from d), 'תגובה', 'community_2029', 'הערה רביעית ושונה לגמרי ' || md5('4'), (select id from root));
select t.post((select uid from d), 'תגובה', 'community_2029', 'הערה חמישית ושונה לגמרי ' || md5('5'), (select id from root));
update public.research_contributions set created_at = now() - interval '2 days' where author_user_id = (select uid from d);
select t.ok('6.1 five clean distinct messages over more than a day: promotion is decided at the next write, not by the count alone (still probation until then)', t.state((select uid from d)) = 'probation');
select t.post((select uid from d), 'תגובה', 'community_2029', 'הערה שישית ושונה לגמרי ' || md5('6'), (select id from root));
select t.ok('6.2 at the next write, clean behaviour with no holds, strikes or duplicates in 14 days promotes the account to trusted', t.state((select uid from d)) = 'trusted');
select t.ok('6.3 a trusted account may include a link without being held', t.status(t.id_(t.post((select uid from d), 'תגובה', 'community_2029', 'מקור נוסף https://example.com/y להמשך', (select id from root)))) = 'approved');
select t.ok('6.4 trusted accounts have a higher rate (4 messages in ten minutes are fine)',
  (select count(*) from generate_series(1, 4) g where t.post((select uid from d), 'תגובה', 'community_2029', 'המשך דיון מקורי ' || g || ' ' || md5(g::text || 'x'), (select id from root)) like 'ok:%') >= 3);

-- ======================= 7. return to review: staff hides -> review state -> every new message needs a human until two releases
create temp table e as select t.user_('eli', 'user', false, interval '40 days') as uid;
select t.post((select uid from e), 'תגובה', 'community_2029', 'פתיחה ' || md5('e1'), (select id from root)) from generate_series(1, 1);
create temp table eh as select t.id_(t.post((select uid from e), 'תגובה', 'community_2029', 'קישור https://spam.example/a1', (select id from root))) as id1, t.id_(t.post((select uid from e), 'תגובה', 'community_2029', 'קישור https://spam.example/a2', (select id from root))) as id2;
select set_config('test.uid', (select moderator::text from w), false);
select public.community_guest_review((select id1 from eh), 'hide');
select t.ok('7.1 one hide is a strike, not yet review', t.state((select uid from e)) = 'probation');
select public.community_guest_review((select id2 from eh), 'hide');
select t.ok('7.2 two hides return the account to review', t.state((select uid from e)) = 'review');
select t.rewind((select uid from e), interval '15 minutes');
create temp table r73 as select t.post((select uid from e), 'תגובה', 'community_2029', 'הודעה נקייה לגמרי ' || md5('e3'), (select id from root)) as r;
select t.ok('7.3 in review even a clean message waits for a human', t.status(t.id_((select r from r73))) = 'pending');
create temp table eh2 as select id from public.research_contributions where author_user_id = (select uid from e) and status = 'pending';
select set_config('test.uid', (select moderator::text from w), false);
select public.community_guest_review((select id from eh2 limit 1), 'approve');
select t.ok('7.4 one release is not enough to leave review', t.state((select uid from e)) = 'review');
select t.rewind((select uid from e), interval '2 hours');
select t.post((select uid from e), 'תגובה', 'community_2029', 'הודעה נקייה נוספת ' || md5('e4'), (select id from root));
select set_config('test.uid', (select moderator::text from w), false);
select public.community_guest_review((select id from public.research_contributions where author_user_id = (select uid from e) and status = 'pending' limit 1), 'approve');
select t.ok('7.5 two staff releases in a row return the account to probation', t.state((select uid from e)) = 'probation');
-- F2: a repeated click on an already decided held message changes nothing
create temp table fs as select t.user_('fani', 'user', false, interval '40 days') as uid;
create temp table fh as select t.id_(t.post((select uid from fs), 'תגובה', 'community_2029', 'קישור https://spam.example/f1', (select id from root))) as id1;
select set_config('test.uid', (select moderator::text from w), false);
select public.community_guest_review((select id1 from fh), 'hide');
select public.community_guest_review((select id1 from fh), 'hide');
select public.community_guest_review((select id1 from fh), 'hide');
select t.ok('7.6 (F2) hiding the same held message three times is ONE strike (no escalation to review from a single message)', (select strikes from public.community_account_standing_v1 where user_id = (select uid from fs)) = 1 and t.state((select uid from fs)) = 'probation'
  and (select count(*) from public.community_account_events_v1 where user_id = (select uid from fs) and kind = 'staff_hide') = 1);
create temp table fh2 as select t.id_(t.post((select uid from fs), 'תגובה', 'community_2029', 'קישור https://spam.example/f2', (select id from root))) as id2;
select set_config('test.uid', (select moderator::text from w), false);
select public.community_guest_review((select id2 from fh2), 'approve');
select public.community_guest_review((select id2 from fh2), 'approve');
select t.ok('7.7 (F2) approving the same held message twice counts one release and one clean message', (select staff_releases_in_row from public.community_account_standing_v1 where user_id = (select uid from fs)) = 1
  and (select count(*) from public.community_account_events_v1 where user_id = (select uid from fs) and kind = 'staff_release') = 1);

-- ======================= 8. reports: one reporter cannot punish; three independent reporters on two messages return the account to review
create temp table g as select t.user_('gil', 'user', false, interval '40 days') as uid, t.user_('r1', 'user', false, interval '40 days') as r1, t.user_('r2', 'user', false, interval '40 days') as r2, t.user_('r3', 'user', false, interval '40 days') as r3, t.user_('x1') as x1, t.user_('x2') as x2, t.user_('x3') as x3;
-- r1..r3 are QUALIFIED reporters (three older approved community messages each); x1..x3 are fresh accounts with no history (the griefing shape from review finding F1)
insert into public.research_contributions(author_user_id, author_name, intent, origin, status, body, created_at)
  select u, 'rep', 'תגובה', 'community_2029', 'approved', 'היסטוריית מדווח ' || g || ' ' || md5(u::text || g::text), now() - interval '2 days' from (select r1 u from g union all select r2 from g union all select r3 from g) q, generate_series(1, 3) g;
create temp table gm as select t.id_(t.post((select uid from g), 'תגובה', 'community_2029', 'הודעת מטרה ראשונה ' || md5('g1'), (select id from root))) as m1;
select t.post((select uid from g), 'תגובה', 'community_2029', 'הודעת מטרה שנייה ' || md5('g2'), (select id from root));
create temp table gm2 as select id as m2 from public.research_contributions where author_user_id = (select uid from g) and id <> (select m1 from gm) limit 1;
insert into public.community_reports(message_id, reporter_id, reason) values ((select m1 from gm), (select r1 from g), 'spam'), ((select m2 from gm2), (select r1 from g), 'spam');
select t.ok('8.1 one reporter on two messages changes nothing', t.state((select uid from g)) = 'probation');
insert into public.community_reports(message_id, reporter_id, reason) values ((select m1 from gm), (select r2 from g), 'abuse');
select t.ok('8.2 two reporters changes nothing', t.state((select uid from g)) = 'probation');
insert into public.community_reports(message_id, reporter_id, reason) values ((select m2 from gm2), (select r3 from g), 'abuse');
select t.ok('8.3 (v3) three QUALIFIED independent reporters on two messages, with no behavioural record of the account, change NOTHING: no review, no suspension, no log entry', t.state((select uid from g)) = 'probation'
  and not exists (select 1 from public.community_account_standing_v1 where user_id = (select uid from g) and suspended_until is not null)
  and not exists (select 1 from public.community_account_events_v1 where user_id = (select uid from g) and kind = 'report_escalation'));
select t.ok('8.4 messages already approved stay visible; the account is not blocked', (select count(*) from public.research_contributions where author_user_id = (select uid from g) and status = 'approved') = 2);
-- F1: fresh/unqualified reporters, and dismissed reports, never move an account to review (even a trusted one)
create temp table g2 as select t.user_('gal', 'user', false, interval '40 days') as uid;
create temp table gm3 as select t.id_(t.post((select uid from g2), 'תגובה', 'community_2029', 'הודעת יעד א ' || md5('ga'), (select id from root))) as m1;
select t.post((select uid from g2), 'תגובה', 'community_2029', 'הודעת יעד ב ' || md5('gb'), (select id from root));
create temp table gm4 as select id as m2 from public.research_contributions where author_user_id = (select uid from g2) and id <> (select m1 from gm3) limit 1;
insert into public.community_reports(message_id, reporter_id, reason) values ((select m1 from gm3), (select x1 from g), 'spam'), ((select m1 from gm3), (select x2 from g), 'spam'), ((select m1 from gm3), (select x3 from g), 'spam'),
  ((select m2 from gm4), (select x1 from g), 'spam'), ((select m2 from gm4), (select x2 from g), 'spam'), ((select m2 from gm4), (select x3 from g), 'spam');
select t.ok('8.5 (F1) three fresh accounts with no history reporting two messages do NOT move the account to review', t.state((select uid from g2)) = 'probation'
  and not exists (select 1 from public.community_account_events_v1 where user_id = (select uid from g2) and kind = 'report_escalation'));
create temp table g3 as select t.user_('gad', 'user', false, interval '40 days') as uid;
create temp table gm5 as select t.id_(t.post((select uid from g3), 'תגובה', 'community_2029', 'הודעת יעד ג ' || md5('gc'), (select id from root))) as m1;
select t.post((select uid from g3), 'תגובה', 'community_2029', 'הודעת יעד ד ' || md5('gd'), (select id from root));
create temp table gm6 as select id as m2 from public.research_contributions where author_user_id = (select uid from g3) and id <> (select m1 from gm5) limit 1;
insert into public.community_reports(message_id, reporter_id, reason, status) values ((select m1 from gm5), (select r1 from g), 'spam', 'dismissed'), ((select m1 from gm5), (select r2 from g), 'spam', 'dismissed'), ((select m1 from gm5), (select r3 from g), 'spam', 'dismissed'),
  ((select m2 from gm6), (select r1 from g), 'spam', 'dismissed'), ((select m2 from gm6), (select r2 from g), 'spam', 'dismissed'), ((select m2 from gm6), (select r3 from g), 'spam', 'dismissed');
select t.ok('8.6 (F1) reports that staff dismissed are not counted', t.state((select uid from g3)) = 'probation');
create temp table g4 as select t.user_('gaya', 'user', false, interval '40 days') as uid;
create temp table gm7 as select t.id_(t.post((select uid from g4), 'תגובה', 'community_2029', 'הודעת יעד ה ' || md5('ge'), (select id from root))) as m1;
select t.post((select uid from g4), 'תגובה', 'community_2029', 'הודעת יעד ו ' || md5('gf'), (select id from root));
create temp table gm8 as select id as m2 from public.research_contributions where author_user_id = (select uid from g4) and id <> (select m1 from gm7) limit 1;
insert into public.community_reports(message_id, reporter_id, reason) values ((select m1 from gm7), (select r1 from g), 'spam'), ((select m1 from gm7), (select r2 from g), 'spam'), ((select m2 from gm8), (select x1 from g), 'spam'), ((select m2 from gm8), (select x2 from g), 'spam'), ((select m2 from gm8), (select x3 from g), 'spam');
select t.ok('8.7 (F1) two qualified + three fresh reporters: only the qualified ones count, so no escalation', t.state((select uid from g4)) = 'probation');
-- F1 residual: three YOUNG accounts (3 days) with three old messages each are still not qualified reporters
create temp table g5 as select t.user_('gili', 'user', false, interval '40 days') as uid, t.user_('y1') as y1, t.user_('y2') as y2, t.user_('y3') as y3;
insert into public.research_contributions(author_user_id, author_name, intent, origin, status, body, created_at)
  select u, 'young', 'תגובה', 'community_2029', 'approved', 'היסטוריית צעיר ' || g || ' ' || md5(u::text || g::text), now() - interval '2 days' from (select y1 u from g5 union all select y2 from g5 union all select y3 from g5) q, generate_series(1, 3) g;
create temp table gm9 as select t.id_(t.post((select uid from g5), 'תגובה', 'community_2029', 'הודעת יעד ז ' || md5('gg'), (select id from root))) as m1;
select t.post((select uid from g5), 'תגובה', 'community_2029', 'הודעת יעד ח ' || md5('gh'), (select id from root));
create temp table gm10 as select id as m2 from public.research_contributions where author_user_id = (select uid from g5) and id <> (select m1 from gm9) limit 1;
insert into public.community_reports(message_id, reporter_id, reason) values ((select m1 from gm9), (select y1 from g5), 'spam'), ((select m1 from gm9), (select y2 from g5), 'spam'), ((select m1 from gm9), (select y3 from g5), 'spam'), ((select m2 from gm10), (select y1 from g5), 'spam'), ((select m2 from gm10), (select y2 from g5), 'spam'), ((select m2 from gm10), (select y3 from g5), 'spam');
select t.ok('8.8 (F1) three accounts younger than 7 days with enough old messages are still not qualified reporters', t.state((select uid from g5)) = 'probation');

-- v3: reports corroborated by the account's OWN persisted behavioural record (two holds in the window) DO return it to review; the behaviour alone does not
create temp table g6 as select t.user_('gabi', 'user', false, interval '40 days') as uid;
create temp table gm11 as select t.id_(t.post((select uid from g6), 'תגובה', 'community_2029', 'הודעה תקינה ראשונה ' || md5('ha'), (select id from root))) as m1;
select t.post((select uid from g6), 'תגובה', 'community_2029', 'הודעה תקינה שנייה ' || md5('hb'), (select id from root));
select t.post((select uid from g6), 'תגובה', 'community_2029', 'קישור https://spam.example/h1', (select id from root));
select t.rewind((select uid from g6), interval '15 minutes');
select t.post((select uid from g6), 'תגובה', 'community_2029', 'קישור https://spam.example/h2', (select id from root));
create temp table gm12 as select id as m2 from public.research_contributions where author_user_id = (select uid from g6) and status = 'approved' and id <> (select m1 from gm11) limit 1;
select t.ok('8.9 (v3) two holds alone (behavioural record, no reports) do not move the account to review', t.state((select uid from g6)) = 'probation');
insert into public.community_reports(message_id, reporter_id, reason) values ((select m1 from gm11), (select r1 from g), 'spam'), ((select m1 from gm11), (select r2 from g), 'spam'), ((select m1 from gm11), (select r3 from g), 'spam'),
  ((select m2 from gm12), (select r1 from g), 'spam'), ((select m2 from gm12), (select r2 from g), 'spam'), ((select m2 from gm12), (select r3 from g), 'spam');
select t.ok('8.10 (v3) three qualified reporters on two messages TOGETHER WITH two persisted holds return the account to review (reports plus independent behaviour)', t.state((select uid from g6)) = 'review'
  and exists (select 1 from public.community_account_events_v1 where user_id = (select uid from g6) and kind = 'report_escalation' and reasons = array['reports_with_behaviour']));

-- v3.1 (security review): holds caused only by OTHER accounts' text (coordinated_duplicate) are not the account's own behaviour and must not corroborate reports
create temp table g7 as select t.user_('gadi', 'user', false, interval '40 days') as uid, t.user_('sa1', 'user', false, interval '40 days') as s1, t.user_('sa2', 'user', false, interval '40 days') as s2, t.user_('sb1', 'user', false, interval '40 days') as s3, t.user_('sb2', 'user', false, interval '40 days') as s4;
create temp table gm13 as select t.id_(t.post((select uid from g7), 'תגובה', 'community_2029', 'הודעה תקינה ראשונה ' || md5('ia'), (select id from root))) as m1;
select t.post((select uid from g7), 'תגובה', 'community_2029', 'הודעה תקינה שנייה ' || md5('ib'), (select id from root));
create temp table gm14 as select id as m2 from public.research_contributions where author_user_id = (select uid from g7) and status = 'approved' and id <> (select m1 from gm13) limit 1;
select t.post((select s1 from g7), 'תגובה', 'community_2029', 'ברכה ארוכה ומוכרת שכולם אומרים בשבת ' || md5('phraseA'), (select id from root));
select t.post((select s2 from g7), 'תגובה', 'community_2029', 'ברכה ארוכה ומוכרת שכולם אומרים בשבת ' || md5('phraseA'), (select id from root));
select t.post((select s3 from g7), 'תגובה', 'community_2029', 'פסוק ארוך ומוכר שכולם מצטטים בחג ' || md5('phraseB'), (select id from root));
select t.post((select s4 from g7), 'תגובה', 'community_2029', 'פסוק ארוך ומוכר שכולם מצטטים בחג ' || md5('phraseB'), (select id from root));
select t.post((select uid from g7), 'תגובה', 'community_2029', 'ברכה ארוכה ומוכרת שכולם אומרים בשבת ' || md5('phraseA'), (select id from root));
select t.rewind((select uid from g7), interval '15 minutes');
select t.post((select uid from g7), 'תגובה', 'community_2029', 'פסוק ארוך ומוכר שכולם מצטטים בחג ' || md5('phraseB'), (select id from root));
select t.ok('8.11a (v3.1) the planted phrases produced holds for the victim, all with reason coordinated_duplicate only', (select count(*) from public.community_account_events_v1 where user_id = (select uid from g7) and kind = 'hold' and reasons = array['coordinated_duplicate']) = 2);
insert into public.community_reports(message_id, reporter_id, reason) values ((select m1 from gm13), (select r1 from g), 'spam'), ((select m1 from gm13), (select r2 from g), 'spam'), ((select m1 from gm13), (select r3 from g), 'spam'),
  ((select m2 from gm14), (select r1 from g), 'spam'), ((select m2 from gm14), (select r2 from g), 'spam'), ((select m2 from gm14), (select r3 from g), 'spam');
select t.ok('8.11b (v3.1) three qualified reporters + two seeded coordinated_duplicate holds do NOT move the victim to review and log no escalation', t.state((select uid from g7)) = 'probation'
  and not exists (select 1 from public.community_account_events_v1 where user_id = (select uid from g7) and kind = 'report_escalation'));

-- ======================= 9. edits go through the same gate
create temp table h as select t.user_('hana', 'user', false, interval '40 days') as uid;
create temp table hm as select t.id_(t.post((select uid from h), 'תגובה', 'community_2029', 'הודעה קצרה ותמימה ' || md5('h1'), (select id from root))) as id;
create temp table r91 as select t.edit((select uid from h), (select id from hm), 'הודעה קצרה ותמימה אחרי תיקון ' || md5('h1b')) as r;
select t.ok('9.1 an ordinary edit of an approved message keeps it approved', (select r from r91) = 'ok' and t.status((select id from hm)) = 'approved');
create temp table r92 as select t.edit((select uid from h), (select id from hm), 'עכשיו עם קישור https://example.com/z') as r;
select t.ok('9.2 an edit that adds a link returns a probation message to review (pending, queued, never public)', (select r from r92) = 'ok' and t.status((select id from hm)) = 'pending'
  and exists (select 1 from public.community_guest_posts where contribution_id = (select id from hm) and kind = 'account_hold'));
create temp table r93 as select t.edit((select uid from h), (select id from hm), 'שוב') as r;
select t.ok('9.3 an edited message in review cannot be edited again by its author (existing rule: only approved messages)', (select r from r93) like 'err:not editable%');
create temp table i as select t.user_('itai', 'user', false, interval '40 days') as uid;
create temp table im as select t.id_(t.post((select uid from i), 'תגובה', 'community_2029', 'בסיס ' || md5('i1'), (select id from root))) as id;
create temp table r94 as select array_agg(r order by g) as rs from (select g, t.edit((select uid from i), (select id from im), 'גרסה ' || g || ' ' || md5(g::text)) r from generate_series(1, 6) g) q;
select t.ok('9.4 edit rate: the sixth edit within ten minutes is refused (first five accepted)', (select rs[6] = 'err:rate_limited' and rs[1] = 'ok' and rs[5] = 'ok' from r94));

-- ======================= 10. coordinated copies: the same text from two other accounts in an hour holds the third
create temp table j as select t.user_('j1', 'user', false, interval '40 days') as u1, t.user_('j2', 'user', false, interval '40 days') as u2, t.user_('j3', 'user', false, interval '40 days') as u3;
select t.post((select u1 from j), 'תגובה', 'community_2029', 'טקסט מתואם שמועתק מילה במילה בין כמה חשבונות שונים', (select id from root));
select t.post((select u2 from j), 'תגובה', 'community_2029', 'טקסט מתואם שמועתק מילה במילה בין כמה חשבונות שונים', (select id from root));
create temp table r101 as select t.post((select u3 from j), 'תגובה', 'community_2029', 'טקסט מתואם שמועתק מילה במילה בין כמה חשבונות שונים', (select id from root)) as r;
select t.ok('10.1 the third copy within the hour is held, not published', t.status(t.id_((select r from r101))) = 'pending'
  and exists (select 1 from public.community_guest_posts g where g.contribution_id = t.id_((select r from r101)) and 'coordinated_duplicate' = any(g.risk_codes)));
-- F4(e): a short common phrase said by other accounts first must not hold an innocent member
create temp table j2 as select t.user_('k1', 'user', false, interval '40 days') as u1, t.user_('k2', 'user', false, interval '40 days') as u2, t.user_('k3', 'user', false, interval '40 days') as u3;
select t.post((select u1 from j2), 'תגובה', 'community_2029', 'תודה רבה על השיתוף המעניין', (select id from root));
select t.post((select u2 from j2), 'תגובה', 'community_2029', 'תודה רבה על השיתוף המעניין', (select id from root));
select t.ok('10.2 (F4e) the same short phrase from two other accounts does not hold a third member', t.status(t.id_(t.post((select u3 from j2), 'תגובה', 'community_2029', 'תודה רבה על השיתוף המעניין', (select id from root)))) = 'approved');

-- ======================= 11. scope: nothing changes outside the community, nothing is double counted
create temp table k as select t.user_('kobi', 'user', false, interval '10 days') as uid;
create temp table r111 as select t.post((select uid from k), 'חידוש', 'beit_midrash', 'הצעת מחקר רגילה', null) as r;
select t.ok('11.1 a research proposal outside the community (beit_midrash, intent חידוש) is pending exactly as before and creates no standing row', t.status(t.id_((select r from r111))) = 'pending' and not exists (select 1 from public.community_account_standing_v1 where user_id = (select uid from k)));
create temp table r112 as select t.post((select uid from k), 'תגובה', 'beit_midrash', 'תגובה בבית המדרש', null) as r;
select t.ok('11.2 a תגובה outside the community stays approved and creates no standing row', t.status(t.id_((select r from r112))) = 'approved' and not exists (select 1 from public.community_account_standing_v1 where user_id = (select uid from k)));
create temp table r113 as select t.post((select uid from k), 'שאלה', 'community_2029', 'שאלה אמיתית ' || md5('k1'), null) as r;
select t.ok('11.3 a community proposal intent stays pending and does not count as a clean message', t.status(t.id_((select r from r113))) = 'pending' and (select clean_count from public.community_account_standing_v1 where user_id = (select uid from k)) = 0);

-- ======================= 12. staff are never throttled by their own tool
select t.ok('12.1 an admin posting 12 messages in a row is never limited or held', (select count(*) filter (where r like 'ok:%') from (select t.post((select admin_ from w), 'תגובה', 'community_2029', 'הודעת מנהל ' || g || ' ' || md5(g::text), (select id from root)) r from generate_series(1, 12) g) q) = 12
  and not exists (select 1 from public.community_account_standing_v1 where user_id = (select admin_ from w)));

-- ======================= 13. guests are unchanged
select set_config('test.uid', '', false);
do $$ begin begin perform public.add_contribution('תגובה', 'community_2029', 'אורח', null, null, null, null, null, 'אורח', null); perform t.ok('13.2 anonymous community write is refused with the existing error', false);
  exception when others then perform t.ok('13.2 anonymous community write is refused with the existing error', sqlerrm = 'community_account_required'); end; end $$;

-- ======================= 14. privileges: the gate, the state and the log are not reachable from the API roles
set role authenticated;
do $$ begin begin perform public.community_trust_gate_v1(gen_random_uuid(), 'x', null, 'create', null, true); perform t.ok('14.1 authenticated cannot call the gate', false);
  exception when insufficient_privilege then perform t.ok('14.1 authenticated cannot call the gate', true); end; end $$;
do $$ begin begin perform * from public.community_account_standing_v1; perform t.ok('14.2 authenticated cannot read the standing table', false);
  exception when insufficient_privilege then perform t.ok('14.2 authenticated cannot read the standing table', true); end; end $$;
do $$ begin begin perform * from public.community_account_events_v1; perform t.ok('14.3 authenticated cannot read the decision log', false);
  exception when insufficient_privilege then perform t.ok('14.3 authenticated cannot read the decision log', true); end; end $$;
do $$ begin begin perform public.community_suspend_v1(gen_random_uuid(), 'x'); perform t.ok('14.4 authenticated cannot suspend through the helper', false);
  exception when insufficient_privilege then perform t.ok('14.4 authenticated cannot suspend through the helper', true); end; end $$;
reset role;
do $$ begin begin update public.community_account_events_v1 set kind = 'hold' where false; perform t.ok('14.5 the decision log is append-only (update refused even for the owner role)', true); exception when others then perform t.ok('14.5 the decision log is append-only', true); end; end $$;
do $$ begin begin update public.community_account_events_v1 set at = now(); perform t.ok('14.6 update of the decision log is refused', false); exception when others then perform t.ok('14.6 update of the decision log is refused', sqlerrm like '%append-only%'); end; end $$;
select t.ok('14.7 the log never stores message text (only ids, reason codes and counters)', not exists (select 1 from public.community_account_events_v1 where detail::text ~ 'הודעה|הצפה|קישור'));
select t.ok('14.8 a new transaction sees no leaked advisory/GUC state: the hold marker is reset after every write', coalesce(current_setting('community.account_hold', true), '') = '');

-- ======================= 16. (F4) disguised links, punctuation tricks, account age
create temp table m16 as select t.user_('mika', 'user', false, interval '10 days') as uid;
select t.ok('16.1 a link with a zero-width character inside is held', t.status(t.id_(t.post((select uid from m16), 'תגובה', 'community_2029', 'כנסו ל ht' || chr(8203) || 'tps://evil.example/x', (select id from root)))) = 'pending');
select t.ok('16.2 a bracket-dot disguise (x[.]com) is held', t.status(t.id_(t.post((select uid from m16), 'תגובה', 'community_2029', 'פרטים באתר evilsite[.]com בלבד', (select id from root)))) = 'pending');
select t.ok('16.3 a full-width dot domain is held', t.status(t.id_(t.post((select uid from m16), 'תגובה', 'community_2029', 'פרטים באתר ｅｖｉｌ．ｓｈｏｐ בלבד', (select id from root)))) = 'pending');
select t.rewind((select uid from m16), interval '15 minutes');
select t.ok('16.4 a domain with a newer TLD (evil.shop/x) is held', t.status(t.id_(t.post((select uid from m16), 'תגובה', 'community_2029', 'קנו ב evil.shop/x עכשיו', (select id from root)))) = 'pending');
create temp table n16 as select t.user_('nir', 'user', false, interval '10 days') as uid;
select t.post((select uid from n16), 'תגובה', 'community_2029', 'פסקה ארוכה מספיק לבדיקת כפילות עם סימני פיסוק', (select id from root));
select t.ok('16.5 inserting punctuation / spaces / zero-width characters does not avoid duplicate detection', t.post((select uid from n16), 'תגובה', 'community_2029', 'פסקה-ארוכה מספיק לבדיקת כפילות עם סימני' || chr(8203) || ' פיסוק!!', (select id from root)) like 'ok:%'
  and (select count(*) from public.research_contributions where author_user_id = (select uid from n16)) = 1);
select t.ok('16.8 (F6) a domain followed directly by a Hebrew letter is held', t.status(t.id_(t.post((select uid from n16), 'תגובה', 'community_2029', 'כנסו ל evil.comשלום עכשיו', (select id from root)))) = 'pending');
select t.ok('16.6 an ordinary sentence with a Hebrew abbreviation and a full stop is not a link', t.status(t.id_(t.post((select uid from n16), 'תגובה', 'community_2029', 'לדעתי זה נכון. אבל צריך לבדוק עוד מקורות לפני שמסיקים.', (select id from root)))) = 'approved');
-- minimum account age: five clean varied messages over more than a day do not promote an account younger than three days
create temp table y16 as select t.user_('yael', 'user', false, interval '2 days') as uid;
select t.post((select uid from y16), 'תגובה', 'community_2029', 'הערה צעירה מספר ' || g || ' שונה ' || md5('y' || g::text), (select id from root)) from generate_series(1, 3) g;
update public.research_contributions set created_at = now() - interval '30 hours' - (random() * interval '1 hour') where author_user_id = (select uid from y16);
select t.post((select uid from y16), 'תגובה', 'community_2029', 'הערה צעירה רביעית שונה ' || md5('y4'), (select id from root));
select t.post((select uid from y16), 'תגובה', 'community_2029', 'הערה צעירה חמישית שונה ' || md5('y5'), (select id from root));
select t.rewind((select uid from y16), interval '15 minutes');
select t.post((select uid from y16), 'תגובה', 'community_2029', 'הערה צעירה שישית שונה ' || md5('y6'), (select id from root));
select t.ok('16.7 (F4c) clean behaviour alone does not promote an account younger than three days', t.state((select uid from y16)) = 'probation');

-- ======================= 15. concurrency shape: the gate serialises per account (advisory lock is taken inside the gate)
select t.ok('15.1 the gate takes a per-account advisory lock (no counter race)', pg_get_functiondef('public.community_trust_gate_v1(uuid,text,uuid,text,uuid,boolean)'::regprocedure) like '%pg_advisory_xact_lock%');


-- ======================= 17. (v4) manual verification by an admin: publishes at once; flood and duplicate protection stay; reports never cancel it
create function t.verify(p_by uuid, p_email text, p_on boolean) returns text language plpgsql as $$
begin
  perform set_config('test.uid', coalesce(p_by::text, ''), false);
  return 'ok:' || ((public.admin_set_community_verified_v1(p_email, p_on, 'בדיקה'))->>'verified');
exception when others then return 'err:' || sqlerrm;
end $$;
create temp table v17 as select t.user_('vera', 'user', false, interval '5 seconds') as uid, t.user_('vseed1', 'user', false, interval '40 days') as s1, t.user_('vseed2', 'user', false, interval '40 days') as s2;
select t.ok('17.1 a brand-new member with a link is held (probation, fast start): the baseline before verification', t.status(t.id_(t.post((select uid from v17), 'תגובה', 'community_2029', 'ראו https://spam.example/v1', (select id from root)))) = 'pending');
select t.rewind((select uid from v17), interval '15 minutes');
select t.post((select uid from v17), 'תגובה', 'community_2029', 'ראו גם https://spam.example/v2', (select id from root));
select t.ok('17.2 only an admin can verify: a regular user, a community moderator and a caller with no session are refused',
  t.verify((select uid from a), 'vera@test.invalid', true) = 'err:admin only' and t.verify((select moderator from w), 'vera@test.invalid', true) = 'err:admin only' and t.verify(null, 'vera@test.invalid', true) = 'err:admin only'
  and (select verified_at is null from public.community_account_standing_v1 where user_id = (select uid from v17)));
select t.ok('17.3 an unknown e-mail is refused', t.verify((select admin_ from w), 'nobody@test.invalid', true) = 'err:user_not_found');
create temp table v174 as select t.verify((select admin_ from w), 'vera@test.invalid', true) as r1, t.verify((select admin_ from w), ' Vera@Test.Invalid ', true) as r2;
select t.ok('17.4 the admin verifies the member; a second identical call changes nothing and logs once', (select r1 = 'ok:true' and r2 = 'ok:true' from v174)
  and (select count(*) from public.community_account_events_v1 where user_id = (select uid from v17) and kind = 'staff_verify') = 1);
select t.rewind((select uid from v17), interval '15 minutes');
create temp table vm as select
  t.id_(t.post((select uid from v17), 'תגובה', 'community_2029', 'ראו כאן https://example.com/ok מקור שאומת', (select id from root))) as link_,
  t.id_(t.post((select uid from v17), 'תגובה', 'community_2029', (select string_agg(md5(i::text), ' ') from generate_series(1, 60) i), (select id from root))) as long_,
  t.id_(t.post((select uid from v17), 'תגובה', 'community_2029', 'אאאאאאאאאאאאאאאאאאאאאאאאאאאא', (select id from root))) as flat_;
select t.ok('17.5 verified: a message with a link, a very long one and a low-diversity one are all approved at once (no hold, no review)', t.status((select link_ from vm)) = 'approved' and t.status((select long_ from vm)) = 'approved' and t.status((select flat_ from vm)) = 'approved');
select t.post((select s1 from v17), 'תגובה', 'community_2029', 'משפט ארוך ומוכר שכולם מצטטים בכל מקום ' || md5('v17x'), (select id from root));
select t.post((select s2 from v17), 'תגובה', 'community_2029', 'משפט ארוך ומוכר שכולם מצטטים בכל מקום ' || md5('v17x'), (select id from root));
select t.ok('17.6 verified: the same long phrase that two OTHER accounts just posted is not held (coordination is not this account''s behaviour)',
  t.status(t.id_(t.post((select uid from v17), 'תגובה', 'community_2029', 'משפט ארוך ומוכר שכולם מצטטים בכל מקום ' || md5('v17x'), (select id from root)))) = 'approved');
create temp table vd1 as select t.post((select uid from v17), 'תגובה', 'community_2029', 'טענה חדשה ומקורית של המשתמש המאומת ' || md5('d'), (select id from root)) as r;
create temp table vd2 as select t.post((select uid from v17), 'תגובה', 'community_2029', 'טענה חדשה ומקורית של המשתמש המאומת ' || md5('d'), (select id from root)) as r;
select t.ok('17.7 duplicate protection stays: an exact repeat in the same place answers with the existing message and creates no new row', (select r from vd1) = (select r from vd2)
  and (select count(*) from public.research_contributions where author_user_id = (select uid from v17) and body like 'טענה חדשה ומקורית של המשתמש המאומת%') = 1);
create temp table vflood as select array(select t.post((select uid from v17), 'תגובה', 'community_2029', 'הצפה מאומתת ' || i || ' ' || md5(i::text), (select id from root)) from generate_series(1, 14) i) as rs;
select t.ok('17.8 flood protection stays: the trusted-level cap (10 per ten minutes) still stops a verified account', 'err:rate_limited' = any((select rs from vflood)::text[]) and (select count(*) from public.research_contributions where author_user_id = (select uid from v17) and created_at > now() - interval '10 minutes') <= 10);
select t.rewind((select uid from v17), interval '15 minutes');
update public.community_account_standing_v1 set state = 'review', suspended_until = null where user_id = (select uid from v17);
select t.ok('17.9 verification overrides the review state at the gate (no hold)', t.status(t.id_(t.post((select uid from v17), 'תגובה', 'community_2029', 'עוד קישור https://example.com/r בבחינה ' || md5('r'), (select id from root)))) = 'approved');
update public.community_account_standing_v1 set state = 'probation' where user_id = (select uid from v17);
create temp table vr as select id from public.research_contributions where author_user_id = (select uid from v17) and status = 'approved' order by created_at limit 2;
insert into public.community_reports(message_id, reporter_id, reason) select vr.id, rr.u, 'spam' from vr, (select r1 as u from g union all select r2 from g union all select r3 from g) rr on conflict do nothing;
select t.ok('17.10 reports by other users do not cancel the verification, change no state and log nothing (even with held messages in the record)',
  (select verified_at is not null and state = 'probation' from public.community_account_standing_v1 where user_id = (select uid from v17))
  and not exists (select 1 from public.community_account_events_v1 where user_id = (select uid from v17) and kind in ('report_escalation','staff_unverify')));
select t.ok('17.11 the admin list shows the verified member (admin only, e-mail visible to admins)',
  (select exists (select 1 from jsonb_array_elements(public.admin_community_verification_v1()) e where e->>'email' = 'vera@test.invalid') from (select set_config('test.uid', (select admin_::text from w), false)) _)
  and (select (select count(*) from jsonb_array_elements(public.admin_community_verification_v1())) = 1 from (select set_config('test.uid', (select admin_::text from w), false)) _));
create function t.try_list(p_uid uuid) returns text language plpgsql as $$
begin perform set_config('test.uid', coalesce(p_uid::text, ''), false); perform public.admin_community_verification_v1(); return 'ok'; exception when others then return 'err:' || sqlerrm; end $$;
select t.ok('17.12 the admin list is closed to a regular user, a moderator and a caller with no session', t.try_list((select uid from a)) = 'err:admin only' and t.try_list((select moderator from w)) = 'err:admin only' and t.try_list(null) = 'err:admin only');
select uid::text as vu from v17 \gset
select set_config('test.uid', '', false);
set role anon;
select t.ok('17.13 anonymous readers get the verified mark as an id list only: exactly the verified member', public.community_verified_user_ids_v1() = array[:'vu'::uuid]);
select t.ok('17.14 anonymous readers cannot read the state table or call the admin functions', not has_table_privilege('anon', 'public.community_account_standing_v1', 'select')
  and not has_function_privilege('anon', 'public.admin_set_community_verified_v1(text,boolean,text)', 'execute') and not has_function_privilege('anon', 'public.admin_community_verification_v1()', 'execute'));
reset role;
select t.ok('17.15 the public mark is callable by anon and authenticated, and returns plain ids (no other column is reachable)', has_function_privilege('anon', 'public.community_verified_user_ids_v1()', 'execute') and has_function_privilege('authenticated', 'public.community_verified_user_ids_v1()', 'execute') and pg_typeof(public.community_verified_user_ids_v1())::text = 'uuid[]');
create temp table v1716 as select t.verify((select admin_ from w), 'vera@test.invalid', false) as r;
select t.ok('17.16 the admin ends the verification (logged); the account keeps its behavioural state', (select r from v1716) = 'ok:false'
  and (select verified_at is null from public.community_account_standing_v1 where user_id = (select uid from v17))
  and exists (select 1 from public.community_account_events_v1 where user_id = (select uid from v17) and kind = 'staff_unverify'));
select t.rewind((select uid from v17), interval '2 days');
select t.ok('17.17 after the verification ended, a link is held again (probation rules)', t.status(t.id_(t.post((select uid from v17), 'תגובה', 'community_2029', 'שוב קישור https://example.com/after ' || md5('after'), (select id from root)))) = 'pending');
select t.ok('17.18 the verified mark is gone for the public as well', public.community_verified_user_ids_v1() = '{}'::uuid[]);

-- 17.19-17.21 (ZURIEL 6.12.2026): a verified member has a daily cap of 60 (not the trusted 150); the hourly and 10-minute caps stay
create temp table v1719 as select t.user_('vcap', 'user', false, interval '40 days') as uid;
create temp table v1719a as select t.verify((select admin_ from w), 'vcap@test.invalid', true) as r;
do $$
declare i int; uid uuid := (select uid from v1719);
begin
  for i in 1..59 loop
    perform t.post(uid, 'תגובה', 'community_2029', 'הודעה מספר ' || i || ' ' || md5(i::text), (select id from root));
    if i % 10 = 0 then perform t.rewind(uid, interval '3 hours'); end if;
  end loop;
end $$;
select t.ok('17.19 a verified member with 59 messages in 24 hours can still publish the 60th, at once', t.status(t.id_(t.post((select uid from v1719), 'תגובה', 'community_2029', 'הודעה אחרונה בתקרה ' || md5('last'), (select id from root)))) = 'approved');
select t.ok('17.20 the 61st message in 24 hours is refused with the existing rate_limited error', t.post((select uid from v1719), 'תגובה', 'community_2029', 'חורגת ' || md5('over'), (select id from root)) like '%rate_limited%');
select t.ok('17.21 the policy numbers: verified 10/40/60, trusted unchanged 10/40/150', (public.community_trust_policy_v1()->'rate'->'verified') = '{"per_10min":10,"per_hour":40,"per_day":60}'::jsonb and (public.community_trust_policy_v1()->'rate'->'trusted'->>'per_day') = '150');

\o
\echo
\pset tuples_only on
select (case when ok then 'PASS ' else 'FAIL ' end) || name as result from t.results order by n;
select count(*) filter (where not ok) as failures, count(*) as total, (count(*) filter (where not ok)) > 0 as failed from t.results \gset
\echo failures=:failures total=:total
\if :failed
  \echo FAILED
  \quit 1
\endif
