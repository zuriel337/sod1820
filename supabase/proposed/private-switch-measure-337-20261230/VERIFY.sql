-- VERIFY (337, 30.12.2026): run ONLY on a scratch database that holds a copy of the live ingest_event (md5 f0d4fdb38cc82ccb46cf123f1b1218a6) plus these stubs. Never on production.
-- Expected after PROPOSAL.sql: 1 ACCEPTED; 2-9 and 11 rejected: invalid private switch; 10 ACCEPTED (an existing open path for OTHER event names, not changed by this proposal).
-- Before PROPOSAL.sql: 1-8 and 11 rejected: unknown measurement event; 9 and 10 ACCEPTED (the no-envelope path).
create schema if not exists auth; create or replace function auth.uid() returns uuid language sql as $$ select null::uuid $$;
create table public.events(event_id uuid, ts timestamptz, sod_id text, person_id uuid, session_id text, surface text, event_type text, path text, ref_host text, via text, app_context text, device text, journey_id text, depth_reached smallint, utm jsonb, is_bot boolean, props jsonb);
create table public.persons(person_id uuid default gen_random_uuid(), account_user_id uuid, first_seen timestamptz, last_seen timestamptz, first_source text, created_at timestamptz default now());
create table public.gematria_words(id bigint);
create function public.gematria_public_word_eligible(bigint) returns boolean language sql as $$ select false $$;
create function public.resolve_person(text,text,text) returns uuid language sql as $$ select null::uuid $$;
create function public.edge_rate_limit_check(text,int,int) returns jsonb language sql as $$ select '{"allowed":true}'::jsonb $$;
create or replace function pg_temp.try(p_event text, p_props jsonb, p_m boolean default true, p_surface text default 'calc_outcome_2029') returns text language plpgsql as $$
declare pr jsonb := p_props;
begin
  if p_m then pr := pr || '{"measurement":{"version":2,"page_path":"/gematria","visitor_id":null}}'::jsonb; end if;
  perform public.ingest_event('abcdefgh12', p_surface, p_event, '/gematria', null,null,'chrome',null,'sess-abcdefgh',null,null,null,pr,false);
  return 'ACCEPTED';
exception when others then return 'rejected: '||sqlerrm; end $$;
select '1 on/off normal            ', pg_temp.try('private_switch','{"action_version":1,"reason":"on"}');
select '2 hebrew phrase in reason  ', pg_temp.try('private_switch','{"action_version":1,"reason":"אני מחפש את יצחק קנדרו"}');
select '3 spaced latin phrase      ', pg_temp.try('private_switch','{"action_version":1,"reason":"my secret phrase"}');
select '4 digits as reason (1237)  ', pg_temp.try('private_switch','{"action_version":1,"reason":"1237"}');
select '5 short latin word         ', pg_temp.try('private_switch','{"action_version":1,"reason":"moshiach"}');
select '6 extra field: expression  ', pg_temp.try('private_switch','{"action_version":1,"reason":"on","expression":"x"}');
select '7 extra token field method ', pg_temp.try('private_switch','{"action_version":1,"reason":"on","method":"abc123"}');
select '8 int count field          ', pg_temp.try('private_switch','{"action_version":1,"reason":"on","count":1237}');
select '9 no envelope, hebrew free ', pg_temp.try('private_switch','{"reason":"אני מחפש","word":"משיח"}', false);
select '10 no envelope, other surf ', pg_temp.try('whatever','{"phrase":"משיח"}', false, 'calc_outcome_2029');
select '11 reason as number        ', pg_temp.try('private_switch','{"action_version":1,"reason":1237}');
