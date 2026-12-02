#!/usr/bin/env bash
# test-account-welcome-realpg.sh (ZURIEL's isolated-test rule, 2.12.2026)
# Isolated test of W1 (ledger + claim/finish), W2 (handle_new_user without auto-subscribe), W3 (cron, against STUB cron/vault/net schemas) and their rollbacks,
# in a THROWAWAY local PostgreSQL 16. NOT production and never connects to Supabase: it builds its own roles (anon, authenticated, service_role), production-shaped
# tables (columns, unique indexes, check constraint, RLS and grants as read 2.12.2026), loads the ONE production function that W2 replaces VERBATIM
# (test-fixtures/prod-originals-20261202.sql) and asserts its md5 equals production's. Synthetic addresses only (*.example.invalid, RFC 2606 reserved).
# Every API call below runs under SET ROLE anon|authenticated|service_role, so GRANT/REVOKE/RLS are really exercised.
# Concurrency uses pgbench with 100 simultaneous clients against the same database. Production is PostgreSQL 17.6; this runs on 16.
# Finally it runs test-edge-mock.mjs (the two edge sources against in-memory fakes; no network).
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}
PORT=54395
TMP=$(mktemp -d); chmod 755 "$TMP"
RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su "${PG_USER:-postgres}" -s /bin/bash -c); fi
as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
chown "${PG_USER:-postgres}" "$TMP" 2>/dev/null || true
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"
as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p $PORT -c listen_addresses= -c max_connections=300 -c fsync=off' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
PSQL=("$PG_BIN/psql" -h "$TMP" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1)
Q() { "${PSQL[@]}" -qtAX "$@"; }
F() { "${PSQL[@]}" -qX -f "$1" >/dev/null; }
pass=0
check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
AS() { local role=$1 uid=$2 sql=$3; local a=(-c "set role $role"); if [ "$uid" != "-" ]; then a+=(-c "set request.jwt.claim.sub = '$uid'"); fi; "${PSQL[@]}" -qtAX "${a[@]}" -c "$sql"; }
refused_as() { local role=$1 pat=$2 name=$3 sql=$4; local out
  if out=$(AS "$role" - "$sql" 2>&1); then echo "FAIL $name (was not refused: $out)"; exit 1; fi
  if ! echo "$out" | grep -qi -- "$pat"; then echo "FAIL $name (refused, but not as expected: $out)"; exit 1; fi
  pass=$((pass+1)); echo "PASS $name"; echo "     db: $(echo "$out" | grep -m1 -o 'ERROR:.*' | cut -c1-170)"; }
refused_file() { local f=$1 pat=$2 name=$3 out
  if out=$("${PSQL[@]}" -qX -f "$f" 2>&1); then echo "FAIL $name (was not refused)"; exit 1; fi
  if ! echo "$out" | grep -qi -- "$pat"; then echo "FAIL $name (refused, but not as expected: $out)"; exit 1; fi
  pass=$((pass+1)); echo "PASS $name"; echo "     db: $(echo "$out" | grep -m1 -o 'ERROR:.*' | cut -c1-200)"; }
CUT=$(date -u -d '2 days ago' +%Y-%m-%dT%H:%M:%SZ)
FX() { PGOPTIONS="-c sod.account_welcome_cutoff=$CUT" "${PSQL[@]}" -qX -f "$1" >/dev/null; }                     # apply a file with the activation instant fixed for the test
J() { Q -c "select (\$j\$$1\$j\$::jsonb) #>> '{$2}'"; }
W1="${W1_FILE:-$HERE/W1-account-welcome-ledger.sql}"; W1R="$HERE/W1-account-welcome-ledger.rollback.sql"   # W1_FILE is used only by test-mutations.sh
W2="$HERE/W2-handle-new-user-no-auto-subscribe.sql"; W2R="$HERE/W2-handle-new-user-no-auto-subscribe.rollback.sql"
W3="$HERE/W3-cron-account-welcome.sql"; W3R="$HERE/W3-cron-account-welcome.rollback.sql"
SNAP="select md5(string_agg(x, '|' order by x)) from (
  select 'f:'||p.oid::regprocedure::text||':'||coalesce(p.proacl::text,'')||':'||md5(pg_get_functiondef(p.oid)) as x from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public'
  union all select 'c:'||c.relname||':'||c.relkind::text||':'||coalesce(c.relacl::text,'')||':'||c.relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in ('r','i','v','S')
  union all select 'p:'||polrelid::regclass::text||':'||polname from pg_policy
  union all select 'g:'||tgrelid::regclass::text||':'||tgname from pg_trigger where not tgisinternal) q"

echo "== 0. scratch database: roles, auth stand-in, production-shaped tables, the verbatim production original =="
echo "     server: $(Q -c 'select version()' | cut -c1-60) | node: $(node -v) | pgbench: $("$PG_BIN/pgbench" --version) | $(date -u +%Y-%m-%dT%H:%MZ)"
Q <<'SQL'
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
grant usage on schema auth, public to anon, authenticated, service_role;
-- Supabase default privileges: everything created in public is open to the three API roles until REVOKEd
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

create table auth.users (id uuid primary key default gen_random_uuid(), email varchar(255), created_at timestamptz default now(), updated_at timestamptz default now(),
  email_confirmed_at timestamptz, is_anonymous boolean not null default false, deleted_at timestamptz, banned_until timestamptz, raw_user_meta_data jsonb default '{}'::jsonb);

create table public.users (id uuid primary key, email text, username text, display_name text, avatar_url text, role text not null default 'user', tier text not null default 'free');
create unique index users_email_key on public.users (email);
create table public.profiles (user_id uuid primary key);

create table public.subscribers (id bigserial primary key, email text not null, name text, source text not null default 'site', active boolean not null default true,
  created_at timestamptz not null default now(), acquisition jsonb, unsubscribed_at timestamptz, token text default replace(gen_random_uuid()::text, '-', ''),
  email_purposes text[] not null default array['general'], opening_updates_consented_at timestamptz, site_updates_consented_at timestamptz);
create unique index subscribers_email_uniq on public.subscribers (lower(email));
create unique index subscribers_token_uidx on public.subscribers (token);
alter table public.subscribers add constraint subscribers_email_purposes_valid check (cardinality(email_purposes) > 0 and email_purposes <@ array['general','site-openings','site-updates']
  and (not (email_purposes @> array['site-openings']) or opening_updates_consented_at is not null) and (not (email_purposes @> array['site-updates']) or site_updates_consented_at is not null));
