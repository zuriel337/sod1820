-- Minimal local stand-in for the live objects the proposal touches (throwaway database only; never run against Supabase).
create extension if not exists pgcrypto;
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
end $$;
create schema if not exists auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('test.jwt', true), ''), '{}')::jsonb $$;
grant usage on schema auth to anon, authenticated; grant execute on all functions in schema auth to anon, authenticated;

create table public.users (id uuid primary key default gen_random_uuid(), email text, username text, display_name text, role text default 'user',
  community_moderator boolean not null default false, created_at timestamptz not null default now());
create table public.contributors (id uuid primary key default gen_random_uuid(), user_id uuid);
create table public.research_contributions (
  id uuid primary key default gen_random_uuid(), author_user_id uuid, author_contributor_id uuid, author_name text, intent text, origin text,
  research_state text, status text, target_type text, target_id text, parent_id uuid references public.research_contributions(id), title text, body text,
  gematria_claim jsonb, image_url text, last_activity_at timestamptz, edited_at timestamptz, updated_at timestamptz,
  deleted_at timestamptz, thread_hidden_at timestamptz, graph_node_id uuid, projected_insight_id uuid, created_at timestamptz not null default now());
create table public.research_contribution_edits (id bigint generated always as identity primary key, contribution_id uuid not null, body text, edited_by uuid, edited_at timestamptz not null);
create table public.community_reports (id uuid primary key default gen_random_uuid(), message_id uuid not null references public.research_contributions(id) on delete cascade,
  reporter_id uuid not null, reason text not null check (reason in ('spam','abuse','personal','other')), note text,
  status text not null default 'open' check (status in ('open','resolved','dismissed')), created_at timestamptz not null default now(), resolved_by uuid, resolved_at timestamptz,
  unique (message_id, reporter_id));
create table public.community_guest_posts (contribution_id uuid primary key references public.research_contributions(id) on delete cascade,
  created_at timestamptz default now(), reviewed_at timestamptz, reviewed_by uuid, net_ref text);
create table public.user_notifications (id bigint generated always as identity primary key, user_id uuid, email text, kind text, title text, body text, link text,
  source_topic text, source_ref text, channels_sent text[], dedupe_key text);
create unique index on public.user_notifications (dedupe_key) where dedupe_key is not null;
create table public.notification_prefs (user_id uuid, muted_until timestamptz, topics text[]);
create table public.contribution_events (id bigint generated always as identity primary key, user_id uuid, kind text, ref text, value numeric, source text, metadata jsonb);
create table public.anon_contrib_log (ip text, created_at timestamptz default now());

create function public.contribution_weight(text, boolean, boolean, boolean) returns numeric language sql as $$ select 1::numeric $$;
create function public.rc_unique_contributor_for_user_v1(p uuid) returns table(id uuid, trusted boolean) language sql as $$ select p, false $$;
create function public.community_net_ref_v1(text) returns text language sql as $$ select null::text $$;
create function public.community_trusted_client_ip_v1() returns text language sql as $$ select null::text $$;
create function public.community_net_blocked_v1(text) returns boolean language sql as $$ select false $$;
create function public._community_message_owned_by_caller_v1(r public.research_contributions) returns boolean language sql as $$ select r.author_user_id = auth.uid() $$;
create function public.notify_topic(text, text, text, text, text, text, uuid) returns void language sql as $$ select $$;
-- the thread (root first) of a message; is_deleted from deleted_at
create function public.community_message_context(p uuid) returns table(id uuid, is_deleted boolean) language sql stable as $$
  with recursive up as (select c.id, c.parent_id, c.deleted_at, 1 d from public.research_contributions c where c.id = p
    union all select c.id, c.parent_id, c.deleted_at, up.d + 1 from public.research_contributions c join up on c.id = up.parent_id)
  select id, deleted_at is not null from up order by d desc $$;

-- LIVE bodies (read from pg_get_functiondef 5.12.2026)
create function public.community_write_scope_v1(p_origin text, p_parent uuid) returns boolean language sql stable security definer set search_path to 'public', 'pg_temp' as $function$
  select coalesce(nullif(p_origin, ''), 'beit_midrash') in ('openweb', 'community_2029')
      or (p_parent is not null and exists (select 1 from public.research_contributions r where r.id = p_parent and r.origin in ('openweb', 'community_2029')))
$function$;
create function public.community_can_moderate_guests() returns boolean language sql stable security definer set search_path to 'public' as $function$
  select exists (
    select 1 from public.users where id = auth.uid() and (role = 'admin' or community_moderator)
  )
$function$;
grant usage on schema public to anon, authenticated;
