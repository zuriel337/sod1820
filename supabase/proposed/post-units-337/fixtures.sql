-- Fixtures for verify-realpg.sh: the smallest schema the scenarios need, for a throwaway local PostgreSQL only.
-- Nothing here is applied to any shared database. Every row is invented; the people are stand-ins.
-- The functions of the live system are NOT written here: verify-realpg.sh loads them from the files that already hold them
-- (see README.md, "Where each loaded object comes from"). This file has the tables, roles, rules of reading and stand-in rows.
-- Order: verify-realpg.sh loads the two identity functions, the two trigger functions and the administrator check first, then this file, then the rest.

create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
grant usage on schema auth to anon, authenticated, service_role;
-- who is signed in: a setting of the test session, as in the neighbouring harnesses
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid', true), '')::uuid $$;
-- the hosted database gives every new function to the three roles; the package must take back what it does not mean to give
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

create table public.users (id uuid primary key, role text);

-- public.posts: the columns the package reads
create table public.posts (
  id bigint primary key,
  title text,
  content text,
  date timestamptz default now(),
  slug text,
  tags text[],
  source text,
  author text,
  authors text[],
  home_hidden boolean,
  modified timestamptz);
grant select, insert, update, delete on public.posts to authenticated, service_role;

-- public.research_objects: the live shape. private_reason and its check are added by the classification file 01-states.sql, as they were live.
create table public.research_objects (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null,
  statement text not null,
  terms text[] default '{}'::text[],
  value integer,
  relates text[] default '{}'::text[],
  source text,
  source_ref text,
  contributor text,
  confidence integer,
  engine_verified boolean,
  engine_detail jsonb,
  evidence text,
  status text not null default 'candidate',
  promoted_node_id uuid,
  parent_id uuid,
  meta jsonb default '{}'::jsonb,
  owner_person_id uuid,
  privacy_scope text not null default 'private',
  constraint research_objects_kind_check check (kind in ('fact', 'relation', 'observation', 'hypothesis', 'question')),
  constraint research_objects_status_governance_vocab check (status in ('candidate', 'approved', 'canonical', 'rejected')),
  constraint research_objects_privacy_scope_check check (privacy_scope in ('private', 'family_shared', 'public_candidate', 'public')));
create unique index research_objects_identity_uidx on public.research_objects (public.fn_research_source_uid(source_ref), public.fn_research_claim_uid(statement))
  where created_at >= '2026-08-29 21:00:00+00'::timestamptz;
create index research_objects_source_ref_base_idx on public.research_objects (split_part(coalesce(source_ref, ''), '#', 1));
create index ro_value_idx on public.research_objects (value) where value is not null;

create table public.research_object_revisions (
  id bigserial primary key,
  research_object_id uuid,
  research_object_source_uid text,
  research_object_claim_uid text,
  change_kind text,
  changed_fields text[],
  before_snapshot jsonb,
  statement_before text,
  successor_id uuid,
  actor uuid,
  actor_fallback text,
  occurred_at timestamptz);

create trigger trg_00_zvi_standing_approve_research_object before insert or update of status, source_ref on public.research_objects
  for each row execute function public.fn_zvi_standing_approve_research_object();
create trigger trg_snapshot_research_object_before_update before update on public.research_objects
  for each row execute function public.fn_snapshot_research_object_revision();
create trigger trg_snapshot_research_object_before_delete before delete on public.research_objects
  for each row execute function public.fn_snapshot_research_object_revision();