alter table public.subscribers enable row level security;
create policy subscribers_public_insert on public.subscribers for insert to anon, authenticated with check (email_purposes = array['general'] and opening_updates_consented_at is null and site_updates_consented_at is null);
create policy subscribers_admin_read on public.subscribers for select to authenticated using (false);
revoke all on public.subscribers from anon, authenticated; grant insert on public.subscribers to anon; grant insert, select, update on public.subscribers to authenticated;

create table public.subscribe_events (id uuid primary key default gen_random_uuid(), user_id uuid, visitor_id text, topic text not null, source text, action text not null default 'follow', created_at timestamptz not null default now());

create table public.email_events (id bigserial primary key, email text, campaign text, event text not null default 'open', created_at timestamptz not null default now());
create index email_events_campaign_idx on public.email_events (campaign, created_at desc);
create unique index email_events_sent_unique on public.email_events (lower(email), campaign) where event = 'sent';
alter table public.email_events enable row level security;
revoke all on public.email_events from anon, authenticated;
SQL
F "$HERE/test-fixtures/prod-originals-20261202.sql"
Q -c "create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user()"
check "$(Q -c "select md5(pg_get_functiondef('public.handle_new_user()'::regprocedure))")" 3d0ba2e342419e6e9d7054805325d33d 'the isolated database carries the real handle_new_user (def md5 = production 2.12.2026)'
check "$(Q -c "select md5(prosrc) from pg_proc where oid='public.handle_new_user()'::regprocedure")" 8cbc40e56e8d8ce9869f70e09535a7e5 'its source md5 = production (the value revised A also pins)'
check "$(Q -c "select md5(pg_get_triggerdef(oid)) from pg_trigger where tgname='on_auth_user_created'")" 786e53a33077b3a68f1ec248e238d18a 'the trigger definition md5 = production'
check "$(Q -c "select indexdef from pg_indexes where indexname='email_events_sent_unique'")" "CREATE UNIQUE INDEX email_events_sent_unique ON public.email_events USING btree (lower(email), campaign) WHERE (event = 'sent'::text)" 'email_events_sent_unique has the production definition'

echo "== 1. THE CONFLICT, shown on the real original: a new account becomes a general newsletter recipient at once =="
Q <<'SQL'
insert into public.subscribers (email, source, created_at, email_purposes) values ('longtime@seed.example.invalid', 'gematria-lesson-1', now() - interval '400 days', array['general']);
insert into auth.users (id, email) values ('d0000000-0000-4000-8000-000000000001', 'newbie@seed.example.invalid');
insert into auth.users (id, email) values ('d0000000-0000-4000-8000-000000000002', 'LongTime@seed.example.invalid');
SQL
check "$(Q -c "select source||'|'||active||'|'||email_purposes::text||'|'||coalesce(opening_updates_consented_at::text,'')||coalesce(site_updates_consented_at::text,'') from public.subscribers where email='newbie@seed.example.invalid'")" 'site-signup|true|{general}|' 'ORIGINAL: creating an account (unverified!) inserted an active GENERAL subscriber with no consent timestamp'
check "$(Q -c "select count(*) from public.subscribers where lower(email)='longtime@seed.example.invalid'")" 1 'ORIGINAL: an existing subscriber is not duplicated (where not exists) and keeps its own row'
check "$(Q -c "select source from public.subscribers where lower(email)='longtime@seed.example.invalid'")" gematria-lesson-1 'ORIGINAL: an existing subscriber keeps its source'
BASE_SUBS=$(Q -c "select md5(string_agg(s::text, '|' order by id)) from public.subscribers s where lower(email)='longtime@seed.example.invalid'")

echo "== 2. W2: handle_new_user without auto-subscribe =="
Q -c "create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path to 'public' as \$f\$ begin return new; end \$f\$"
refused_file "$W2" 'neither the original' 'W2 guard refuses when handle_new_user is some other text (nothing is replaced)'
F "$HERE/test-fixtures/prod-originals-20261202.sql"
check "$(Q -c "select md5(pg_get_functiondef('public.handle_new_user()'::regprocedure))")" 3d0ba2e342419e6e9d7054805325d33d 'the original is restored by the fixture'
Q -c "alter table auth.users disable trigger on_auth_user_created"
refused_file "$W2" 'differs from the one this proposal was written against' 'W2 guard refuses when the trigger is disabled'
Q -c "alter table auth.users enable trigger on_auth_user_created"
Q -c "create trigger z_other after insert on auth.users for each row execute function handle_new_user()"
refused_file "$W2" 'non-internal triggers, expected exactly 1' 'W2 guard refuses when another trigger sits on auth.users'
Q -c "drop trigger z_other on auth.users"
F "$W2"
PROP=$(Q -c "select md5(prosrc) from pg_proc where oid='public.handle_new_user()'::regprocedure")
check "$(grep -c "$PROP" "$W2")" 2 'W2 pins the md5 of its own text twice (guard + post-check) and the text matches'
Q <<'SQL'
insert into auth.users (id, email, raw_user_meta_data) values ('d0000000-0000-4000-8000-000000000003', 'after-w2@seed.example.invalid', '{"acquisition":{"visitor_id":"v-123"},"full_name":"Seed Person"}');
SQL
check "$(Q -c "select count(*) from public.users where id='d0000000-0000-4000-8000-000000000003' and role='user' and tier='free' and username='after-w2' and display_name='Seed Person'")" 1 'W2: the account row is still created exactly as before (role user, tier free, username, display name)'
check "$(Q -c "select count(*) from public.profiles where user_id='d0000000-0000-4000-8000-000000000003'")" 1 'W2: the profile row is still created'
check "$(Q -c "select count(*) from public.subscribers where lower(email)='after-w2@seed.example.invalid'")" 0 'W2: creating an account creates NO subscriber row'
check "$(Q -c "select count(*) from public.subscribe_events where source='site-signup'")" 0 'W2: creating an account (even with a visitor id) records NO newsletter signup event'
check "$(Q -c "select md5(string_agg(s::text, '|' order by id)) from public.subscribers s where lower(email)='longtime@seed.example.invalid'")" "$BASE_SUBS" 'W2: the existing subscriber row is byte-identical (not touched)'
check "$(Q -c "select md5(pg_get_triggerdef(oid)) from pg_trigger where tgname='on_auth_user_created'")" 786e53a33077b3a68f1ec248e238d18a 'W2: the trigger is unchanged'
H1=$(Q -c "select md5(pg_get_functiondef('public.handle_new_user()'::regprocedure))")
F "$W2"
check "$(Q -c "select md5(pg_get_functiondef('public.handle_new_user()'::regprocedure))")" "$H1" 'W2 is idempotent: applying it twice leaves the same function'
F "$W2R"
check "$(Q -c "select md5(pg_get_functiondef('public.handle_new_user()'::regprocedure))")" 3d0ba2e342419e6e9d7054805325d33d 'W2 ROLLBACK restores the original function (def md5 = production)'
check "$(Q -c "select md5(prosrc) from pg_proc where oid='public.handle_new_user()'::regprocedure")" 8cbc40e56e8d8ce9869f70e09535a7e5 'W2 ROLLBACK restores the original source md5'
Q -c "insert into auth.users (id, email) values ('d0000000-0000-4000-8000-000000000004', 'after-rollback@seed.example.invalid')"
check "$(Q -c "select source||'|'||email_purposes::text from public.subscribers where email='after-rollback@seed.example.invalid'")" 'site-signup|{general}' 'W2 ROLLBACK restores the original behaviour (auto-enrolment is back, by design)'
F "$W2R"
check "$(Q -c "select md5(pg_get_functiondef('public.handle_new_user()'::regprocedure))")" 3d0ba2e342419e6e9d7054805325d33d 'W2 rollback is idempotent'
Q -c "create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path to 'public' as \$f\$ begin return new; end \$f\$"
refused_file "$W2R" 'neither the proposal nor the original' 'W2 rollback refuses when something else replaced the function'
F "$HERE/test-fixtures/prod-originals-20261202.sql"
F "$W2"
echo "     (W2 is applied for the rest of the run: accounts created from here on are not auto-subscribed)"
# clean the section-1/2 fixtures so the counts below start from a known state
Q -c "delete from public.subscribers where lower(email) in ('after-rollback@seed.example.invalid','newbie@seed.example.invalid','longtime@seed.example.invalid')"
Q -c "delete from public.profiles where user_id::text like 'd0000000-%'; delete from public.users where id::text like 'd0000000-%'; delete from auth.users where id::text like 'd0000000-%'; delete from public.subscribe_events;"
check "$(Q -c "select (select count(*) from auth.users)+(select count(*) from public.users)+(select count(*) from public.subscribers)")" 0 'section 1-2 fixtures removed: the database holds no account and no subscriber'

