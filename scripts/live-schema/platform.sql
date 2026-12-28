-- What the hosted platform itself provides, in its smallest form: enough for the definitions of the public schema to load into an empty local PostgreSQL.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; create role authenticator noinherit login; create role supabase_auth_admin; create role supabase_storage_admin; create role dashboard_user; create role supabase_admin superuser; create role ai_reader;
create schema auth; create schema storage; create schema extensions; create schema vault; create schema cron; create schema net; create schema graphql_public; create schema realtime; create schema supabase_migrations;
create extension pgcrypto schema extensions; create extension "uuid-ossp" schema extensions; create extension pg_stat_statements schema extensions; create extension pg_trgm schema public;
create table auth.users(id uuid primary key default gen_random_uuid(), instance_id uuid, aud text, role text, email text, encrypted_password text, email_confirmed_at timestamptz, invited_at timestamptz, confirmation_token text, confirmation_sent_at timestamptz, recovery_token text, last_sign_in_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb, is_super_admin boolean, created_at timestamptz, updated_at timestamptz, phone text, phone_confirmed_at timestamptz, confirmed_at timestamptz, banned_until timestamptz, is_sso_user boolean, deleted_at timestamptz, is_anonymous boolean default false);
create table auth.identities(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id), provider text, provider_id text, identity_data jsonb, email text, last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz);
create table auth.sessions(id uuid primary key, user_id uuid, created_at timestamptz, updated_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role',true),'') $$;
create function auth.email() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.email',true),'') $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
create table storage.buckets(id text primary key, name text, owner uuid, public boolean, created_at timestamptz, updated_at timestamptz, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text, owner uuid, owner_id text, created_at timestamptz, updated_at timestamptz, last_accessed_at timestamptz, metadata jsonb, path_tokens text[], version text, user_metadata jsonb);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
create function storage.filename(name text) returns text language sql immutable as $$ select (string_to_array(name,'/'))[array_length(string_to_array(name,'/'),1)] $$;
create function storage.extension(name text) returns text language sql immutable as $$ select split_part(name,'.',2) $$;
create table vault.secrets(id uuid primary key, name text, secret text); create view vault.decrypted_secrets as select id,name,secret as decrypted_secret from vault.secrets;
create table cron.job(jobid bigserial primary key, schedule text, command text, nodename text, nodeport int, database text, username text, active boolean, jobname text); create table cron.job_run_details(jobid bigint, runid bigint, job_pid int, database text, username text, command text, status text, return_message text, start_time timestamptz, end_time timestamptz);
create table net._http_response(id bigint, status_code int, content_type text, headers jsonb, content text, timed_out boolean, error_msg text, created timestamptz);
create table supabase_migrations.schema_migrations(version text primary key, statements text[], name text);
grant usage on schema auth, storage, extensions to anon, authenticated, service_role; -- as the hosted platform (read 27.12.2026)
