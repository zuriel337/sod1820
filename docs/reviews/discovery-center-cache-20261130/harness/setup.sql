-- LOCAL ONLY (throwaway PostgreSQL 16). Synthetic data at production sizes; no production row.
create extension if not exists pgcrypto;
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
create table contributors(id uuid primary key default gen_random_uuid(), slug text, display_name text, kind text, wa_names text[], active bool, merged_into uuid,
  locked bool, building bool, dossier_settings jsonb, user_id uuid, created_at timestamptz default now(), updated_at timestamptz default now());
create table gematria_words(id uuid primary key default gen_random_uuid(), phrase text, source text, created_at timestamptz, updated_at timestamptz,
  is_encrypted bool, is_verified bool, is_published bool, visibility_tier int, visibility_changed_at timestamptz, other_method text,
  ragil bigint, gadol bigint, kadmi bigint, siduri bigint, atbash bigint, albam bigint, hakpala bigint, hakpala_gadol bigint, kadmi_gadol bigint,
  miluy bigint, miluy_demiluy bigint, misratar bigint, ribua bigint, ribua_gadol bigint);
create table gematria_blocklist(id bigserial, pattern text, note text, created_at timestamptz default now());
create table gematria_methods(id uuid default gen_random_uuid(), method_key text, display_label text, db_column text, active bool, in_engine bool);
create table site_flags(key text primary key, enabled bool, message text, updated_at timestamptz default now(), mode text);
create table research_contributions(id uuid primary key default gen_random_uuid(), created_at timestamptz, parent_id uuid, author_name text, author_user_id uuid,
  author_contributor_id uuid, title text, body text, status text, deleted_at timestamptz, edited_at timestamptz, updated_at timestamptz);
create index rc_status_idx on research_contributions(status, created_at desc);
create table channel_updates(id uuid primary key default gen_random_uuid(), contributor_id uuid, created_at timestamptz, status text);
create table research_objects(id uuid primary key default gen_random_uuid(), created_at timestamptz, source_ref text, privacy_scope text, status text, meta jsonb);
create table number_anchors(value int4, category text, fact text, hint text, created_at timestamptz, updated_at timestamptz);
create table anchor_families(id uuid default gen_random_uuid(), root int4, primary_value int4, zero_shift_values int4[], status text, created_at timestamptz, updated_at timestamptz);

-- 2335 contributors, 32 public writers with unique names
insert into contributors(slug, display_name, kind, wa_names, active, locked, building, dossier_settings)
select 'w'||i, 'writer '||i, 'person', array['alias '||i], true, false, false,
  case when i<=32 then '{"visibility":"public"}'::jsonb else '{"visibility":"private"}'::jsonb end from generate_series(1,2335) i;
-- 15608 words, 12594 published; 496 named to public writers; others from excluded/anonymous sources
insert into gematria_words(phrase, source, created_at, updated_at, is_encrypted, is_verified, is_published, visibility_tier, other_method, ragil, gadol)
select 'phrase '||i, case when i<=496 then 'writer '||(1+(i%32)) when i<=600 then 'writer '||(40+(i%100)) when i%3=0 then 'excel_import' when i%3=1 then 'auto:x' else 'sod1820' end,
  now()-((i%400)||' days')::interval - (i||' seconds')::interval, now(), false, i<=12594, i<=12594, 0, case when i%5=0 then 'גדול' end, 100+(i%5000), 200+(i%5000)
from generate_series(1,15608) i;
insert into gematria_blocklist(pattern) values ('zzblock1'),('zzblock2');
insert into gematria_methods(method_key, display_label, db_column, active, in_engine) values ('רגיל','רגיל','ragil',true,true),('גדול','גדול','gadol',true,true);
insert into gematria_methods(method_key, display_label, db_column, active, in_engine) select 'm'||i,'m'||i,null,true,false from generate_series(1,39) i;
insert into site_flags(key, enabled, message) select 'home_featured_discovery', true, '[{"id":"'||id||'"}]' from gematria_words where source='writer 5' order by created_at desc limit 1;
insert into research_contributions(created_at, parent_id, author_name, author_contributor_id, title, body, status)
select now()-((i%900)||' days')::interval, null, 'writer '||(1+i%40), (select id from contributors where slug='w'||(1+i%40)), 't'||i, 'body '||i, case when i%10=0 then 'pending' else 'approved' end
from generate_series(1,41745) i;
update research_contributions set created_at=now()-((random()*29)||' days')::interval where id in (select id from research_contributions order by id limit 217);
insert into channel_updates(contributor_id, created_at, status) select (select id from contributors where slug='w'||(1+i%40)), now()-((i%300)||' days')::interval, 'live' from generate_series(1,3724) i;
insert into research_objects(created_at, source_ref, privacy_scope, status, meta)
select case when i<=842 then now()-((i%29)||' days')::interval else now()-((30+i%600)||' days')::interval end,
  'channel_updates:'||(select id from channel_updates order by id offset (i%3724) limit 1), 'public', 'approved', '{}'::jsonb from generate_series(1,12193) i;
insert into number_anchors(value, category) select 500+i*37, 'c' from generate_series(1,38) i;
insert into anchor_families(primary_value, zero_shift_values, status) select 1000+i, array[10000+i*10], 'approved_anchor' from generate_series(1,8) i;
analyze;
