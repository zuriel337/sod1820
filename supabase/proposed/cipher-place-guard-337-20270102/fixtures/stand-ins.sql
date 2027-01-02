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
