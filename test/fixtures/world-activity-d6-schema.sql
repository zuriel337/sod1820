-- LOCAL ONLY (throwaway PostgreSQL). The columns and tables the D6 world block reads, added to the discovery-center harness schema
-- (docs/reviews/discovery-center-cache-20261130/harness). Names and types follow the live schema read 2.12.2026.
alter table research_objects add column kind text, add column statement text, add column value int, add column source text, add column contributor text,
  add column engine_verified boolean, add column engine_detail jsonb;
alter table channel_updates add column page_only boolean default false, add column expires_at timestamptz, add column channel text;
create table posts(id int primary key, slug text, home_hidden boolean default false, tags text[], source text, date timestamptz);
create table gallery_images(id uuid primary key default gen_random_uuid(), wp_gallery_id int, published text, min_tier int default 0, curator_hidden boolean default false, created_at timestamptz default now());
create table nodes(id uuid primary key default gen_random_uuid(), type text, label text, identity_key text, is_active boolean default true);
create table edges(id uuid primary key default gen_random_uuid(), from_node uuid, to_node uuid, relation_type text, metadata jsonb default '{}', created_at timestamptz default now());
create table els_records(id uuid primary key default gen_random_uuid(), title text, slug text, primary_number int, author_name text, status text, visibility text, home_hidden boolean default false, created_at timestamptz default now());