echo "== 3. W1: guards, apply, idempotence, grants =="
BEFORE_W1=$(Q -c "$SNAP")
Q -c "alter table public.email_events alter column email set not null"
refused_file "$W1" 'email_events.email is not nullable' 'W1 guard refuses when email_events.email is NOT NULL'
Q -c "alter table public.email_events alter column email drop not null"
Q -c "alter index public.email_events_sent_unique rename to x_tmp_idx"
refused_file "$W1" 'email_events_sent_unique differs' 'W1 guard refuses when the per-(address,campaign) sent index is missing'
Q -c "alter index public.x_tmp_idx rename to email_events_sent_unique"
Q -c "alter table auth.users rename column banned_until to bu"
refused_file "$W1" 'auth.users.banned_until is missing' 'W1 guard refuses when an auth.users column it reads is missing'
Q -c "alter table auth.users rename column bu to banned_until"
Q -c "create table public.account_welcome_ledger (x int)"
refused_file "$W1" 'is not this proposal' 'W1 guard refuses a foreign table with the same name'
Q -c "drop table public.account_welcome_ledger"
Q -c "create function public.account_welcome_claim_v1(int) returns int language sql as 'select 1'"
refused_file "$W1" 'is not this proposal' 'W1 guard refuses a foreign function with the same name'
Q -c "drop function public.account_welcome_claim_v1(int)"
check "$(Q -c "$SNAP")" "$BEFORE_W1" 'every refused apply left the database exactly as it was'

FX "$W1"
check "$(Q -c "select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like '%account_welcome%'")" 6 'W1 created exactly six functions'
check "$(Q -c "select relrowsecurity from pg_class where oid='public.account_welcome_ledger'::regclass")" t 'ledger: row level security on'
check "$(Q -c "select count(*) from pg_policy where polrelid='public.account_welcome_ledger'::regclass")" 0 'ledger: no policy for any client role'
check "$(Q -c "select count(*) from pg_indexes where tablename='account_welcome_ledger'")" 4 'ledger: primary key (one row per account) + unique idempotency key + one-live-greeting-per-address + due index'
FNS="select string_agg(p.proname||':'||md5(pg_get_functiondef(p.oid)), ',' order by p.proname) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like '%account_welcome%'"
S1=$(Q -c "$FNS"); CUT1=$(Q -c "select pg_get_functiondef('public.account_welcome_cutoff_v1()'::regprocedure)")
PGOPTIONS="-c sod.account_welcome_cutoff=2027-01-01T00:00:00Z" "${PSQL[@]}" -qX -f "$W1" >/dev/null
check "$(Q -c "$FNS")" "$S1" 'W1 is idempotent: re-applying re-creates the same function definitions'
check "$(Q -c "select pg_get_functiondef('public.account_welcome_cutoff_v1()'::regprocedure)")" "$CUT1" 'the activation instant is preserved byte-for-byte on re-apply (a later apply cannot move it)'
check "$(Q -c "select to_char(public.account_welcome_cutoff_v1() at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"')")" "$CUT" 'the activation instant is the one captured at the first apply'
# grants
for sig in "account_welcome_claim_v1(5)" "account_welcome_dry_run_v1()" "account_welcome_status_v1()" "account_welcome_finish_v1('d0000000-0000-4000-8000-000000000001','sent')"; do
  for r in anon authenticated; do refused_as $r 'permission denied' "$r cannot call $sig" "select public.$sig"; done
done
for r in anon authenticated service_role; do refused_as $r 'permission denied' "$r cannot call the internal rule function directly" "select * from public.fn_account_welcome_verdicts_v1(null)"; refused_as $r 'permission denied' "$r cannot call the cutoff function directly" "select public.account_welcome_cutoff_v1()"; done
for r in anon authenticated; do refused_as $r 'permission denied' "$r cannot read the ledger" "select count(*) from public.account_welcome_ledger"; refused_as $r 'permission denied' "$r cannot write the ledger" "insert into public.account_welcome_ledger(user_id,idem_key,email_norm,status) values (gen_random_uuid(),'x','a@b.cc','sent')"; done
check "$(AS service_role - "select public.account_welcome_status_v1()::text")" '{"by_status": {}, "retry_waiting": 0, "unknown_needs_review": 0, "oldest_claimed_minutes": null}' 'service_role can call status; empty ledger'

echo "== 4. eligibility rule (the single definition) on synthetic accounts =="
Q >/dev/null <<'SQL'
create schema t;
create table t.acc (label text primary key, id uuid, email text);
-- t.mk(label, email, created_ago, confirmed_ago, anon, banned)
create function t.mk(p_label text, p_email text, p_created interval, p_confirmed interval, p_anon boolean default false, p_banned boolean default false) returns uuid language plpgsql as $f$
declare v uuid := gen_random_uuid();
begin
  insert into auth.users (id, email) values (v, p_email);
  update auth.users set created_at = now() - p_created, email_confirmed_at = case when p_confirmed is null then null else now() - p_confirmed end,
         is_anonymous = p_anon, banned_until = case when p_banned then now() + interval '1 day' end where id = v;
  insert into t.acc values (p_label, v, lower(p_email));
  return v;
