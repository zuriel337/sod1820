create role anon; create role authenticated; create role service_role;
-- Supabase grants EXECUTE on new public functions to these roles by default; reproduce that so the REVOKE in the proposal is exercised.
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create table public.events(event_id uuid default gen_random_uuid(), ts timestamptz default now(), sod_id text, person_id uuid, session_id text, surface text, event_type text,
  path text, ref_host text, via text, app_context text, device text, journey_id text, depth_reached smallint, utm jsonb, is_bot boolean default false, props jsonb, ingest_at timestamptz default now());
create table public.persons(person_id uuid, account_user_id uuid);
create table public.traffic_daily(day date primary key, entrances integer, engaged integer, bounces integer, views integer, visitors integer, searches integer, bots integer, updated_at timestamptz, suspected integer);
create table public.analytics_cache(cache_key text primary key, payload jsonb, computed_at timestamptz, cache_kind text, producer text, producer_version text, input_identity text,
  expires_at timestamptz, invalidated_at timestamptz, invalidation_reason text, billable_state text, hit_count bigint not null default 0, last_hit_at timestamptz);
create function public.analytics_cache_get_v1(text,text) returns jsonb language sql as 'select null::jsonb';
create function public.analytics_cache_producer_version_v1(text) returns text language sql as $$select 'test'$$;
create table public.crawl_daily(day date, bot text, bucket text, blocked boolean, hits integer);
create table public.research_contributions(origin text, status text, created_at timestamptz);
create table public.posts(created_at timestamptz, title text, tags text[], slug text);
create table public.els_records(status text, visibility text, home_hidden boolean, created_at timestamptz);
create table public.gematria_words(id integer, ragil integer, phrase text, public_trend_approved boolean);
create function public.gematria_public_word_eligible(integer) returns boolean language sql as 'select false';
create table public.traffic_history(views integer, source text, granularity text);
create table public.page_views(kind text);
create table public.search_log(value integer, created_at timestamptz);
create table public.topic_cards_public(id integer);
