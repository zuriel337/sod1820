-- Local acceptance only. Empty stand-ins for unrelated domains. Real function
-- bodies under test are loaded from hash-checked, separately supplied exports.
create schema auth;
create table auth.users(created_at timestamptz,email_confirmed_at timestamptz);
create table public.users(id uuid primary key,role text,display_name text,username text);
insert into public.users values ('00000000-0000-4000-8000-000000000001','admin',null,null);
create function auth.uid() returns uuid language sql as $f$
  select nullif(current_setting('test.uid',true),'')::uuid
$f$;
create function public.rd_is_admin() returns boolean language sql as $f$
  select exists(select from public.users where id=auth.uid() and role='admin')
$f$;
create table persons(person_id uuid primary key default gen_random_uuid(),account_user_id uuid,
  first_seen timestamptz,last_seen timestamptz,created_at timestamptz default now(),first_source text);
create table events(event_id uuid, ts timestamptz, sod_id text, person_id uuid, session_id text,
  surface text, event_type text, path text, ref_host text, via text, app_context text, device text,
  journey_id text, depth_reached smallint, utm jsonb, is_bot boolean, props jsonb, ingest_at timestamptz default now())
  partition by range(ts);
create table events_fixture partition of events default;
create index on events(surface, event_type, ts);
create index on events(ts);
create function fn_ti_clean_classification(date,date)
returns table(session_id text,clean_classification text,clean_eligible boolean) language sql as $f$
  values ('fixture-bot','bot',false), ('fixture-human','human',true)
$f$;
create function fn_ti_surface2029(text) returns text language sql as 'select split_part($1,''/'',2)';
create function fn_web_vital_surface_group(text,text) returns text language sql as 'select $1';
create function gematria_public_word_eligible(uuid) returns boolean language sql as 'select false';
create table gematria_words (id uuid,phrase text,ragil integer,public_trend_approved boolean);
create table gematria_wall(last_at timestamptz);
create table search_log(created_at timestamptz);
create table topic_cards_public(id uuid);
create table els_records(status text,visibility text,home_hidden boolean);
create table research_contributions(origin text,status text,deleted_at timestamptz,thread_hidden_at timestamptz,created_at timestamptz);
create table system_suggestions(id uuid,created_at timestamptz,detector text,title text,reason text,observed jsonb,status text,sample_size int,confidence numeric);
create table analytics_cache_control(id int primary key,enabled boolean);
insert into analytics_cache_control values(1,true);
create table analytics_cache(
 cache_key text primary key, payload jsonb not null, computed_at timestamptz not null default now(),
 cache_kind text, producer text, producer_version text, input_identity text, expires_at timestamptz,
 invalidated_at timestamptz, invalidation_reason text, billable_state text, hit_count bigint not null default 0,
 last_hit_at timestamptz);