end $f$;
create table t.res (batch text, o_user_id uuid, o_email text, o_idem_key text, o_attempt int, o_newsletter_state text);
grant all on t.res to service_role; grant usage on schema t to service_role;
select t.mk('a01_new_none',          'a01@seed.example.invalid', '1 hour',  '59 minutes');
select t.mk('a02_unverified',        'a02@seed.example.invalid', '1 hour',  null);
select t.mk('a03_old',               'a03@seed.example.invalid', '10 days', '10 days');
select t.mk('a04_longstanding_sub',  'a04@seed.example.invalid', '1 hour',  '59 minutes');
select t.mk('a05_unsubscribed',      'a05@seed.example.invalid', '1 hour',  '59 minutes');
select t.mk('a06_legacy_welcome',    'a06@seed.example.invalid', '1 hour',  '59 minutes');
select t.mk('a07_old_welcome',       'a07@seed.example.invalid', '1 hour',  '59 minutes');
select t.mk('a08_bounced',           'a08@seed.example.invalid', '1 hour',  '59 minutes');
select t.mk('a09_anonymous',         'a09@seed.example.invalid', '1 hour',  '59 minutes', true);
select t.mk('a10_banned',            'a10@seed.example.invalid', '1 hour',  '59 minutes', false, true);
select t.mk('a11_fresh_confirmation','a11@seed.example.invalid', '1 hour',  '30 seconds');
select t.mk('a12_shared_first',      'shared@seed.example.invalid', '50 minutes', '49 minutes');
select t.mk('a13_shared_second',     'SHARED@seed.example.invalid', '40 minutes', '39 minutes');
select t.mk('a14_bad_email',         'not-an-email',             '1 hour',  '59 minutes');
select t.mk('a15_mailpoet_longstanding', 'a15@seed.example.invalid', '1 hour', '59 minutes');
select t.mk('a16_ancient',           'a16@seed.example.invalid', '400 days', '400 days');
-- newsletter state of some of them (the greeting never changes any of these rows)
insert into public.subscribers (email, source, created_at, email_purposes) values ('a04@seed.example.invalid', 'gematria-lesson-1', now() - interval '400 days', array['general']);
insert into public.subscribers (email, source, active, unsubscribed_at, created_at) values ('a05@seed.example.invalid', 'gematria-lesson-1', false, now() - interval '30 days', now() - interval '200 days');
insert into public.subscribers (email, source, created_at) values ('a06@seed.example.invalid', 'site-signup', now() - interval '59 minutes');
insert into public.subscribers (email, source, created_at) values ('a07@seed.example.invalid', 'gematria-lesson-1', now() - interval '300 days');
insert into public.subscribers (email, source, created_at) values ('a15@seed.example.invalid', 'mailpoet-import', now() - interval '900 days');
insert into public.email_events (email, campaign, event, created_at) values ('a06@seed.example.invalid', 'welcome', 'sent', now() - interval '58 minutes');   -- the old marketing welcome already went out for THIS account
insert into public.email_events (email, campaign, event, created_at) values ('a07@seed.example.invalid', 'welcome', 'sent', now() - interval '100 days');    -- welcome long BEFORE the account
insert into public.email_events (email, campaign, event) values ('a08@seed.example.invalid', 'welcome', 'bounced');
SQL
SUBS_BEFORE=$(Q -c "select md5(string_agg(s::text, '|' order by id)) from public.subscribers s")
EV_BEFORE=$(Q -c "select count(*) from public.email_events")
check "$(Q -c "select count(*) from public.subscribers where source='site-signup'")" 1 'W2 in force: of 16 new accounts none was auto-subscribed (the only site-signup row is the one inserted by hand as fixture)'
DRY=$(AS service_role - "select public.account_welcome_dry_run_v1()::text")
check "$(J "$DRY" 'would_send_now')" 7 'dry run: 7 accounts are eligible in the snapshot (a01 a04 a05 a07 a12 a13 a15)'
for kv in eligible:7 not_verified:1 before_cutoff:2 legacy_welcome_sent:1 address_suppressed:1 anonymous:1 deleted_or_banned:1 confirmation_too_fresh:1 bad_email:1; do
  k=${kv%%:*}; n=${kv##*:}; check "$(J "$DRY" "by_verdict,$k")" "$n" "dry run verdict $k = $n"
done
check "$(Q -c "select count(*) from public.users")" 16 'fixture sanity: 16 accounts exist, the stand-in trigger created their account rows'
check "$(J "$DRY" 'eligible_by_newsletter_state,subscribed')/$(J "$DRY" 'eligible_by_newsletter_state,unsubscribed')/$(J "$DRY" 'eligible_by_newsletter_state,none')" '3/1/3' 'newsletter state of the eligible: a04 a07 a15 subscribed; a05 unsubscribed; a01 a12 a13 none'
check "$(echo "$DRY" | grep -c '@')" 0 'the dry-run output contains no e-mail address'
check "$(echo "$DRY" | grep -ci 'user_id')" 0 'the dry-run output contains no account id'
# options B / C, counts for the synthetic data
B=$(AS service_role - "select public.account_welcome_dry_run_v1(now() - interval '30 days')::text")
check "$(J "$B" 'would_send_now')" 8 'option B simulation (cutoff = 30 days ago): the 10-day-old account joins the eligible'
C=$(AS service_role - "select public.account_welcome_dry_run_v1('-infinity')::text")
check "$(J "$C" 'would_send_now')" 9 'option C simulation (cutoff = -infinity): the 400-day-old account joins too'
check "$(Q -c "select count(*) from public.account_welcome_ledger")" 0 'dry runs wrote nothing'

echo "== 5. claim-then-send, the existing subscriber, the unsubscribed address =="
claim() { AS service_role - "insert into t.res select '$1', * from public.account_welcome_claim_v1($2)"; }
claim first 100
check "$(Q -c "select count(*) from t.res where batch='first'")" 6 'first claim returns 6 accounts (the second holder of a shared address is NOT among them)'
check "$(Q -c "select string_agg(a.label, ',' order by a.label) from t.res r join t.acc a on a.id=r.o_user_id where r.batch='first'")" 'a01_new_none,a04_longstanding_sub,a05_unsubscribed,a07_old_welcome,a12_shared_first,a15_mailpoet_longstanding' 'exactly the eligible accounts, one row each'
check "$(Q -c "select status||'|'||coalesce(reason,'') from public.account_welcome_ledger l join t.acc a on a.id=l.user_id where a.label='a13_shared_second'")" 'skipped|address_already_greeted' 'one greeting per ADDRESS: the second account sharing it is recorded as skipped, never sent'
check "$(Q -c "select count(*) from t.res r join t.acc a on a.id=r.o_user_id where a.label='a13_shared_second'")" 0 'the skipped account is not returned to the sender'
check "$(Q -c "select count(*) from public.account_welcome_ledger where status='claimed' and attempts=1 and claimed_at is not null")" 6 'six ledger rows are claimed with attempt 1'
check "$(Q -c "select string_agg(a.label||'='||r.o_newsletter_state, ',' order by a.label) from t.res r join t.acc a on a.id=r.o_user_id where r.batch='first'")" 'a01_new_none=none,a04_longstanding_sub=subscribed,a05_unsubscribed=unsubscribed,a07_old_welcome=subscribed,a12_shared_first=none,a15_mailpoet_longstanding=subscribed' 'the newsletter state handed to the greeting is the true one for each (existing subscriber: subscribed; unsubscribed: unsubscribed; others: none)'
check "$(Q -c "select count(*) from t.res where o_idem_key <> 'welcome:account:' || o_user_id::text")" 0 'every claim carries the idempotency key welcome:account:<user_id>'
claim second 100
check "$(Q -c "select count(*) from t.res where batch='second'")" 0 'a second claim returns nothing: nobody is claimed twice'
check "$(Q -c "select md5(string_agg(s::text, '|' order by id)) from public.subscribers s")" "$SUBS_BEFORE" 'NO subscribers row was inserted, changed, activated or deactivated by claiming (existing subscriber untouched; unsubscribed stays unsubscribed)'
check "$(Q -c "select count(*) from public.email_events")" "$EV_BEFORE" 'claiming wrote no email_events row'
check "$(Q -c "select count(*) from public.email_events where campaign='welcome' and event='sent' and created_at > now() - interval '5 minutes'")" 0 'no newsletter welcome / subscribe confirmation was produced for the existing subscriber'
# long-standing subscriber: the marketing welcome predicate, modelled from welcome-backfill live v8 and from E2
Q <<'SQL'
create function t.backfill_targets(p_e2 boolean) returns setof text language sql as $f$
  select lower(s.email) from public.subscribers s
   where s.active and s.email_purposes @> array['general'] and s.source not ilike 'mailpoet%'
     and (not p_e2 or s.source not ilike 'site-signup%')
     and lower(s.email) not in (select lower(email) from public.email_events where campaign='welcome' and event='sent' and email is not null)
     and (not p_e2 or lower(s.email) not in (select email_norm from public.account_welcome_ledger where status in ('claimed','sent','retry','unknown')))
$f$;
SQL
Q -c "insert into public.subscribers (email, source, created_at) values ('a04b@seed.example.invalid', 'gematria-lesson-1', now() - interval '500 days')"
Q -c "select t.mk('a04b_sub_never_welcomed', 'a04b@seed.example.invalid', '1 hour', '59 minutes')" >/dev/null
check "$(Q -c "select count(*) from t.backfill_targets(false) e where e in ('a04@seed.example.invalid','a04b@seed.example.invalid')")" 2 'WITHOUT E2 (live v8): a long-standing subscriber who never got the old welcome IS still a marketing-welcome target even after it was claimed for the greeting (a second welcome-type mail)'
check "$(Q -c "select count(*) from t.backfill_targets(true) e where e in ('a04@seed.example.invalid')")" 0 'WITH E2: a04 (claimed greeting) is not a marketing-welcome target'
claim third 100
check "$(Q -c "select count(*) from t.res where batch='third'")" 1 'a04b is claimed on the next run (greeting once)'
check "$(Q -c "select count(*) from t.backfill_targets(true) e where e = 'a04b@seed.example.invalid'")" 0 'WITH E2: a04b (claimed greeting) is not a marketing-welcome target either: exactly one welcome-type mail'
Q -c "insert into public.subscribers (email, source, created_at) values ('implicit@seed.example.invalid', 'site-signup', now() - interval '3 hours')"
check "$(Q -c "select count(*) from t.backfill_targets(false) e where e = 'implicit@seed.example.invalid'")" 1 'WITHOUT E2 (live v8): an implicitly enrolled row (source site-signup, no welcome yet) IS a marketing-welcome target: creating an account triggers the marketing welcome'
check "$(Q -c "select count(*) from t.backfill_targets(true) e where e = 'implicit@seed.example.invalid'")" 0 'WITH E2: an implicitly enrolled (source site-signup) row is not a marketing-welcome target'
check "$(Q -c "select count(*) from t.backfill_targets(false) e where e = 'a05@seed.example.invalid'")" 0 'an unsubscribed address is never a marketing-welcome target, with or without E2'

echo "== 6. outcome machine: sent, retry with limits, permanent, release, stale claim, bounce while waiting =="
UID_A=$(Q -c "select id from t.acc where label='a01_new_none'")
fin() { AS service_role - "select public.account_welcome_finish_v1('$1','$2',${3:-null},${4:-null})::text"; }
check "$(fin "$UID_A" sent 200 "'msg_a01'")" '{"ok": true, "status": "sent"}' 'a01: provider accepted -> sent'
check "$(Q -c "select status||'|'||provider_message_id||'|'||last_http from public.account_welcome_ledger where user_id='$UID_A'")" 'sent|msg_a01|200' 'ledger row sent, provider id kept'
check "$(Q -c "select count(*) from public.email_events where campaign='account_welcome' and event='sent' and email is null")" 1 'one count row logged in email_events (campaign account_welcome) with NO address'
check "$(fin "$UID_A" sent 200)" '{"ok": false, "reason": "not_claimed"}' 'a second outcome for a finished account is refused (not_claimed)'
check "$(fin "$UID_A" bogus)" '{"ok": false, "reason": "bad_outcome"}' 'an unknown outcome is refused'
check "$(Q -c "select count(*) from public.email_events where campaign='account_welcome' and event in ('sent','failed') and email is not null")" 0 'the greeting never writes an address into email_events'

UID_B=$(Q -c "select id from t.acc where label='a04_longstanding_sub'")
check "$(fin "$UID_B" transient 500)" '{"ok": true, "status": "retry"}' 'a04: first failure (HTTP 500) -> retry'
check "$(Q -c "select status||'|'||attempts||'|'||(next_attempt_at between now()+interval '29 minutes' and now()+interval '31 minutes')::text from public.account_welcome_ledger where user_id='$UID_B'")" 'retry|1|true' 'retry is due in 30 minutes, attempts stay at 1'
claim early 100; check "$(Q -c "select count(*) from t.res where batch='early' and o_user_id='$UID_B'")" 0 'not returned before it is due'
Q -c "update public.account_welcome_ledger set next_attempt_at = now() - interval '1 minute' where user_id='$UID_B'"
claim retry2 100; check "$(Q -c "select o_attempt from t.res where batch='retry2' and o_user_id='$UID_B'")" 2 'returned again once due, as attempt 2'
check "$(fin "$UID_B" transient 429)" '{"ok": true, "status": "retry"}' 'second failure (HTTP 429) -> retry'
check "$(Q -c "select (next_attempt_at between now()+interval '119 minutes' and now()+interval '121 minutes')::text from public.account_welcome_ledger where user_id='$UID_B'")" true 'the second retry is due in 2 hours'
Q -c "update public.account_welcome_ledger set next_attempt_at = now() - interval '1 minute' where user_id='$UID_B'"
claim retry3 100; check "$(Q -c "select o_attempt from t.res where batch='retry3' and o_user_id='$UID_B'")" 3 'returned as attempt 3'
check "$(fin "$UID_B" transient 503)" '{"ok": true, "status": "failed_final"}' 'third failure -> failed_final (a failing address is not retried forever)'
check "$(Q -c "select status||'|'||reason||'|'||attempts from public.account_welcome_ledger where user_id='$UID_B'")" 'failed_final|retries_exhausted|3' 'reason retries_exhausted, attempts 3'
for i in 1 2 3 4 5; do claim "loop$i" 100; Q -c "update public.account_welcome_ledger set next_attempt_at = now() - interval '1 day' where status='retry'" >/dev/null; done
check "$(Q -c "select count(*) from t.res where batch like 'loop%' and o_user_id='$UID_B'")" 0 'after failed_final nothing is ever returned for that account again (5 more cycles)'
check "$(Q -c "select max(attempts) from public.account_welcome_ledger")" 3 'no ledger row ever exceeds 3 attempts (also enforced by a check constraint)'
refused_as service_role 'account_welcome_ledger_attempts_chk' 'the 4th attempt is impossible even by a direct write' "update public.account_welcome_ledger set attempts = 4 where user_id='$UID_B'"

UID_C=$(Q -c "select id from t.acc where label='a05_unsubscribed'")
check "$(fin "$UID_C" permanent 422)" '{"ok": true, "status": "failed_final"}' 'a05: provider rejected the recipient (HTTP 422) -> failed_final at once'
check "$(Q -c "select reason from public.account_welcome_ledger where user_id='$UID_C'")" provider_rejected 'reason provider_rejected (never retried)'

UID_D=$(Q -c "select id from t.acc where label='a07_old_welcome'")
check "$(fin "$UID_D" release 403)" '{"ok": true, "status": "retry"}' 'a07: our provider credentials were refused (HTTP 403) -> released, not failed'
check "$(Q -c "select status||'|'||attempts||'|'||reason from public.account_welcome_ledger where user_id='$UID_D'")" 'retry|0|released_not_sent' 'release hands the attempt back (attempts 0): a configuration error burns nobody'
Q -c "update public.account_welcome_ledger set next_attempt_at = now() - interval '1 minute' where user_id='$UID_D'"
claim rel 100; check "$(Q -c "select o_attempt from t.res where batch='rel' and o_user_id='$UID_D'")" 1 'after the configuration is fixed it is attempt 1 again'
check "$(fin "$UID_D" sent 200 "'msg_a07'")" '{"ok": true, "status": "sent"}' 'and it is then sent'

UID_E=$(Q -c "select id from t.acc where label='a12_shared_first'")
Q -c "update public.account_welcome_ledger set claimed_at = now() - interval '31 minutes' where user_id='$UID_E'"
claim stale 100
check "$(Q -c "select status||'|'||reason from public.account_welcome_ledger where user_id='$UID_E'")" 'unknown|stale_claim' 'a claim nobody finished within 30 minutes is an UNKNOWN outcome'
check "$(Q -c "select count(*) from t.res where batch='stale' and o_user_id='$UID_E'")" 0 'an unknown outcome is NEVER sent again by this code (at-most-once)'
check "$(AS service_role - "select (public.account_welcome_status_v1()->>'unknown_needs_review')")" 1 'status shows 1 unknown row for a human to look at'

UID_F=$(Q -c "select id from t.acc where label='a15_mailpoet_longstanding'")
check "$(fin "$UID_F" transient 500)" '{"ok": true, "status": "retry"}' 'a15: first failure -> retry'
Q -c "insert into public.email_events (email, campaign, event) values ('a15@seed.example.invalid', 'account_welcome', 'bounced')"
Q -c "update public.account_welcome_ledger set next_attempt_at = now() - interval '1 minute' where user_id='$UID_F'"
claim bounced 100
check "$(Q -c "select status||'|'||reason from public.account_welcome_ledger where user_id='$UID_F'")" 'failed_final|address_suppressed' 'a bounce / complaint recorded while it waited ends the retries'
check "$(Q -c "select count(*) from t.res where batch='bounced' and o_user_id='$UID_F'")" 0 'and the bounced address is not returned'
Q -c "update public.account_welcome_ledger set status='claimed', attempts=1, reason=null, finished_at=null, next_attempt_at=null, created_at = now() - interval '21 hours', claimed_at=now() where user_id='$UID_F'"
check "$(fin "$UID_F" transient 500)" '{"ok": true, "status": "failed_final"}' 'a transient failure after 20 hours ends the retries (the provider idempotency window)'
check "$(Q -c "select reason from public.account_welcome_ledger where user_id='$UID_F'")" retry_window_closed 'reason retry_window_closed'

UID_G=$(Q -c "select id from t.acc where label='a04b_sub_never_welcomed'")
check "$(Q -c "select status from public.account_welcome_ledger where user_id='$UID_G'")" claimed 'a04b is still claimed (setup for the erasure test below)'

echo "== 7. 100 simultaneous attempts (pgbench, 100 clients, one database) =="
Q <<'SQL'
create table t.conc_results (o_user_id uuid, o_attempt int);
create table t.conc_finish (res text);
grant all on t.conc_results, t.conc_finish to service_role;
SQL
PGB() { "$PG_BIN/pgbench" -n -c 100 -j 4 -t "$1" -h "$TMP" -p "$PORT" -U postgres -f "$2" postgres 2>&1; }
# 7a. ONE eligible account, 100 clients claim at the same moment
Q -c "select t.mk('k001_single', 'k001@seed.example.invalid', '1 hour', '59 minutes')" >/dev/null
check "$(J "$(AS service_role - "select public.account_welcome_dry_run_v1()::text")" 'would_send_now')" 1 '7a setup: exactly one eligible account'
cat > "$TMP/claim.pgb" <<'EOF'
set role service_role;
insert into t.conc_results select o_user_id, o_attempt from public.account_welcome_claim_v1(5);
EOF
OUT=$(PGB 1 "$TMP/claim.pgb"); echo "$OUT" | grep -E "number of (clients|transactions actually processed)" | sed 's/^/     pgbench: /'
check "$(echo "$OUT" | grep -c 'processed: 100/100')" 1 '7a: all 100 clients completed with no error or deadlock'
K1=$(Q -c "select id from t.acc where label='k001_single'")
check "$(Q -c "select count(*) from t.conc_results where o_user_id='$K1'")" 1 '7a: the account was handed to exactly ONE of 100 simultaneous callers'
check "$(Q -c "select count(*) from public.account_welcome_ledger where user_id='$K1'")" 1 '7a: one ledger row'
check "$(Q -c "select count(*) from t.conc_results where o_user_id <> '$K1'")" 0 '7a: nobody else was handed anything'
# 7b. 100 simultaneous 'sent' outcomes for the same claimed account
cat > "$TMP/fin.pgb" <<EOF
set role service_role;
insert into t.conc_finish select public.account_welcome_finish_v1('$K1', 'sent', 200, 'msg_k1')::text;
EOF
EVB=$(Q -c "select count(*) from public.email_events where campaign='account_welcome' and event='sent'")
OUT=$(PGB 1 "$TMP/fin.pgb"); check "$(echo "$OUT" | grep -c 'processed: 100/100')" 1 '7b: all 100 clients completed'
check "$(Q -c "select count(*) from t.conc_finish where res like '%\"ok\": true%'")" 1 '7b: exactly one of 100 simultaneous outcomes took effect'
check "$(Q -c "select count(*) from t.conc_finish where res like '%not_claimed%'")" 99 '7b: the other 99 were refused (not_claimed)'
check "$(Q -c "select count(*) from public.email_events where campaign='account_welcome' and event='sent'")" "$((EVB+1))" '7b: exactly one count row was logged'
# 7c. one RETRY-due account, 100 clients
Q -c "select t.mk('k002_retry', 'k002@seed.example.invalid', '1 hour', '59 minutes')" >/dev/null
Q -c "truncate t.conc_results"; claim k2 5
K2=$(Q -c "select id from t.acc where label='k002_retry'"); fin "$K2" transient 500 >/dev/null
Q -c "update public.account_welcome_ledger set next_attempt_at = now() - interval '1 minute' where user_id='$K2'"
Q -c "truncate t.conc_results"; OUT=$(PGB 1 "$TMP/claim.pgb"); check "$(echo "$OUT" | grep -c 'processed: 100/100')" 1 '7c: all 100 clients completed'
check "$(Q -c "select count(*) from t.conc_results where o_user_id='$K2' and o_attempt=2")" 1 '7c: the due retry went to exactly ONE of 100 simultaneous callers, as attempt 2'
# 7d. 250 eligible accounts, 100 clients x 3 transactions each (limit 5)
Q -c "insert into auth.users (id, email, created_at, email_confirmed_at) select gen_random_uuid(), 'c'||g||'@seed.example.invalid', now()-interval '1 hour', now()-interval '59 minutes' from generate_series(1,250) g"
check "$(J "$(AS service_role - "select public.account_welcome_dry_run_v1()::text")" 'would_send_now')" 250 '7d setup: 250 eligible accounts'
Q -c "truncate t.conc_results"; OUT=$(PGB 3 "$TMP/claim.pgb"); check "$(echo "$OUT" | grep -c 'processed: 300/300')" 1 '7d: 300 concurrent transactions completed'
check "$(Q -c "select count(*) - count(distinct o_user_id) from t.conc_results")" 0 '7d: NO account was handed out twice'
for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 51; do
  AS service_role - "insert into t.conc_results select o_user_id, o_attempt from public.account_welcome_claim_v1(5)" >/dev/null; done
check "$(Q -c "select count(*) from t.conc_results r join auth.users u on u.id=r.o_user_id where u.email like 'c%@seed.example.invalid'")" 250 '7d: after draining sequentially every one of the 250 accounts was handed out exactly once'
check "$(Q -c "select count(*) - count(distinct o_user_id) from t.conc_results")" 0 '7d: still no duplicate across the whole run'
check "$(Q -c "select count(*) from public.account_welcome_ledger l join auth.users u on u.id=l.user_id where u.email like 'c%@seed.example.invalid' and l.status='claimed' and l.attempts=1")" 250 '7d: 250 ledger rows, one per account, each claimed once'

echo "== 8. erasure =="
check "$(Q -c "select count(*) from public.account_welcome_ledger where user_id='$UID_A'")" 1 'a01 has a ledger row (sent)'
# the statements delete_my_account runs at its step D, in its order: profiles, users, auth.users
Q -c "delete from public.profiles where user_id='$UID_A'; delete from public.users where id='$UID_A'; delete from auth.users where id='$UID_A';"
check "$(Q -c "select count(*) from public.account_welcome_ledger where user_id='$UID_A'")" 0 'ERASURE: the ledger row (and the address in it) is removed by the FK cascade when the account is deleted'
check "$(Q -c "select count(*) from public.account_welcome_ledger where email_norm='a01@seed.example.invalid'")" 0 'ERASURE: the address is nowhere in the ledger any more'
check "$(Q -c "select count(*) from public.email_events where campaign='account_welcome' and event in ('sent','failed') and email is not null")" 0 'ERASURE: the greeting never put the address into email_events, so there is nothing to erase there'
Q -c "delete from public.profiles where user_id='$UID_G'; delete from public.users where id='$UID_G'; delete from auth.users where id='$UID_G';"
check "$(fin "$UID_G" sent 200)" '{"ok": false, "reason": "not_claimed"}' 'ERASURE while a send is in flight: the late outcome is refused cleanly (no error, no orphan row)'
Q -c "select t.mk('a01_recreated', 'a01@seed.example.invalid', '1 hour', '59 minutes')" >/dev/null
claim again 5
check "$(Q -c "select count(*) from t.res r join t.acc a on a.id=r.o_user_id where batch='again' and a.label='a01_recreated'")" 1 'a NEW account created later with the same address (after erasure) is a new relationship: it gets its own one greeting'
check "$(Q -c "select count(*) from public.account_welcome_ledger l join auth.users u on u.id=l.user_id where lower(u.email)='a01@seed.example.invalid'")" 1 'and still exactly one ledger row for that address'
check "$(Q -c "select count(*) from public.subscribers where lower(email)='a05@seed.example.invalid' and not active and unsubscribed_at is not null")" 1 'the unsubscribed address is STILL unsubscribed after it received its one service greeting'

echo "== 9. W3 cron proposal against STUB cron/vault/net schemas (pg_cron is not installed here; this checks the SQL, the guards and the idempotence only) =="
Q <<'SQL'
create schema cron; create schema vault; create schema net;
create table cron.job (jobid bigint primary key generated always as identity, jobname text unique, schedule text, command text, active boolean not null default true);
create function cron.schedule(p_name text, p_sched text, p_cmd text) returns bigint language sql as $f$ insert into cron.job (jobname, schedule, command) values (p_name, p_sched, p_cmd) on conflict (jobname) do update set schedule=excluded.schedule, command=excluded.command returning jobid $f$;
create function cron.unschedule(p_id bigint) returns boolean language sql as $f$ with d as (delete from cron.job where jobid=p_id returning 1) select exists (select 1 from d) $f$;
create view vault.decrypted_secrets as select 'FB_ADMIN_KEY'::text as name, 'stub-not-a-secret'::text as decrypted_secret, now() as created_at;
insert into cron.job (jobid, jobname, schedule, command) overriding system value values
 (118, 'welcome-auto-new', '15 * * * *', ' with s as (select decrypted_secret as key from vault.decrypted_secrets where name=''FB_ADMIN_KEY'' order by created_at desc limit 1) select net.http_get(url:=''https://linswmnnkjxvweumprav.supabase.co/functions/v1/welcome-backfill?mode=send&since=2026-07-29'',headers:=jsonb_build_object(''x-fb-admin-key'',s.key),timeout_milliseconds:=55000) from s where nullif(s.key,'''') is not null; '),
 (120, 'reply-email-auto', '*/30 * * * *', ' with s as (select decrypted_secret as key from vault.decrypted_secrets where name=''FB_ADMIN_KEY'' order by created_at desc limit 1) select net.http_post(url:=''https://linswmnnkjxvweumprav.supabase.co/functions/v1/notify-reply-email?max=100'',headers:=jsonb_build_object(''Content-Type'',''application/json'',''x-fb-admin-key'',s.key),body:=''{}''::jsonb) from s where nullif(s.key,'''') is not null; ');
SQL
check "$(Q -c "select string_agg(md5(command), ',' order by jobid) from cron.job")" 'ff9ed0281882fb66753766e5f192e1c1,62764d11153dac3322433ef18e0a8595' 'the stub carries the two existing commands: their md5 equals production jobs 118 and 120'
F "$W3"
check "$(Q -c "select count(*) from cron.job where jobname='account-welcome-auto' and active and schedule='*/10 * * * *'")" 1 'W3: exactly one new job, every 10 minutes'
check "$(Q -c "select (command like '%notify-account-welcome?max=20%' and command like '%x-fb-admin-key%' and command like '%vault.decrypted_secrets%' and command not like '%dry=1%')::text from cron.job where jobname='account-welcome-auto'")" true 'W3: it posts to notify-account-welcome with the vault key header, like job 120'
F "$W3"
check "$(Q -c "select count(*) from cron.job where jobname='account-welcome-auto'")" 1 'W3 is idempotent: re-applying does not create a second job'
check "$(Q -c "select string_agg(md5(command), ',' order by jobid) from cron.job where jobid in (118,120)")" 'ff9ed0281882fb66753766e5f192e1c1,62764d11153dac3322433ef18e0a8595' 'W3 did not change jobs 118 and 120'
refused_file "$W1R" 'cron job account-welcome-auto still exists' 'W1 rollback refuses while the cron job exists'
F "$W3R"
check "$(Q -c "select count(*) from cron.job where jobname='account-welcome-auto'")" 0 'W3 rollback removes the job'
check "$(Q -c "select count(*) from cron.job")" 2 'W3 rollback left jobs 118 and 120 in place'
F "$W3R"
Q -c "update cron.job set command = command || ' ' where jobid = 120"
refused_file "$W3" 'cron job 120 reply-email-auto is not what this proposal was written against' 'W3 guard refuses when an existing job it is pinned to has changed'
Q -c "update cron.job set command = rtrim(command) || ' ' where jobid = 120"
Q -c "alter function public.account_welcome_claim_v1(integer) rename to x_hold"
refused_file "$W3" 'W1 is not applied' 'W3 guard refuses when W1 is not applied (claim RPC missing)'
Q -c "alter function public.x_hold(integer) rename to account_welcome_claim_v1"

echo "== 10. W1 rollback =="
refused_file "$W1R" 'the ledger holds' 'W1 rollback refuses to drop a ledger that has rows (the only proof that accounts were greeted)'
PGOPTIONS="-c sod.allow_ledger_drop=yes" "${PSQL[@]}" -qX -f "$W1R" >/dev/null
check "$(Q -c "select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like '%account_welcome%'")" 0 'W1 rollback: no function left'
check "$(Q -c "select to_regclass('public.account_welcome_ledger') is null")" t 'W1 rollback: table gone'
check "$(Q -c "select count(*) > 0 from public.email_events where campaign='account_welcome' and event='sent'")" t 'the count rows in email_events are history and stay (no address in them)'
check "$(Q -c "$SNAP")" "$BEFORE_W1" 'W1 ROLLBACK RESTORES THE ORIGINAL: functions, tables, indexes, grants, policies and triggers equal the snapshot taken before W1 (W2 still applied)'
F "$W1R"
check "$(Q -c "$SNAP")" "$BEFORE_W1" 'W1 rollback is idempotent'
check "$(Q -c "select md5(string_agg(s::text, '|' order by id)) from public.subscribers s where email not in ('a04b@seed.example.invalid','implicit@seed.example.invalid')")" "$SUBS_BEFORE" 'across the whole W1 life (claims, retries, erasure, rollback) the subscribers table was never changed (rows added by hand for the backfill model excluded)'
echo "== 11. W2 rolled back once more at the end: the original is back, byte for byte =="
F "$W2R"
check "$(Q -c "select md5(pg_get_functiondef('public.handle_new_user()'::regprocedure))")" 3d0ba2e342419e6e9d7054805325d33d 'handle_new_user is the production original again (def md5 = 3d0ba2e3...)'
check "$(Q -c "select md5(prosrc) from pg_proc where oid='public.handle_new_user()'::regprocedure")" 8cbc40e56e8d8ce9869f70e09535a7e5 'and its source md5 = 8cbc40e5...'

echo "== 12. edge sources against in-memory fakes (no network) =="
node "$HERE/test-edge-mock.mjs"
echo "ALL PASS ($pass SQL checks + the edge checks above)"
