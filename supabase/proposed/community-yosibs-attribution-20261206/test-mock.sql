\set ON_ERROR_STOP on
drop schema if exists auth cascade; create schema auth;
drop table if exists public.research_contributions, public.contributor_claim_events, public.contributors cascade;
create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz);
create table public.contributors(id uuid primary key, email text, user_id uuid, source text, merged_into uuid, trusted bool, vip bool, locked bool, active bool, updated_at timestamptz);
create table public.contributor_claim_events(id bigserial primary key, contributor_id uuid, user_id uuid, method text, created_at timestamptz default now());
create table public.research_contributions(id uuid primary key, author_user_id uuid, author_contributor_id uuid, origin text, status text);
insert into auth.users values ('29576804-3723-4dee-96e6-df90d68df49f','Y@x.test ',now());
insert into public.contributors values ('62474110-6435-4c3d-90bd-c5db3461777f','y@x.test',null,'openweb_import',null,false,false,false,true,now());
insert into public.research_contributions
 select g, null, '62474110-6435-4c3d-90bd-c5db3461777f','openweb',case when n<=2 then 'approved' else 'hidden' end from (select gen_random_uuid() g, n from generate_series(1,157) n) a;
insert into public.research_contributions values
 ('36b18af7-74fd-4b2d-9a51-79b0f3aba928','29576804-3723-4dee-96e6-df90d68df49f',null,'community_2029','approved'),
 ('fc3c3448-5eae-4c34-ae47-c667884a35af','29576804-3723-4dee-96e6-df90d68df49f',null,'community_2029','approved'),
 ('5645243a-d2aa-41d7-a515-14538ce622f5','29576804-3723-4dee-96e6-df90d68df49f',null,'community_2029','approved'),
 ('af2c3c41-4344-4c49-b95a-5b6ba900655c','29576804-3723-4dee-96e6-df90d68df49f',null,'community_2029','approved'),
 ('5c9bcd14-7ecd-4e7e-abb7-a45744298af5','29576804-3723-4dee-96e6-df90d68df49f',null,'community_2029','approved');
\echo == apply
\i APPLY.sql
select (select user_id is not null from contributors) linked, (select count(*) from research_contributions where author_contributor_id='62474110-6435-4c3d-90bd-c5db3461777f') owned, (select count(*) from research_contributions where status='hidden') hidden, (select count(*) from contributor_claim_events) ev;
\echo == apply again (idempotent)
\i APPLY.sql
select count(*) ev from contributor_claim_events;
\echo == rollback
\i ROLLBACK.sql
select (select user_id is null from contributors) unlinked, (select count(*) from research_contributions where author_contributor_id='62474110-6435-4c3d-90bd-c5db3461777f') owned, (select count(*) from research_contributions where status='hidden') hidden;
\echo == guard: email mismatch must fail
update contributors set email='other@x.test';
\set ON_ERROR_STOP off
\i APPLY.sql