-- the two rules of reading
alter table public.research_objects enable row level security;
create policy ro_public_read on public.research_objects for select to anon, authenticated
  using (privacy_scope = 'public' and coalesce(meta #>> '{ext,personal_scope,scope}', '') <> 'person_only');
create policy ro_admin_read on public.research_objects for select to authenticated using (public.rd_is_admin());
grant select on public.research_objects to anon, authenticated;

-- public.word_review_queue: the live shape
create table public.word_review_queue (
  id uuid primary key default gen_random_uuid(),
  original_text text not null,
  extracted text not null,
  reason text,
  kind text,
  word_count integer not null default 0,
  flags jsonb not null default '{}'::jsonb,
  quality_score integer,
  confidence integer,
  entity_word_id uuid,
  will_create boolean not null default false,
  similar_words jsonb not null default '[]'::jsonb,
  hits integer not null default 1,
  source text,
  status text not null default 'pending',
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  submitted_by uuid,
  constraint word_review_queue_extracted_key unique (extracted));

create table public.contributors (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null,
  wa_names text[] default '{}'::text[],
  active boolean not null default true,
  merged_into text,
  locked boolean not null default false,
  building boolean not null default false,
  dossier_settings jsonb not null default '{}'::jsonb);

create table public.nodes (id uuid primary key default gen_random_uuid(), type text, label text, is_active boolean default true, metadata jsonb default '{}'::jsonb);

create table public.decision_ledger (
  id uuid primary key default gen_random_uuid(),
  decision_type text not null,
  subject_type text,
  subject_ref text,
  candidate jsonb,
  domain text,
  created_by_agent text,
  agents_involved text[],
  human_decision text check (human_decision in ('approve', 'reject', 'merge', 'modify')),
  human_reason text,
  decided_by text,
  result_ref jsonb,
  provenance jsonb,
  status text not null check (status in ('confirmed', 'rejected', 'applied', 'executed')),
  created_at timestamptz default clock_timestamp(),
  updated_at timestamptz default now());

-- the method registry: two real methods, with the values of their real rows (no ids)
create table public.gematria_methods (
  sort_order integer not null,
  method_key text not null unique,
  display_label text not null,
  category text not null,
  db_column text,
  in_engine boolean not null default true,
  function text,
  active boolean not null default false,
  execution_kind text);
insert into public.gematria_methods (sort_order, method_key, display_label, category, db_column, in_engine, function, active, execution_kind) values
  (1, 'רגיל', 'רגיל', 'base', 'ragil', true, 'fn_ragil', true, 'sql_function'),
  (10, 'אטבח', 'אטבח', 'base', null, true, 'fn_atbach', true, 'sql_function');

-- Tables that exist only because the loaded readers and the desk name them. They stay empty.
create table public.channel_updates (id uuid primary key default gen_random_uuid(), text text, status text default 'live', channel text, credit text, contributor_id uuid,
  group_source_intake_public boolean, ext_msg_id text, created_at timestamptz default now(), expires_at timestamptz);
create table public.channel_update_group_proof (update_id uuid, held_at timestamptz);
create table public.gallery_images (id uuid primary key default gen_random_uuid(), image_url text, wp_gallery_id integer, published smallint, min_tier smallint, curator_hidden boolean);
create table public.topic_cards (slug text, title text, status text);
create table public.research_contributions (id uuid primary key default gen_random_uuid(), origin text, intent text, research_state text, target_type text, target_id text, title text,
  gematria_claim jsonb, graph_node_id uuid, thread_hidden_at timestamptz, status text, created_at timestamptz default now(), deleted_at timestamptz, parent_id uuid, body text,
  author_contributor_id uuid, author_user_id uuid, author_name text);
create table public.gematria_words (id uuid primary key default gen_random_uuid(), phrase text, ragil integer, created_at timestamptz default now(), is_verified boolean, is_published boolean,
  is_encrypted boolean default false, source text, node_id uuid, all_values bigint[], other_method text, visibility_tier smallint default 3, notes text);
create table public.gematria_blocklist (pattern text);
create table public.els_records (id uuid primary key default gen_random_uuid(), primary_number integer, anchor_numbers integer[], status text, visibility text, corpus_id text, term_norm text,
  skip_distance integer, start_index integer, author_name text, created_at timestamptz default now());

-- Stand-in rows. Nobody here is a real person.
insert into public.users (id, role) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin'),
  ('00000000-0000-0000-0000-0000000000be', 'user');
insert into public.contributors (id, slug, display_name, wa_names, active, locked, dossier_settings) values
  ('00000000-0000-0000-0000-0000000000c1', 'hoker-ts', 'חוקר צ', '{}', true, false, '{}'),
  ('00000000-0000-0000-0000-0000000000c2', 'hoker-sh', 'חוקר ש', '{"שם משותף"}', true, false, '{}'),
  ('00000000-0000-0000-0000-0000000000c3', 'hoker-b', 'חוקר ב', '{"שם משותף"}', true, false, '{}'),
  ('00000000-0000-0000-0000-0000000000c4', 'hoker-private', 'חוקר פרטי', '{}', true, false, '{"visibility": "private"}'),
  ('00000000-0000-0000-0000-0000000000c5', 'hoker-locked', 'חוקר נעול', '{}', true, true, '{}');
insert into public.nodes (id, type, label, is_active) values
  ('20000000-0000-0000-0000-000000000683', 'number', '683', true),
  ('20000000-0000-0000-0000-000000000138', 'number', '138', true),
  ('20000000-0000-0000-0000-000000000041', 'number', '41', true),
  ('20000000-0000-0000-0000-000000000017', 'number', '17', false);   -- a number that left the tree: not a place
