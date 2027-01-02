create role anon; create role authenticated; create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('test.jwt', true), ''), '{}')::jsonb $$;
create table posts(id bigint primary key, tags text[]);
create table topic_cards_public(slug text primary key);
create table gematria_methods(method_key text primary key, active boolean not null);
create function is_number_indexable(p_value integer) returns boolean language sql stable as $$ select false $$;
create table els_records(id uuid primary key, slug text, status text, visibility text);
insert into els_records values ('7a1d3c52-9b0e-4f6a-8c21-5d4e3f2a1b09','pub','published','public'),('11111111-1111-4111-8111-111111111111','drf','draft','public'),
 ('22222222-2222-4222-8222-222222222222','prv','published','private'),('33333333-3333-4333-8333-333333333333','hid','hidden','private');
create table research_contributions(id uuid primary key default gen_random_uuid(), parent_id uuid, origin text, intent text, body text, status text, target_type text, target_id text,
  title text, gematria_claim jsonb, image_url text);
-- read privacy and feed stand-ins
alter table research_contributions add column author_user_id uuid; alter table research_contributions add column deleted_at timestamptz; alter table research_contributions add column created_at timestamptz default now();
alter table research_contributions enable row level security;
create policy rc_public_read on research_contributions for select to public using ((status = 'approved'::text) OR (author_user_id = auth.uid()));
grant usage on schema public to anon, authenticated; grant select on research_contributions, els_records to anon, authenticated;
alter table els_records enable row level security;
create policy public_read_published_els on els_records for select to public using (status = 'published' and visibility = 'public');
create policy public_read_self_published_els on els_records for select to public using (visibility = 'public');
insert into els_records values ('55555555-5555-4555-8555-555555555555','פרטי-1','draft','public');
create function community_feed_page(p_offset integer, p_limit integer, p_sort text) returns setof research_contributions language sql stable security definer as $$
  select * from research_contributions r where r.parent_id is null and r.status = 'approved' and r.origin in ('openweb','community_2029')
    and (coalesce(r.target_type, '') not in ('number', 'post', 'topic', 'book', 'journey') or r.created_at < timestamptz '2026-12-26 00:00:00+00')
  union all select * from research_contributions r where r.parent_id is null and r.deleted_at is not null and r.origin in ('openweb','community_2029')
    and (coalesce(r.target_type, '') not in ('number', 'post', 'topic', 'book', 'journey') or r.created_at < timestamptz '2026-12-26 00:00:00+00') $$;
grant execute on function community_feed_page(integer,integer,text) to anon;
