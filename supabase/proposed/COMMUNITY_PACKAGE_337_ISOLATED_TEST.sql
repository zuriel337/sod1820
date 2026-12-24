-- ISOLATED TEST (throwaway local Postgres, synthetic data only, never production) for the whole community SQL package, in its apply order.
-- Run: bash scripts/run-community-package-337-sql-test.sh   (starts its own empty cluster, loads this file, stops the cluster)
-- psql variables: live_world and live_mail = the two readers that are live today, repo = the repository root.
-- Every check raises on failure (ON_ERROR_STOP), so a finished run means that every check passed.
\set ON_ERROR_STOP on
\set QUIET on
set client_min_messages = warning;
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth; create schema storage;
grant usage on schema public to anon, authenticated, service_role;
-- as on the live project: every new function is open to these roles unless its own migration closes it
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('is_anonymous', coalesce(nullif(current_setting('test.anon', true),''),'false')) $$;
create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text);
create table users(id uuid primary key, email text);
create table contributors(id uuid primary key, slug text unique, display_name text, email text, user_id uuid, active boolean default true, locked boolean default false,
  building boolean default false, merged_into text, dossier_settings jsonb not null default '{}');
create table inbound_emails(id bigint primary key, from_email text, subject text, body_text text, message_id text unique, in_reply_to text, received_at timestamptz, meta jsonb default '{}');
create table channel_ingest_sources(id uuid primary key, channel text, chat_id text, enabled boolean, intake_mode text);
create table channel_updates(id uuid primary key, channel text, text text, source text default 'auto', ext_msg_id text, contributor_id uuid, status text default 'private',
  page_only boolean default false, group_source_intake_public boolean default true, image_url text, thumb_url text, created_at timestamptz not null, expires_at timestamptz);
create table channel_update_group_proof(update_id uuid primary key, source_id uuid, channel text, ext_msg_id text, group_chat_id text, sender_jid text, identity_contributor_id uuid,
  identity_basis text, text_only boolean default true, held_at timestamptz, media_kind text);
create table group_source_public_media(update_id uuid primary key, media_kind text, object_path text);
create function group_source_media_publishable_v1(p_update_id uuid) returns boolean language sql stable as $$ select true $$;
create table els_records(id uuid primary key, visibility text, status text, self_published boolean default false, owner_user_id uuid, library_published_at timestamptz, created_at timestamptz default now());
create table research_contributions(id uuid primary key default gen_random_uuid(), origin text not null default 'beit_midrash', intent text not null default 'תגובה',
  research_state text not null default 'idea', status text not null default 'pending', target_type text, target_id text, parent_id uuid, body text, reactions jsonb not null default '{}',
  media jsonb not null default '[]', created_at timestamptz not null default now(), last_activity_at timestamptz default now(), deleted_at timestamptz, thread_hidden_at timestamptz,
  author_user_id uuid, author_contributor_id uuid);
create table community_named_likes(contribution_id uuid references research_contributions(id) on delete cascade, user_id uuid references users(id) on delete cascade, primary key (contribution_id, user_id));
create function admin_realtime_now() returns jsonb language sql stable as $$ select jsonb_build_object(
  'community_messages_total', (select count(*) from public.research_contributions c where c.origin in ('openweb','community_2029') and c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null),
  'community_messages_last_hour', (select count(*) from public.research_contributions c where c.origin in ('openweb','community_2029') and c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null and c.created_at >= now() - interval '1 hour')) $$;
create function fn_ti_activity_pulse2029(h int) returns jsonb language sql stable as $$ select jsonb_build_object(
  'community_messages',(select count(*) from public.research_contributions where origin='community_2029' and status='approved' and created_at>=now()-make_interval(hours=>h))) $$;
create function fn_ti_domain_actions2029(t0 timestamptz, t1 timestamptz) returns jsonb language sql stable as $$ select jsonb_build_object(
  'community_messages',(select count(*) from public.research_contributions where origin='community_2029' and created_at >= t0 and created_at < t1),
  'messages_with_reactions',(select count(*) from public.research_contributions where origin='community_2029' and created_at >= t0 and created_at < t1 and reactions::text not in ('{}','null','[]'))) $$;

