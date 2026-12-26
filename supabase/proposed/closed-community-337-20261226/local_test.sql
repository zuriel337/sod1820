-- Run against a throwaway local database only. Synthetic data.
\set ON_ERROR_STOP on
create schema auth; create schema extensions;
create role anon; create role authenticated;
grant usage on schema public, auth, extensions to anon, authenticated;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
grant execute on function auth.uid() to anon, authenticated;
create table public.users(id uuid primary key, role text);
create table public.channel_updates(id uuid primary key default gen_random_uuid(), channel text, text text, status text default 'intake',
  private_reason text, image_url text, ext_msg_id text, group_source_intake_public boolean default true, created_at timestamptz default now());
create table public.channel_update_group_proof(update_id uuid, quoted_parent_ext_msg_id text, held_at timestamptz);
create table public.researcher_publish_grants(channel text, revoked_at timestamptz);
alter table public.channel_updates enable row level security;
create policy cu_public_read on public.channel_updates for select using (status = 'live');
grant select on public.channel_updates to anon, authenticated;
insert into public.users values ('00000000-0000-0000-0000-00000000000a','admin'),('00000000-0000-0000-0000-00000000000b','user'),('00000000-0000-0000-0000-00000000000c','user');
insert into public.channel_updates(channel, text, ext_msg_id, created_at) values ('blaze-888','closed first','m1', now() - interval '2 minutes'),('blaze-888','closed reply','m2', now() - interval '1 minute'),('torat-haremez','open one','t1', now());
insert into public.channel_update_group_proof select id, case when ext_msg_id = 'm2' then 'm1' end, null from public.channel_updates;
insert into public.researcher_publish_grants values ('blaze-888', null),('torat-haremez', null);
\i 01_closed_community_PROPOSAL.sql
create function public.expect(label text, ok boolean) returns void language plpgsql as $$ begin
  if ok is not true then raise exception 'FAIL %', label; end if; raise notice 'PASS %', label; end $$;
create function public.denied(q text) returns boolean language plpgsql as $$ begin execute q; return false;
  exception when insufficient_privilege then return true; end $$;
grant execute on function public.expect(text, boolean), public.denied(text) to anon, authenticated;
set test.uid = '00000000-0000-0000-0000-00000000000a'; set role authenticated;
select public.closed_community_set_password_v1('blaze-888', 'synthetic-pass-1');
select expect('admin reads', (select count(*) from closed_community_messages_v1('blaze-888')) = 2);
reset role; set test.uid = ''; set role anon;
select expect('guest: no reader', denied($$select * from public.closed_community_messages_v1('blaze-888')$$));
select expect('guest: no join', denied($$select public.closed_community_join_v1('blaze-888','synthetic-pass-1')$$));
select expect('guest: table shows nothing closed', (select count(*) from channel_updates where channel = 'blaze-888') = 0);
select expect('guest: no member list', denied('select * from public.closed_community_members'));
reset role; set test.uid = '00000000-0000-0000-0000-00000000000b'; set role authenticated;
select expect('registered: no reader', denied($$select * from public.closed_community_messages_v1('blaze-888')$$));
select expect('registered: no search', denied($$select * from public.closed_community_messages_v1('blaze-888', 10, null, 'closed')$$));
select expect('registered: cannot set password', denied($$select public.closed_community_set_password_v1('blaze-888','another-pass-9')$$));
select expect('registered: wrong password', closed_community_join_v1('blaze-888','nope') is false);
select expect('member: joins', closed_community_join_v1('blaze-888','synthetic-pass-1'));
select expect('member: reads thread', (select count(*) from closed_community_messages_v1('blaze-888') where parent_id is not null) = 1);
select expect('member: search', (select count(*) from closed_community_messages_v1('blaze-888', 10, null, 'reply')) = 1);
reset role; set test.uid = '00000000-0000-0000-0000-00000000000c'; set role authenticated;
select closed_community_join_v1('blaze-888','x') from generate_series(1,5);
select expect('rate limit holds even with the right password', closed_community_join_v1('blaze-888','synthetic-pass-1') is false);
reset role;
update public.channel_updates set status = 'live', group_source_intake_public = true where channel = 'blaze-888';
select expect('seal: cannot go live or open', not exists(select 1 from channel_updates where channel = 'blaze-888' and (status = 'live' or group_source_intake_public)));
select expect('blaze grants revoked, others kept', (select count(*) from researcher_publish_grants where revoked_at is null) = 1);
set test.uid = '00000000-0000-0000-0000-00000000000a'; set role authenticated;
select public.closed_community_set_password_v1('blaze-888', 'synthetic-pass-2');
reset role; set test.uid = '00000000-0000-0000-0000-00000000000b'; set role authenticated;
select expect('new password ends old membership', denied($$select * from public.closed_community_messages_v1('blaze-888')$$));
