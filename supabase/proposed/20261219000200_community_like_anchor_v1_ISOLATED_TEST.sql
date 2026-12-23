-- ISOLATED TEST FIXTURE (scratch Postgres 16, synthetic data only, never production) for 20261219000200_community_like_anchor_v1_PROPOSAL.sql.
-- Stubs: auth.uid()/auth.jwt() read GUCs; community_mail_arrivals_v1 returns the ids in admitted_mail; channel_updates carries the live table's column
-- names (held_at is a column of channel_update_group_proof, 23.12.2026) and community_group_source_arrivals_v1 returns the ids in admitted_group; the three counters carry the exact
-- predicates the proposal patches. Load into an empty DB, then apply the proposal, then run the assertions in the review notes.
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('is_anonymous', coalesce(nullif(current_setting('test.anon', true),''),'false')) $$;
create table users(id uuid primary key);
create table research_contributions(id uuid primary key default gen_random_uuid(), origin text not null default 'beit_midrash', intent text not null default 'תגובה',
  research_state text not null default 'idea', status text not null default 'pending', target_type text, target_id text, parent_id uuid, body text,
  reactions jsonb not null default '{}', media jsonb not null default '[]', created_at timestamptz not null default now(), last_activity_at timestamptz default now(),
  deleted_at timestamptz, thread_hidden_at timestamptz, author_user_id uuid);
create table community_named_likes(contribution_id uuid references research_contributions(id) on delete cascade, user_id uuid references users(id) on delete cascade, primary key (contribution_id, user_id));
create table inbound_emails(id bigint primary key, received_at timestamptz);
create table admitted_mail(id bigint primary key);
create table channel_updates(id uuid primary key, status text, page_only boolean, group_source_intake_public boolean, channel text, created_at timestamptz not null default now(), expires_at timestamptz);
create table admitted_group(id uuid primary key);
create function community_mail_arrivals_v1(p_limit int default 20, p_before timestamptz default null) returns table(id bigint) language sql stable as $$
  select e.id from inbound_emails e join admitted_mail a on a.id = e.id where p_before is null or e.received_at < p_before order by e.received_at desc limit p_limit $$;
create function community_group_source_arrivals_v1(p_limit int default 12, p_before timestamptz default null) returns table(id uuid) language sql stable as $$
  select c.id from channel_updates c join admitted_group a on a.id = c.id where p_before is null or c.created_at < p_before order by c.created_at desc limit p_limit $$;
create function admin_realtime_now() returns jsonb language sql stable as $$ select jsonb_build_object(
    'community_messages_total', (select count(*) from public.research_contributions c where c.origin in ('openweb','community_2029') and c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null),
    'community_messages_last_hour', (select count(*) from public.research_contributions c where c.origin in ('openweb','community_2029') and c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null and c.created_at >= now() - interval '1 hour')) $$;
create function fn_ti_activity_pulse2029(h int) returns jsonb language sql stable as $$ select jsonb_build_object(
       'community_messages',(select count(*) from public.research_contributions where origin='community_2029' and status='approved' and created_at>=now()-make_interval(hours=>h)),
       'contributions',(select count(*) from public.research_contributions where coalesce(origin,'')<>'community_2029' and status='approved' and created_at>=now()-make_interval(hours=>h))) $$;
create function fn_ti_domain_actions2029(t0 timestamptz, t1 timestamptz) returns jsonb language sql stable as $$ select jsonb_build_object(
    'community_messages',(select count(*) from public.research_contributions where origin='community_2029' and created_at >= t0 and created_at < t1),
    'messages_with_reactions',(select count(*) from public.research_contributions where origin='community_2029' and created_at >= t0 and created_at < t1 and reactions is not null and reactions::text not in ('{}','null','[]'))) $$;
insert into users select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1,5) n;
insert into inbound_emails values (12, now() - interval '1 day'), (13, now() - interval '2 days');
insert into admitted_mail values (12);   -- 12 admitted, 13 is not
-- 1111 admitted (live), 2222 not admitted by the public reader (held), 4444 admitted (status private, as most group rows are), 5555 reality-code live, 6666 reality-code expired
insert into channel_updates(id,status,page_only,group_source_intake_public,channel,expires_at) values ('11111111-1111-4111-8111-111111111111','live',false,true,'torat-haremez',null), ('22222222-2222-4222-8222-222222222222','live',false,true,'torat-haremez',null),
  ('44444444-4444-4444-8444-444444444444','private',false,true,'torat-haremez',null), ('55555555-5555-4555-8555-555555555555','live',false,false,'reality-code',null), ('66666666-6666-4666-8666-666666666666','live',false,false,'reality-code',now() - interval '1 day');
insert into admitted_group values ('11111111-1111-4111-8111-111111111111'), ('44444444-4444-4444-8444-444444444444');

-- ===== SCENARIOS (run after the fixture; psql, superuser; the proposal is applied by the first \i) =====
-- Parallel check (8 concurrent psql sessions, each: set test.uid=<user 2>; select community_like_anchor_v1('channel_update','3333…')) -> 8x same id, exactly 1 live anchor.
insert into channel_updates(id,status,page_only,group_source_intake_public,channel) values ('33333333-3333-4333-8333-333333333333','live',false,true,'torat-haremez');
insert into admitted_group values ('33333333-3333-4333-8333-333333333333');