create schema chk;
create function chk.is(p_name text, p_got text, p_want text) returns text language plpgsql as $$
begin if p_got is distinct from p_want then raise exception 'FAIL %: got %, want %', p_name, p_got, p_want; end if; return 'ok · ' || p_name; end $$;
create function chk.u(n int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-' || lpad(n::text,12,'0'))::uuid $$;
create function chk.fails(p_name text, p_sql text, p_like text) returns text language plpgsql as $$
begin
  begin execute p_sql; exception when others then
    if sqlerrm not like p_like then raise exception 'FAIL %: wrong error %', p_name, sqlerrm; end if; return 'ok · ' || p_name; end;
  raise exception 'FAIL %: it was allowed', p_name;
end $$;

-- ===== people: 1 the approved World writer · 2 an ordinary public writer · 3 private · 4 locked · 5 merged · 6 inactive · 7 mail writer · 8 hidden from lists =====
insert into users select chk.u(n), 'u'||n||'@example.test' from generate_series(1,8) n;
insert into contributors(id,slug,display_name,email,user_id,active,locked,merged_into,dossier_settings) values
 (chk.u(1),'yaniv-levi','כותב עולם',null,chk.u(1),true,false,null,'{"general_feed_enabled":"true"}'),
 (chk.u(2),'open-writer','כותב פתוח','open@example.test',chk.u(2),true,false,null,'{}'),
 (chk.u(3),'secret-writer','כותב פרטי','secret@example.test',chk.u(3),true,false,null,'{"visibility":"private","mail_public_enabled":"true"}'),
 (chk.u(4),'locked-writer','כותב נעול',null,chk.u(4),true,true,null,'{}'),
 (chk.u(5),'merged-writer','כותב מאוחד',null,chk.u(5),true,false,'open-writer','{}'),
 (chk.u(6),'inactive-writer','כותב כבוי',null,chk.u(6),false,false,null,'{}'),
 (chk.u(7),'mail-writer','כותב מכתבים','mail@example.test',chk.u(7),true,false,null,'{"mail_public_enabled":"true"}'),
 (chk.u(8),'hidden-writer','כותב מוסתר',null,chk.u(8),true,false,null,'{"visibility":"hidden"}');

-- ===== group messages: one admitted row of each kind, and one row for every reason to stay out =====
insert into channel_ingest_sources values
 (chk.u(101),'torat-haremez','1@g.us',true,'research_first'), (chk.u(102),'gilui-yomi','2@g.us',false,'research_first'), (chk.u(103),'gilui-yomi','3@g.us',true,'off'),
 (chk.u(104),'blaze-888','4@g.us',true,'research_first'), (chk.u(105),'torat-haremez','person@s.whatsapp.net',true,'research_first'), (chk.u(106),'gilui-yomi','6@g.us',true,'research_first');
create table chk.g(n int, src int, basis text, writer int, cu_writer int, txt text, shown boolean, why text);
insert into chk.g values
 (201,101,'verified_phone_unique',1,1,'הודעה של כותב עולם',true,'approved World writer'),
 (202,101,'verified_phone_unique',2,2,'הודעה של כותב פתוח',true,'public writer'),
 (203,101,'unverified',null,null,'הודעה בלי זהות',true,'unverified writer, no name'),
 (204,101,'unverified',null,null,'חייגו 050-123-4567 או +972 52 765 4321, כתבו a.b@example.test וגם https://x.example/p?id=9 ו www.site.example/q',true,'contact details scrubbed'),
 (205,101,'verified_phone_unique',2,2,'📷 עדכון',false,'bare media placeholder'),
 (206,101,'unverified',null,null,'BEGIN:VCARD FN:משה',false,'contact card'),
 (207,101,'unverified',null,null,'הצטרפו chat.whatsapp.com/AbC',false,'group invitation'),
 (208,101,'unverified',null,null,'שלחו אל wa.me/972501234567',false,'direct chat link'),
 (209,101,'unverified',null,null,'הודעה מעוכבת',false,'held by the owner'),
 (210,101,'unverified',null,null,'לא אושרה לציבור',false,'intake is not public'),
 (211,101,'unverified',null,null,'פג תוקף',false,'expired'),
 (212,101,'unverified',null,null,'רק לדף',false,'page only'),
 (213,102,'unverified',null,null,'מקור כבוי',false,'source disabled'),
 (214,103,'unverified',null,null,'קליטה כבויה',false,'intake off'),
 (215,104,'unverified',null,null,'קבוצה סגורה',false,'channel outside the public list'),
 (216,105,'unverified',null,null,'שיחה פרטית',false,'a private chat, not a group'),
 (217,101,'verified_phone_unique',3,3,'כותב פרטי',false,'private profile'),
 (218,101,'verified_phone_unique',4,4,'כותב נעול',false,'locked profile'),
 (219,101,'verified_phone_unique',5,5,'כותב מאוחד',false,'merged profile'),
 (220,101,'verified_phone_unique',6,6,'כותב כבוי',false,'inactive profile'),
 (221,101,'unverified',null,3,'לא מאומת אך משויך לפרטי',false,'unverified, tied to a private profile'),
 (222,101,'unverified',3,null,'הוכחה מצביעה על פרטי',false,'unverified, the proof points at a private profile'),
 (223,101,'rejected',null,null,'הוכחה נדחתה',false,'unknown proof basis'),
 (224,101,'unverified',null,null,'מזהה לא תואם',false,'message id differs from the proof'),
 (225,101,'unverified',null,null,'לא מהקליטה',false,'not an intake row'),
 (226,101,'unverified',null,null,'נדחתה',false,'status outside live/private'),
 (227,101,'unverified',null,null,'   ',false,'empty'),
 (228,106,'verified_phone_unique',2,1,'זהות לא תואמת',true,'proof and row name two public writers: shown without a name');
insert into channel_updates(id,channel,text,ext_msg_id,contributor_id,created_at)
 select chk.u(g.n), s.channel, g.txt, 'm'||g.n, chk.u(g.cu_writer), timestamptz '2026-12-20 10:00+00' + g.n * interval '1 minute' from chk.g g join channel_ingest_sources s on s.id = chk.u(g.src);
insert into channel_update_group_proof(update_id,source_id,channel,ext_msg_id,group_chat_id,sender_jid,identity_contributor_id,identity_basis)
 select chk.u(g.n), s.id, s.channel, 'm'||g.n, s.chat_id, '972501112222@s.whatsapp.net', chk.u(g.writer), g.basis from chk.g g join channel_ingest_sources s on s.id = chk.u(g.src);
update channel_update_group_proof set held_at = now() where update_id = chk.u(209);
update channel_updates set group_source_intake_public = false where id = chk.u(210);
update channel_updates set expires_at = now() - interval '1 minute' where id = chk.u(211);
update channel_updates set page_only = true where id = chk.u(212);
update channel_update_group_proof set ext_msg_id = 'other' where update_id = chk.u(224);
update channel_updates set source = 'manual' where id = chk.u(225);
update channel_updates set status = 'rejected' where id = chk.u(226);

-- ===== letters =====
insert into inbound_emails values
 (1,'mail@example.test','נושא','גוף 050-123-4567 a@b.example https://x.example','m1',null,'2026-12-10 10:00+00','{"verified_webhook":"true"}'),
 (2,'u7@example.test','מהחשבון','מכתב מכתובת החשבון','m2','m1','2026-12-11 10:00+00','{"verified_webhook":"true"}'),
 (3,'mail@example.test','לא מוכח','אין הוכחת שולח','m3',null,'2026-12-12 10:00+00','{}'),
 (4,'mail@example.test','מוחרג','מוחרג לפרטיות','m4',null,'2026-12-12 11:00+00','{"verified_webhook":"true","privacy_exclude":"true"}'),
 (5,'secret@example.test','פרטי','כותב פרטי','m5',null,'2026-12-12 12:00+00','{"verified_webhook":"true"}'),
 (6,'open@example.test','לא מסומן','כותב שלא אושר למכתבים','m6',null,'2026-12-12 13:00+00','{"verified_webhook":"true"}'),
 (7,'stranger@example.test','זר','זר','m7',null,'2026-12-12 14:00+00','{"verified_webhook":"true"}'),
 (8,'mail@example.test','Fwd: מועבר מפרטי',E'From: X <secret@example.test>\nגוף','m8',null,'2026-12-12 15:00+00','{"verified_webhook":"true"}'),
 (9,'mail@example.test','Fwd: בלי מקור','אין כתובת מקור','m9',null,'2026-12-12 16:00+00','{"verified_webhook":"true"}'),
 (10,'mail@example.test','כרטיס','vcard BEGIN','m10',null,'2026-12-12 17:00+00','{"verified_webhook":"true"}');

-- ===== messages and ciphers =====
insert into els_records values (chk.u(301),'public','published',false,chk.u(2),'2026-12-21 09:00+00','2026-12-01'), (chk.u(302),'private','draft',false,chk.u(8),null,'2026-12-22'),
 (chk.u(303),'public','draft',false,chk.u(7),null,'2026-12-22');
insert into research_contributions(id,origin,status,body,target_type,target_id,author_contributor_id,author_user_id,created_at,deleted_at,thread_hidden_at,parent_id) values
 (chk.u(401),'community_2029','approved','הודעה',null,null,chk.u(2),null,'2026-12-01',null,null,null),
 (chk.u(402),'community_2029','approved','תשובה',null,null,null,chk.u(1),'2026-12-22 09:00+00',null,null,chk.u(401)),
 (chk.u(403),'community_2029','pending','ממתינה',null,null,chk.u(7),null,'2026-12-22',null,null,null),
 (chk.u(404),'community_2029','approved','נמחקה',null,null,chk.u(7),null,'2026-12-22',now(),null,null),
 (chk.u(405),'community_2029','approved','שרשור מוסתר',null,null,chk.u(7),null,'2026-12-22',null,now(),null),
 (chk.u(406),'els','approved','על צופן ציבורי','els',chk.u(301)::text,chk.u(2),null,'2026-12-02',null,null,null),
 (chk.u(407),'els','approved','על צופן פרטי','els',chk.u(302)::text,chk.u(7),null,'2026-12-22',null,null,null),
 (chk.u(408),'beit_midrash','approved','לא מהקהילה',null,null,chk.u(7),null,'2026-12-22',null,null,null),
 (chk.u(409),'community_2029','approved','כותב פרטי',null,null,chk.u(3),null,'2026-12-22',null,null,null),
 (chk.u(410),'openweb','approved','לפני הצילום',null,null,chk.u(2),null,'2026-10-01',null,null,null);

-- ===== the live state: the World reader and the mail reader that run today =====
\i :live_world
\i :live_mail
create table chk.mail_before as select * from community_mail_arrivals_v1(40, null);
create table chk.world_before as select * from world_group_source_arrivals_v2(40, null);
create table chk.counters_before as select admin_realtime_now() a, fn_ti_activity_pulse2029(99999) b, fn_ti_domain_actions2029('2026-01-01','2027-01-01') c;

-- ===== apply, in order =====
\i :repo/supabase/proposed/20261219000000_community_group_source_arrivals_v1_PROPOSAL.sql
\i :repo/supabase/proposed/20261219000200_community_like_anchor_v1_PROPOSAL.sql
\i :repo/supabase/proposed/20261222000000_community_mail_reader_speed_PROPOSAL.sql
\i :repo/supabase/proposed/20261223000000_community_writer_activity_v1_PROPOSAL.sql
-- a second application changes nothing (functions only; the anchor counters refuse a second patch, by design)
\i :repo/supabase/proposed/20261219000000_community_group_source_arrivals_v1_PROPOSAL.sql
\i :repo/supabase/proposed/20261222000000_community_mail_reader_speed_PROPOSAL.sql
\i :repo/supabase/proposed/20261223000000_community_writer_activity_v1_PROPOSAL.sql

\set QUIET off
\pset tuples_only on
\pset format unaligned
grant usage on schema chk to anon, authenticated; grant select on all tables in schema chk to anon, authenticated;
\echo '=== group reader, as a guest'
set role anon;
create temporary table r as select * from community_group_source_arrivals_v1(40, null);
reset role;
select chk.is('group · '||g.why, (exists (select 1 from r where r.id = chk.u(g.n)))::text, g.shown::text) from chk.g g order by g.n;
select chk.is('group · nothing else returned', count(*)::text, (select count(*)::text from chk.g where shown)) from r;
select chk.is('group · an unverified writer has no name or address', count(*)::text, '0') from r where proof_basis = 'unverified' and (contributor_slug is not null or contributor_name is not null);
select chk.is('group · a mismatched identity has no name', coalesce(max(contributor_name),'-'), '-') from r where id = chk.u(228);
select chk.is('group · phones, mail and links are scrubbed', body, 'חייגו [מספר] או [מספר], כתבו [דוא״ל] וגם [קישור] ו [קישור]') from r where id = chk.u(204);
select chk.is('group · no phone id leaves the reader', count(*)::text, '0') from r where r::text ~ '97250|s\.whatsapp|@g\.us';
select chk.is('group · only the World rows are marked for World', string_agg(distinct contributor_slug, ','), 'yaniv-levi') from r where world_feed;
select chk.is('group · the World reader is unchanged', md5(coalesce(string_agg(w::text,'|' order by id),'')), (select md5(coalesce(string_agg(b::text,'|' order by id),'')) from chk.world_before b)) from world_group_source_arrivals_v2(40,null) w;
select chk.is('group · newest first', (array_agg(id order by created_at desc, id))::text, (select array_agg(id)::text from community_group_source_arrivals_v1(40,null))) from r;
select chk.is('group · a page is limited', (select count(*) from community_group_source_arrivals_v1(2,null))::text, '2');
select chk.is('group · a limit of zero gives one row', (select count(*) from community_group_source_arrivals_v1(0,null))::text, '1');
select chk.is('group · the next page does not repeat', (select count(*) from community_group_source_arrivals_v1(40,(select min(created_at) from community_group_source_arrivals_v1(2,null))) n where n.id in (select id from community_group_source_arrivals_v1(2,null)))::text, '0');
insert into channel_updates(id,channel,text,ext_msg_id,created_at) select chk.u(1000+n),'torat-haremez','הודעה '||n,'x'||n, timestamptz '2026-11-20'+n*interval '1 minute' from generate_series(1,60) n;
insert into channel_update_group_proof(update_id,source_id,channel,ext_msg_id,group_chat_id,identity_basis) select chk.u(1000+n),chk.u(101),'torat-haremez','x'||n,'1@g.us','unverified' from generate_series(1,60) n;
select chk.is('group · at most 40 rows a page', (select count(*) from community_group_source_arrivals_v1(500,null))::text, '40');
delete from channel_update_group_proof where ext_msg_id like 'x%'; delete from channel_updates where ext_msg_id like 'x%';

\echo '=== letters: the fast reader against the live one'
select chk.is('mail · same rows, field by field', md5(coalesce(string_agg(m::text,'|' order by id),'')), (select md5(coalesce(string_agg(b::text,'|' order by id),'')) from chk.mail_before b)) from community_mail_arrivals_v1(40,null) m;
select chk.is('mail · only the proven letters of the approved writer', (select string_agg(id::text,',' order by id) from community_mail_arrivals_v1(40,null)), '1,2');
select chk.is('mail · scrubbed', (select body from community_mail_arrivals_v1(40,null) where id=1), 'גוף [מספר] [דוא״ל] [קישור]');
set role anon;
select chk.fails('mail · a guest cannot read the unscrubbed list','select * from public.community_mail_admitted_v1()','permission denied%');
set role authenticated;
select chk.fails('mail · an account cannot read the unscrubbed list','select * from public.community_mail_admitted_v1()','permission denied%');
reset role;

\echo '=== writers by last activity, and the counter, as a guest'
set role anon;
create temporary table w as select * from community_writer_activity_v1(200);
create temporary table n as select community_new_message_count_v1() c;
reset role;
select chk.is('writers · who and in what', (select string_agg(contributor_slug||':'||last_kind, ',' order by last_at desc) from w), 'yaniv-levi:reply,open-writer:cipher,mail-writer:mail');
select chk.is('writers · no private, locked, merged, inactive or hidden profile', (select count(*) from w where contributor_slug in ('secret-writer','locked-writer','merged-writer','inactive-writer','hidden-writer'))::text, '0');
select chk.is('writers · no contact detail', (select count(*) from w where w::text ~ '@')::text, '0');
-- messages 401 402 406 409 (the writer''s private profile hides the profile, not an approved message), all shown group rows, two letters
select chk.is('counter · equals what the page can show', (select c from n)::text, (4 + (select count(*) from chk.g where shown) + 2)::text);
select chk.is('counter · the group part equals the group reader', ((select c from n) - 6)::text, (select count(*)::text from r));

\echo '=== like before the first comment'
set test.uid = '00000000-0000-4000-8000-000000000002';
set role authenticated;
select chk.is('like · one anchor for a group message', (community_like_anchor_v1('channel_update',chk.u(203)::text)->>'anchor'), 'true');
select chk.is('like · the same anchor again', (community_like_anchor_v1('channel_update',chk.u(203)::text)->>'id'), (community_like_anchor_v1('channel_update',chk.u(203)::text)->>'id'));
select chk.is('like · a letter', (community_like_anchor_v1('inbound_email','1')->>'anchor'), 'true');
select chk.fails('like · '||g.why||' is refused', format('select public.community_like_anchor_v1(%L,%L)','channel_update',chk.u(g.n)), 'not found') from chk.g g where not g.shown and g.n <> 0 order by g.n;
select chk.fails('like · letter '||x||' is refused', format('select public.community_like_anchor_v1(%L,%L)','inbound_email',x), 'not found') from unnest(array[3,4,5,6,7,8,9,10,99]) x;
select chk.fails('like · an unknown kind is refused','select public.community_like_anchor_v1(''post'',''1'')','not found');
select chk.fails('like · a malformed id is refused','select public.community_like_anchor_v1(''inbound_email'',''1 or 1=1'')','not found');
set test.anon = 'true';
select chk.fails('like · an anonymous session is refused','select public.community_like_anchor_v1(''inbound_email'',''1'')','community_account_required');
set test.anon = 'false';
reset role; set role anon;
select chk.fails('like · a guest has no access','select public.community_like_anchor_v1(''inbound_email'',''1'')','permission denied%');
select chk.fails('like · a guest cannot merge','select public.community_anchor_merge_v1(''inbound_email'',''1'')','permission denied%');
reset role;
select chk.is('like · anchors are not counted as messages', (select community_new_message_count_v1())::text, (select c::text from n));
select chk.is('like · the three owner counters are unchanged', (select (admin_realtime_now(), fn_ti_activity_pulse2029(99999), fn_ti_domain_actions2029('2026-01-01','2027-01-01'))::text), (select (a,b,c)::text from chk.counters_before));
select chk.is('like · an anchor makes nobody active', (select count(*) from community_writer_activity_v1(200))::text, (select count(*)::text from w));
insert into community_named_likes select id, chk.u(k) from research_contributions, unnest(array[1,2]) k where research_state='like_anchor' and target_type='inbound_email';
update research_contributions set reactions='{"community_likes":2}' where research_state='like_anchor' and target_type='inbound_email';
insert into research_contributions(id,origin,status,body,target_type,target_id,reactions) values (chk.u(501),'community_2029','approved','תגובה ראשונה','inbound_email','1','{"community_likes":1}');
insert into community_named_likes values (chk.u(501), chk.u(2));
set role authenticated;
select chk.is('merge · done once', community_anchor_merge_v1('inbound_email','1')::text, 'true');
select chk.is('merge · nothing the second time', community_anchor_merge_v1('inbound_email','1')::text, 'false');
reset role;
select chk.is('merge · no like lost and none doubled', (select reactions->>'community_likes' from research_contributions where id=chk.u(501))||'/'||(select count(*) from community_named_likes where contribution_id=chk.u(501)), '2/2');

\echo '=== takedown: a hold removes the message everywhere at once'
update channel_update_group_proof set held_at = now() where update_id = chk.u(202);
select chk.is('hold · reader', (select count(*) from community_group_source_arrivals_v1(40,null) where id=chk.u(202))::text, '0');
select chk.is('hold · counter', (select community_new_message_count_v1())::text, (select (c - 1 + 1)::text from n));  -- one less group message, one more real comment (501)
update channel_update_group_proof set held_at = null where update_id = chk.u(202);
update contributors set dossier_settings = '{"visibility":"private"}' where id = chk.u(2);
select chk.is('profile made private · its group messages leave the reader', (select count(*) from community_group_source_arrivals_v1(40,null) where id in (chk.u(202),chk.u(228)))::text, '0');
select chk.is('profile made private · leaves the writers list', (select count(*) from community_writer_activity_v1(200) where contributor_slug='open-writer')::text, '0');
update contributors set dossier_settings = '{}' where id = chk.u(2);

\echo '=== rights and shape'
select chk.is('rights · '||p.proname, string_agg(distinct coalesce(r.rolname,'PUBLIC'), ',' order by coalesce(r.rolname,'PUBLIC')) filter (where a.grantee <> p.proowner), x.want)
  from (values ('community_group_source_arrivals_v1','anon,authenticated,service_role'),('community_mail_arrivals_v1','anon,authenticated,service_role'),('community_writer_activity_v1','anon,authenticated,service_role'),
               ('community_new_message_count_v1','anon,authenticated,service_role'),('community_like_anchor_v1','authenticated,service_role'),('community_anchor_merge_v1','authenticated,service_role'),('community_mail_admitted_v1','service_role')) x(name,want)
  join pg_proc p on p.proname = x.name cross join lateral aclexplode(p.proacl) a left join pg_roles r on r.oid = a.grantee group by p.proname, x.want;
select chk.is('shape · definer with a fixed path', count(*)::text, '7') from pg_proc where proname like 'community\_%\_v1' and prosecdef and array_to_string(proconfig,',') like '%search_path%';

\echo '=== roll back, in reverse order'
\set QUIET on
\i :repo/supabase/proposed/ROLLBACK_20261223000000_community_writer_activity_v1.sql
\i :repo/supabase/proposed/ROLLBACK_20261222000000_community_mail_reader_speed.sql
\i :repo/supabase/proposed/ROLLBACK_20261219000200_community_like_anchor_v1.sql
\i :repo/supabase/proposed/ROLLBACK_20261219000000_community_group_source_arrivals_v1.sql
\set QUIET off
select chk.is('rollback · only the mail reader remains', string_agg(proname, ',' order by proname), 'community_mail_arrivals_v1') from pg_proc where proname like 'community\_%\_v1';
select chk.is('rollback · the letters are the same', md5(coalesce(string_agg(m::text,'|' order by id),'')), (select md5(coalesce(string_agg(b::text,'|' order by id),'')) from chk.mail_before b)) from community_mail_arrivals_v1(40,null) m;
select chk.is('rollback · the three counters are the original text', count(*)::text, '0') from pg_proc where proname in ('admin_realtime_now','fn_ti_activity_pulse2029','fn_ti_domain_actions2029') and prosrc like '%like_anchor%';
select chk.is('rollback · the messages and likes are kept', (select count(*) from research_contributions where research_state<>'like_anchor')::text||'/'||(select count(*) from community_named_likes)::text, '11/2');
\echo 'ALL CHECKS PASSED'