\pset tuples_only on
set test.uid='00000000-0000-0000-0000-000000000001';
\echo '--- apply proposal'
\i /home/user/sod1820/supabase/proposed/20261219000200_community_like_anchor_v1_PROPOSAL.sql
\echo '--- T1 anchor created for admitted mail 12'
select community_like_anchor_v1('inbound_email','12');
\echo '--- T2 second call returns same id, anchor true'
select community_like_anchor_v1('inbound_email','12');
\echo '--- T3 not admitted mail 13 -> not found'
select community_like_anchor_v1('inbound_email','13');
\echo '--- T4 group message the public reader returns: ok (live, and private-status); one it does not return -> not found; reality-code live ok, expired -> not found'
select community_like_anchor_v1('channel_update','11111111-1111-4111-8111-111111111111');
select community_like_anchor_v1('channel_update','44444444-4444-4444-8444-444444444444');
select community_like_anchor_v1('channel_update','22222222-2222-4222-8222-222222222222');
select community_like_anchor_v1('channel_update','55555555-5555-4555-8555-555555555555');
select community_like_anchor_v1('channel_update','66666666-6666-4666-8666-666666666666');
\echo '--- T5 anonymous / unknown user refused'
set test.anon='true';
select community_like_anchor_v1('inbound_email','12');
set test.anon='false';
set test.uid='99999999-9999-9999-9999-999999999999';
select community_like_anchor_v1('inbound_email','12');
set test.uid='00000000-0000-0000-0000-000000000001';
\echo '--- T6 one anchor row, deleted_at null'
select target_type, target_id, count(*) from research_contributions where research_state='like_anchor' and deleted_at is null group by 1,2 order by 1,2;
\echo '--- T7 direct duplicate insert refused by the index'
insert into research_contributions(origin,research_state,status,target_type,target_id,body) values ('community_2029','like_anchor','approved','inbound_email','12','');
\echo '--- T8 counters exclude anchors (expect 0 / 0 / 0 / 0)'
select admin_realtime_now();
select fn_ti_activity_pulse2029(24);
select fn_ti_domain_actions2029(now()-interval '1 day', now()+interval '1 day');
\echo '--- P1 parallel result: live anchors for target 3333 (expect 1)'
select count(*) from research_contributions where target_id='33333333-3333-4333-8333-333333333333' and research_state='like_anchor' and deleted_at is null;
\echo '--- M1 likes on anchor of mail 12: users 1,2 like (named-like rows + counter), user 3 too'
insert into community_named_likes select id, ('00000000-0000-0000-0000-00000000000'||n)::uuid from research_contributions, generate_series(1,3) n where research_state='like_anchor' and target_id='12';
update research_contributions set reactions = jsonb_build_object('community_likes',3,'👍',jsonb_build_array('a'),'community_dislikes',1) where research_state='like_anchor' and target_id='12';
\echo '--- M2 merge before any real root: false, anchor stays'
set test.uid='00000000-0000-0000-0000-000000000001';
select community_anchor_merge_v1('inbound_email','12');
\echo '--- M3 first real comment appears (a real root), user 2 already liked it'
insert into research_contributions(id,origin,status,research_state,target_type,target_id,body,reactions) values ('aaaaaaaa-0000-4000-8000-000000000001','community_2029','approved','idea','inbound_email','12','תגובה ראשונה','{"community_likes":1,"👍":["b"]}');
insert into community_named_likes values ('aaaaaaaa-0000-4000-8000-000000000001','00000000-0000-0000-0000-000000000002');
\echo '--- M4 anchor call now returns the REAL root with anchor=false'
select community_like_anchor_v1('inbound_email','12');
\echo '--- M5 merge true; likes moved (expect users 1,2,3 on root = 3 rows), anchor retired'
select community_anchor_merge_v1('inbound_email','12');
select count(*) from community_named_likes where contribution_id='aaaaaaaa-0000-4000-8000-000000000001';
select count(*) from community_named_likes l join research_contributions r on r.id=l.contribution_id where r.research_state='like_anchor';
select reactions from research_contributions where id='aaaaaaaa-0000-4000-8000-000000000001';
select deleted_at is not null as retired, reactions from research_contributions where research_state='like_anchor' and target_id='12';
\echo '--- M6 idempotent second merge: false, no change'
select community_anchor_merge_v1('inbound_email','12');
select reactions from research_contributions where id='aaaaaaaa-0000-4000-8000-000000000001';
\echo '--- M7 live anchors for 12 now 0; a new live anchor is not created because a real root exists'
select count(*) from research_contributions where research_state='like_anchor' and target_id='12' and deleted_at is null;
\echo '--- C1 counter patch aborts on a mismatch (expect exception, nothing changed)'
create or replace function admin_realtime_now() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
\i /home/user/sod1820/supabase/proposed/20261219000200_community_like_anchor_v1_PROPOSAL.sql
