#!/usr/bin/env bash
# test-db-proposals-realpg.sh (ZURIEL's isolated-test rule, 2.12.2026)
# Isolated test of C1, C2, C3 (spec guard), AC2 and their rollbacks, plus the notify-reply-email edit set, in a THROWAWAY local PostgreSQL 16.
# NOT production and never connects to Supabase: it builds its own roles (anon, authenticated, service_role), an auth.uid() stand-in driven by a
# settable GUC (request.jwt.claim.sub, exactly how Supabase resolves it), minimal tables that mirror production (columns, unique indexes, RLS, the
# production grants/policies as read 2.12.2026), and loads four production functions VERBATIM (test-fixtures/prod-originals-20261202.sql), asserting their
# md5 equals the production md5. Production is PostgreSQL 17.6; this runs on 16 (nothing 17-specific is used).
# Every API call below runs under SET ROLE anon|authenticated|service_role, so GRANT/REVOKE/RLS are really exercised.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}
PORT=54396
TMP=$(mktemp -d); chmod 755 "$TMP"
RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su "${PG_USER:-postgres}" -s /bin/bash -c); fi
as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
chown "${PG_USER:-postgres}" "$TMP" 2>/dev/null || true
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"
as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p $PORT -c listen_addresses=' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
PSQL=("$PG_BIN/psql" -h "$TMP" -p "$PORT" -U postgres -d postgres -v ON_ERROR_STOP=1)
Q() { "${PSQL[@]}" -qtAX "$@"; }
F() { "${PSQL[@]}" -qX -f "$1" >/dev/null; }
pass=0
check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
# run SQL as an API role: AS <role> <uid|-> <sql>
AS() { local role=$1 uid=$2 sql=$3; local a=(-c "set role $role"); if [ "$uid" != "-" ]; then a+=(-c "set request.jwt.claim.sub = '$uid'"); fi; "${PSQL[@]}" -qtAX "${a[@]}" -c "$sql"; }
# a statement the database must refuse, with the expected text in the error
refused_as() { local role=$1 uid=$2 pat=$3 name=$4 sql=$5; local out
  if out=$(AS "$role" "$uid" "$sql" 2>&1); then echo "FAIL $name (was not refused: $out)"; exit 1; fi
  if ! echo "$out" | grep -qi -- "$pat"; then echo "FAIL $name (refused, but not as expected: $out)"; exit 1; fi
  pass=$((pass+1)); echo "PASS $name"; echo "     db: $(echo "$out" | grep -m1 -o 'ERROR:.*' | cut -c1-170)"; }
refused_q() { local pat=$1 name=$2; shift 2; local out
  if out=$(Q "$@" 2>&1); then echo "FAIL $name (was not refused: $out)"; exit 1; fi
  if ! echo "$out" | grep -qi -- "$pat"; then echo "FAIL $name (refused, but not as expected: $out)"; exit 1; fi
  pass=$((pass+1)); echo "PASS $name"; echo "     db: $(echo "$out" | grep -m1 -o 'ERROR:.*' | cut -c1-170)"; }
refused_file() { local f=$1 pat=$2 name=$3 out
  if out=$("${PSQL[@]}" -qX -f "$f" 2>&1); then echo "FAIL $name (was not refused)"; exit 1; fi
  if ! echo "$out" | grep -qi -- "$pat"; then echo "FAIL $name (refused, but not as expected: $out)"; exit 1; fi
  pass=$((pass+1)); echo "PASS $name"; echo "     db: $(echo "$out" | grep -m1 -o 'ERROR:.*' | cut -c1-200)"; }
J() { Q -c "select (\$j\$$1\$j\$::jsonb) #>> '{$2}'"; }          # J '<json>' 'a,b'

A=a0000000-0000-4000-8000-000000000001   # alice  (email on file, topics, will link whatsapp and subscribe push)
B=a0000000-0000-4000-8000-000000000002   # bob    (email on file)
C=a0000000-0000-4000-8000-000000000003   # carol  (NO email on file)
D=a0000000-0000-4000-8000-000000000004   # admin
L=a0000000-0000-4000-8000-000000000005   # legacy: email saved before any ledger existed
R=a0000000-0000-4000-8000-000000000006   # revoker: grants then revokes, then a direct write puts email back in prefs
M=a0000000-0000-4000-8000-000000000007   # muted legacy
N=a0000000-0000-4000-8000-000000000008   # has prefs, no email channel
Z=a0000000-0000-4000-8000-000000000009   # erased account (FK cascade)
PHONE=972501234567

echo "== 0. scratch database: roles, auth stand-in, production-shaped tables, four verbatim production functions =="
Q <<'SQL'
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon') $$;
grant usage on schema auth, public to anon, authenticated, service_role;
grant execute on function auth.uid(), auth.role() to anon, authenticated, service_role;
-- Supabase default privileges: everything created in public is open to the three API roles until REVOKEd
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

create table public.users (id uuid primary key, email text, role text default 'member', display_name text);
create table public.notification_prefs (id uuid primary key default gen_random_uuid(), user_id uuid references public.users(id) on delete cascade, visitor_id text, email text,
  topics text[] not null default '{}', channels text[] not null default '{}', updated_at timestamptz not null default now(), created_at timestamptz not null default now(),
  intensity text not null default 'normal', muted_until timestamptz);
create unique index notification_prefs_user_uidx on public.notification_prefs (user_id);
create unique index notification_prefs_visitor_uidx on public.notification_prefs (visitor_id);
create table public.user_notifications (id uuid primary key default gen_random_uuid(), user_id uuid references public.users(id) on delete cascade, email text not null,
  kind text not null default 'general', title text not null, body text, link text, read_at timestamptz, created_at timestamptz not null default now(),
  source_topic text, source_ref text, channels_sent text[] not null default '{}', dedupe_key text);
create index user_notifications_user_idx on public.user_notifications (user_id, created_at desc);
create table public.push_subscriptions (id uuid primary key default gen_random_uuid(), user_id uuid, visitor_id text, endpoint text not null unique, p256dh text not null, auth text not null,
  topics text[] not null default '{}', user_agent text, created_at timestamptz not null default now(), last_seen timestamptz not null default now());
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
create table public.wa_account_links (id bigserial primary key, user_id uuid not null, phone text not null unique, verified_at timestamptz not null default now(),
  created_at timestamptz not null default now(), credited_msgs int not null default 0, welcomed_at timestamptz);
create table public.subscribers (id bigserial primary key, email text not null, name text, source text not null default 'site', active boolean not null default true,
  created_at timestamptz not null default now(), acquisition jsonb, unsubscribed_at timestamptz, token text default replace(gen_random_uuid()::text, '-', ''),
  email_purposes text[] not null default array['general'], opening_updates_consented_at timestamptz, site_updates_consented_at timestamptz);
create unique index subscribers_email_uniq on public.subscribers (lower(email));
create table public.bot_outbox (done_key text primary key, bot text not null, chat_id text not null, reply text not null, msg_in text, attempts int not null default 0,
  status text not null default 'pending', first_at timestamptz not null default now(), last_at timestamptz not null default now(), sent_msg_id text, payload jsonb not null default '{}');

-- production grants and policies as read 2.12.2026
alter table public.notification_prefs enable row level security;
alter table public.user_notifications enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.wa_account_links enable row level security;
alter table public.bot_outbox enable row level security;
revoke all on public.users, public.notification_prefs, public.user_notifications, public.push_subscriptions, public.wa_account_links, public.bot_outbox from anon, authenticated;
grant select, insert, update, delete on public.notification_prefs, public.push_subscriptions to authenticated;
grant select on public.user_notifications, public.wa_account_links to authenticated;
create policy np_auth_select on public.notification_prefs for select to authenticated using (user_id = auth.uid());
create policy np_auth_insert on public.notification_prefs for insert to authenticated with check (user_id = auth.uid());
create policy np_auth_update on public.notification_prefs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy np_auth_delete on public.notification_prefs for delete to authenticated using (user_id = auth.uid());
create policy ps_auth_select on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
create policy ps_auth_insert on public.push_subscriptions for insert to authenticated with check (user_id = auth.uid());
create policy un_owner_read on public.user_notifications for select to authenticated using (user_id = auth.uid());
create policy wa_links_owner_read on public.wa_account_links for select using (auth.uid() = user_id);
SQL
F "$HERE/test-fixtures/prod-originals-20261202.sql"
Q -c "create trigger trg_user_notification_wa_project after insert on public.user_notifications for each row execute function fn_user_notification_wa_project()"
check "$(Q -c "select md5(pg_get_functiondef('public.fn_user_notification_wa_project()'::regprocedure))")" 935373b5ec737523b9e45b7930687046 'fixture fn_user_notification_wa_project = production md5'
check "$(Q -c "select md5(pg_get_functiondef('public.push_subscription_upsert_v1(text,text,text,text[],text,text)'::regprocedure))")" 3ea7bc8be3266300e8f66b964f719b18 'fixture push_subscription_upsert_v1 = production md5'
check "$(Q -c "select md5(pg_get_functiondef('public.verify_wa_link_code(text,text)'::regprocedure))")" 2ca92dcc7aeef1d2b6fe99ca96fe8959 'fixture verify_wa_link_code = production md5'
check "$(Q -c "select md5(pg_get_functiondef('public.outbox_mark_system(text,text,text)'::regprocedure))")" 45c3bcec90e9e2c6bdf184a539a3d62d 'fixture outbox_mark_system = production md5'
check "$(Q -c "select pg_get_triggerdef(oid) from pg_trigger where tgname='trg_user_notification_wa_project'")" 'CREATE TRIGGER trg_user_notification_wa_project AFTER INSERT ON public.user_notifications FOR EACH ROW EXECUTE FUNCTION fn_user_notification_wa_project()' 'fixture trigger definition = production'

FP_FUNCS_SQL="select md5(
 coalesce((select string_agg(p.proname||'/'||md5(pg_get_functiondef(p.oid)), ';' order by p.proname) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('fn_user_notification_wa_project','push_subscription_upsert_v1','verify_wa_link_code','outbox_mark_system')),'')||'|'||
 coalesce((select string_agg(c.relname||':'||coalesce(c.relacl::text,'')||':'||c.relrowsecurity::text, ';' order by c.relname) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname in ('notification_prefs','user_notifications','push_subscriptions','wa_account_links','bot_outbox','users')),'')||'|'||
 coalesce((select string_agg(tablename||'/'||policyname||'/'||cmd||'/'||coalesce(qual,'')||'/'||coalesce(with_check,''), ';' order by tablename, policyname) from pg_policies where schemaname='public' and tablename in ('notification_prefs','user_notifications','push_subscriptions','wa_account_links')),''))"
FP_TRG_SQL="select md5(coalesce(string_agg(pg_get_triggerdef(oid), ';' order by tgname),'')) from pg_trigger where tgrelid='public.user_notifications'::regclass and not tgisinternal"
FP0=$(Q -c "$FP_FUNCS_SQL"); TR0=$(Q -c "$FP_TRG_SQL")
echo "     fingerprint of the original objects (functions, grants, RLS, policies): $FP0"
echo "     fingerprint of the original triggers on user_notifications:             $TR0"

Q <<SQL
insert into public.users(id,email,role,display_name) values
 ('$A','alice@example.test','member','alice'),('$B','bob@example.test','member','bob'),('$C',null,'member','carol'),('$D','admin@example.test','admin','admin'),
 ('$L','legacy@example.test','member','legacy'),('$R','revoker@example.test','member','revoker'),('$M','muted@example.test','member','muted'),
 ('$N','nochannel@example.test','member','nochannel'),('$Z','zed@example.test','member','zed');
insert into public.notification_prefs(user_id,topics,channels,muted_until) values
 ('$A','{topic:x,topic:y}','{}',null), ('$L','{topic:z}','{email}',null), ('$R','{}','{email}',null),
 ('$M','{}','{email}', now() + interval '1 day'), ('$N','{topic:q}','{}',null);
SQL

echo "== 1. ordering guards: C2 and AC2 refuse to run before C1 =="
refused_file "$HERE/C2-email-gate.sql" 'C1 (notification_channel_consent) is not applied' 'C2 refuses before C1'
refused_file "$HERE/AC2-admin-member-channel-evidence-v1.sql" 'C1 (notification_channel_consent) is not applied' 'AC2 refuses before C1'

echo "== 2. C1 md5 guard: a changed original is refused, then restored =="
Q -c "create or replace function public.fn_user_notification_wa_project() returns trigger language plpgsql security definer set search_path to 'public' as \$\$ begin return new; end \$\$"
refused_file "$HERE/C1-channel-consent.sql" 'wa_project() has md5 ' 'C1 refuses when fn_user_notification_wa_project was changed'
check "$(Q -c "select to_regclass('public.notification_channel_consent') is null")" t 'the refused C1 changed nothing (no ledger table)'
F "$HERE/test-fixtures/prod-originals-20261202.sql"
check "$(Q -c "$FP_FUNCS_SQL")" "$FP0" 'the original objects are back to the production fingerprint'

echo "== 3. C1 apply (twice: idempotent) =="
F "$HERE/C1-channel-consent.sql"
F "$HERE/C1-channel-consent.sql"
check "$(Q -c "select count(*) from pg_proc where proname in ('notification_channel_set_v1','notification_channel_state_v1','fn_notification_consent_append_only_v1')")" 3 'C1 applied twice: exactly one copy of each function'
check "$(Q -c "$FP_FUNCS_SQL")" "$FP0" 'C1 replaced no original object (functions, grants, RLS and policies unchanged)'

echo "== 4. C1 behaviour =="
R1=$(AS authenticated $A "select public.notification_channel_set_v1('email', true)")
check "$(J "$R1" ok)|$(J "$R1" channel)|$(J "$R1" on)|$(J "$R1" recorded)" 'true|email|true|true' 'grant email: ok, channel, on, recorded'
check "$([ -n "$(J "$R1" at)" ] && echo yes || echo no)" yes 'grant email returns the timestamp'
check "$(Q -c "select channels::text from public.notification_prefs where user_id='$A'")" '{email}' 'grant email: prefs.channels now has email'
check "$(Q -c "select topics::text from public.notification_prefs where user_id='$A'")" '{topic:x,topic:y}' 'grant email: topics untouched'
check "$(Q -c "select count(*)||'|'||min(action)||'|'||min(source) from public.notification_channel_consent where user_id='$A' and channel='email'")" '1|grant|personal-area' 'grant email: one consent row (grant, personal-area)'
R2=$(AS authenticated $A "select public.notification_channel_set_v1('email', true, 'settings-page')")
check "$(J "$R2" ok)|$(J "$R2" recorded)" 'true|false' 'granting again is a no-op: ok, nothing new recorded'
check "$(Q -c "select count(*) from public.notification_channel_consent where user_id='$A' and channel='email'")" 1 'still one consent row after the repeated grant'
check "$(J "$(AS authenticated $A "select public.notification_channel_set_v1('sms', true)")" reason)" bad_channel 'unknown channel refused'
check "$(J "$(AS authenticated $A "select public.notification_channel_set_v1('email', true, 'Free Text!!')")" reason)" bad_source 'free-text source refused'
check "$(J "$(AS authenticated $A "select public.notification_channel_set_v1('email', null)")" reason)" bad_value 'null on/off refused'
check "$(J "$(AS authenticated - "select public.notification_channel_set_v1('email', true)")" reason)" auth_required 'no auth.uid(): auth_required'
R3=$(AS authenticated $C "select public.notification_channel_set_v1('email', true)")
check "$(J "$R3" ok)|$(J "$R3" reason)" 'false|email_missing' 'email grant refused when the account has no email on file'
check "$(echo "$R3" | grep -c '@')" 0 'the refusal does not contain an address'
check "$(Q -c "select (select count(*) from public.notification_prefs where user_id='$C')||'|'||(select count(*) from public.notification_channel_consent where user_id='$C')")" '0|0' 'a refused grant creates neither a prefs row nor a consent row'

R4=$(AS authenticated $A "select public.notification_channel_set_v1('whatsapp', true)")
check "$(J "$R4" ok)|$(J "$R4" reason)" 'false|whatsapp_not_linked' 'whatsapp grant WITHOUT a verified link is refused'
check "$(Q -c "select channels::text from public.notification_prefs where user_id='$A'")" '{email}' 'the refused whatsapp grant changed nothing'
check "$(Q -c "select count(*) from public.notification_channel_consent where user_id='$A' and channel='whatsapp'")" 0 'the refused whatsapp grant wrote no consent row'
Q -c "insert into public.wa_account_links(user_id,phone) values ('$A','$PHONE')"
R5=$(AS authenticated $A "select public.notification_channel_set_v1('whatsapp', true)")
check "$(J "$R5" ok)|$(J "$R5" on)" 'true|true' 'whatsapp grant WITH a verified link is accepted'
check "$(Q -c "select channels::text from public.notification_prefs where user_id='$A'")" '{email,whatsapp}' 'prefs.channels = email + whatsapp'

# the EXISTING projection honours the preference (production trigger, verbatim)
T1=$(Q -c "insert into public.user_notifications(user_id,email,kind,title,body) values ('$A','alice@example.test','general','T1','first') returning id")
check "$(Q -c "select count(*) from public.bot_outbox where done_key='un-wa:$T1' and status='pending'")" 1 'consented: the existing projection queues the whatsapp message (T1)'
T1B=$(Q -c "insert into public.user_notifications(user_id,email,kind,title,body) values ('$A','alice@example.test','general','T1b','second') returning id")
Q -c "update public.bot_outbox set status='sending', attempts=1 where done_key='un-wa:$T1B'"       # an in-flight row: the drain already claimed it
R6=$(AS authenticated $A "select public.notification_channel_set_v1('whatsapp', false)")
check "$(J "$R6" ok)|$(J "$R6" on)|$(J "$R6" cancelled_queued)" 'true|false|1' 'whatsapp revoke: ok, off, exactly the 1 still-pending queued message cancelled'
check "$(Q -c "select channels::text from public.notification_prefs where user_id='$A'")" '{email}' 'revoke: whatsapp removed from prefs.channels immediately'
check "$(Q -c "select status||'|'||(payload->>'cancelled') from public.bot_outbox where done_key='un-wa:$T1'")" 'expired|consent_revoke' 'revoke: the queued T1 projection is expired (never claimed by the drain)'
check "$(Q -c "select status from public.bot_outbox where done_key='un-wa:$T1B'")" sending 'revoke: an in-flight (sending) row is NOT touched (it cannot be recalled)'
T2=$(Q -c "insert into public.user_notifications(user_id,email,kind,title,body) values ('$A','alice@example.test','general','T2','third') returning id")
check "$(Q -c "select count(*) from public.bot_outbox where done_key='un-wa:$T2'")" 0 'after revoke the existing projection inserts NOTHING for a new notification (T2)'
check "$(Q -c "select count(*) from public.bot_outbox where done_key like 'un-wa:%'")" 2 'only the two pre-revoke rows exist in the outbox'
check "$(Q -c "select (action||'|'||source) from public.notification_channel_consent where user_id='$A' and channel='whatsapp' order by id desc limit 1")" 'revoke|personal-area' 'revoke recorded in the ledger'
# the in-flight row completes through the ORIGINAL outbox_mark_system (service role): the send is recorded in channels_sent
check "$(AS service_role - "select public.outbox_mark_system('un-wa:$T1B','sent','wamsg-1')")" sent 'the in-flight row is marked sent by the original outbox_mark_system'
check "$(Q -c "select channels_sent::text from public.user_notifications where id='$T1B'")" '{whatsapp}' 'channels_sent records whatsapp for that send (tier 2 evidence)'

R7=$(AS authenticated $A "select public.notification_channel_set_v1('push', true)")
check "$(J "$R7" ok)|$(J "$R7" reason)" 'false|push_not_subscribed' 'push grant WITHOUT a subscription is refused'
AS authenticated $A "select public.push_subscription_upsert_v1('https://push.example.test/ep-a','k256','kauth')" >/dev/null
check "$(J "$(AS authenticated $A "select public.notification_channel_set_v1('push', true)")" ok)" true 'push grant WITH a subscription (written by the real push_subscription_upsert_v1) is accepted'

# (C2 v2) a member's "no" is recorded once as an explicit revoke even for a channel that was never on (it ends a service-continuity decision that has no prefs entry); a second "no" records nothing; a legacy channel is confirmed in the ledger on the first explicit grant
R8=$(AS authenticated $N "select public.notification_channel_set_v1('push', false)")
check "$(J "$R8" ok)|$(J "$R8" recorded)" 'true|true' 'revoking a channel that was never on: ok, recorded once as the member own explicit no'
R8b=$(AS authenticated $N "select public.notification_channel_set_v1('push', false)")
check "$(J "$R8b" ok)|$(J "$R8b" recorded)" 'true|false' 'a second no on the same channel records nothing'
check "$(J "$(AS authenticated $B "select public.notification_channel_set_v1('email', true, 'settings-page')")" ok)" true 'B grants email (B had no prefs row: it is created)'
check "$(Q -c "select topics::text||'|'||channels::text from public.notification_prefs where user_id='$B'")" '{}|{email}' 'B: prefs row created with EMPTY topics and email only'
check "$(J "$(AS authenticated $R "select public.notification_channel_set_v1('email', true)")" recorded)" true 'a legacy channel (saved before the ledger) is confirmed in the ledger by an explicit grant'
check "$(J "$(AS authenticated $R "select public.notification_channel_set_v1('email', false)")" recorded)" true 'R revokes email'
Q -c "update public.notification_prefs set channels='{email}' where user_id='$R'"       # a DIRECT write puts it back (the current client does this): the ledger still says revoke

echo "== 5. isolation between members and API roles =="
check "$(AS authenticated $B "select count(*) from public.notification_channel_consent")" 1 'B sees only his own ledger row, not A''s (RLS)'
check "$(AS authenticated $A "select count(*) from public.notification_channel_consent where user_id='$A'")" 4 'A sees her own four rows'
refused_as authenticated $B 'permission denied' 'B cannot INSERT into the ledger' "insert into public.notification_channel_consent(user_id,channel,action) values ('$A','email','revoke')"
refused_as authenticated $B 'permission denied' 'B cannot UPDATE the ledger' "update public.notification_channel_consent set action='revoke' where user_id='$A'"
refused_as authenticated $B 'permission denied' 'B cannot DELETE from the ledger' "delete from public.notification_channel_consent where user_id='$A'"
AS authenticated $B "update public.notification_prefs set channels='{}' where user_id='$A'" >/dev/null
check "$(Q -c "select channels::text from public.notification_prefs where user_id='$A'")" '{email,push}' 'B''s direct UPDATE of A''s prefs touched 0 rows (existing RLS), A unchanged'
check "$(J "$(AS authenticated $B "select public.notification_channel_state_v1()")" channels,email,preferred)" true 'B''s state shows B''s own email preference'
check "$(J "$(AS authenticated $B "select public.notification_channel_state_v1()")" channels,whatsapp,preferred)" false 'B''s state does not show A''s whatsapp history'
refused_as anon - 'permission denied for function' 'anon cannot execute notification_channel_set_v1' "select public.notification_channel_set_v1('email', true)"
refused_as anon - 'permission denied for function' 'anon cannot execute notification_channel_state_v1' "select public.notification_channel_state_v1()"
refused_as anon - 'permission denied for table' 'anon cannot read the ledger' "select * from public.notification_channel_consent"
refused_as service_role - 'permission denied for function' 'service_role cannot call the member RPCs either' "select public.notification_channel_state_v1()"
refused_q 'append-only' 'even the table owner cannot UPDATE a ledger row' -c "update public.notification_channel_consent set action='grant' where user_id='$A'"
refused_q 'append-only' 'even the table owner cannot DELETE a ledger row directly' -c "delete from public.notification_channel_consent where user_id='$A'"
refused_q 'append-only' 'even the table owner cannot DELETE the whole ledger' -c "delete from public.notification_channel_consent"
# erasure: deleting the account cascades the member's ledger rows (allowed because the delete is fired by the FK trigger)
check "$(J "$(AS authenticated $Z "select public.notification_channel_set_v1('email', true)")" ok)" true 'Z grants email'
check "$(Q -c "select count(*) from public.notification_channel_consent where user_id='$Z'")" 1 'Z has one ledger row'
Q -c "delete from public.users where id='$Z'"
check "$(Q -c "select count(*) from public.notification_channel_consent where user_id='$Z'")" 0 'account erasure (delete from users) cascades the ledger rows: the append-only trigger lets the FK cascade through'

echo "== 6. notification_channel_state_v1: own counts, no contact data =="
Q -c "update public.user_notifications set channels_sent = channels_sent || array['email'], created_at = now() - interval '2 days' where id='$T1'"
ST=$(AS authenticated $A "select public.notification_channel_state_v1()")
check "$(J "$ST" ok)|$(J "$ST" muted)" 'true|false' 'state: ok, not muted'
check "$(J "$ST" channels,email,preferred)|$(J "$ST" channels,email,consent_last,action)|$(J "$ST" channels,email,sent_30d)" 'true|grant|1' 'state email: preferred, last consent grant, 1 send recorded in 30 days'
check "$(J "$ST" channels,whatsapp,preferred)|$(J "$ST" channels,whatsapp,consent_last,action)|$(J "$ST" channels,whatsapp,sent_30d)" 'false|revoke|1' 'state whatsapp: not preferred, last consent revoke, 1 recorded send'
check "$(J "$ST" channels,push,preferred)|$(J "$ST" channels,push,sent_30d)|$(J "$ST" push,subscriptions)" 'true|0|1' 'state push: preferred, no send, 1 subscription'
check "$(J "$ST" whatsapp,linked)|$(J "$ST" email,on_file)" 'true|true' 'state: whatsapp linked, email on file (booleans only)'
check "$(Q -c "select (\$j\$$ST\$j\$::jsonb #> '{channels,email,delivered_proof}') = 'null'::jsonb and (\$j\$$ST\$j\$::jsonb #> '{channels,push,delivered_proof}') = 'null'::jsonb and (\$j\$$ST\$j\$::jsonb #> '{channels,whatsapp,delivered_proof}') = 'null'::jsonb")" t 'state: delivered_proof is JSON null for every channel'
check "$(J "$ST" in_app,total_30d)|$(J "$ST" in_app,unread)" '3|3' 'state in_app: 3 notifications in 30 days (T1 is 2 days old), 3 unread'
check "$(echo "$ST" | grep -ci 'alice@example\|972501234567\|push.example.test\|k256\|kauth')" 0 'state contains no email, phone, endpoint or key'

echo "== 7. C2 email gate =="
Q -c "create trigger trg_dummy after update on public.user_notifications for each row execute function public.fn_user_notification_wa_project()"
refused_file "$HERE/C2-email-gate.sql" 'unexpected trigger set' 'C2 refuses when an unknown trigger exists on user_notifications'
Q -c "drop trigger trg_dummy on public.user_notifications"
F "$HERE/C2-email-gate.sql"; F "$HERE/C2-email-gate.sql"
check "$(Q -c "select string_agg(tgname, ',' order by tgname) from pg_trigger where tgrelid='public.user_notifications'::regclass and not tgisinternal")" 'trg_user_notification_email_gate_v1,trg_user_notification_wa_project' 'C2 applied twice: one gate trigger next to the whatsapp projection'
# one 'reply' notification per case
mk() { Q -c "insert into public.user_notifications(user_id,email,kind,title,body,created_at) values ('$1',(select coalesce(email,'x@example.test') from public.users where id='$1'),'reply','$2','body',$3) returning id"; }
GA=$(Q -c "select min(created_at) from public.notification_channel_consent where user_id='$A' and channel='email' and action='grant'")
nA_before=$(mk $A 'A before grant' "'$GA'::timestamptz - interval '1 hour'")
nA_after=$(mk $A 'A after grant' "now()")
nB=$(mk $B 'B after grant' "now()")
nL=$(mk $L 'legacy' "now()")
nR=$(mk $R 'revoked, direct re-add' "now()")
nM=$(mk $M 'muted' "now()")
nN=$(mk $N 'no email channel' "now()")
nC=$(mk $C 'no prefs row' "now()")
claim() { AS service_role - "update public.user_notifications set channels_sent = array_append(channels_sent,'email') where id='$1' and not ('email' = any(channels_sent)) returning id"; }
check "$(claim $nA_after)" "$nA_after" 'claim (what notify-reply-email does): A after her grant -> allowed, email recorded in channels_sent'
check "$(claim $nB)" "$nB" 'claim: B after his grant -> allowed'
check "$(claim $nL)" "" 'claim: legacy member (email saved in prefs, NO ledger row) -> BLOCKED (v2: an old preference alone is not consent)'
check "$(claim $nA_before)" "" 'claim: a notification OLDER than A''s grant -> blocked (consent is prospective)'
check "$(claim $nR)" "" 'claim: ledger says revoke although prefs got email back by a direct write -> blocked'
check "$(claim $nM)" "" 'claim: muted member -> blocked'
check "$(claim $nN)" "" 'claim: member without the email channel -> blocked'
check "$(claim $nC)" "" 'claim: member with no prefs row -> blocked'
check "$(Q -c "select count(*) from public.user_notifications where id in ('$nA_before','$nR','$nM','$nN','$nC','$nL') and 'email' = any(channels_sent)")" 0 'blocked rows have no email in channels_sent (nothing recorded as sent)'
check "$(AS service_role - "update public.user_notifications set channels_sent = array['in_app'] where id='$nA_after' returning id")" "$nA_after" 'the revert PATCH (failed send) is not blocked'
check "$(claim $nA_after)" "$nA_after" 'the claim works again after the revert'
check "$(AS service_role - "update public.user_notifications set channels_sent = array_append(channels_sent,'whatsapp') where id='$nN' returning id")" "$nN" 'recording whatsapp (outbox_mark_system path) for an un-consented email member is NOT affected'
check "$(Q -c "select count(*) from public.user_notifications where id='$nN' and channels_sent = array['whatsapp']")" 1 'that row now records whatsapp only'
TG=$(AS service_role - "select string_agg(n.title, '|' order by n.title) from public.notification_email_targets_v1(100) t join public.user_notifications n on n.id=t.id")
check "$TG" '' 'targets RPC: every eligible row was already claimed above, so none are left'
Q -c "update public.user_notifications set channels_sent = array['in_app'] where id in ('$nA_after','$nB','$nL')"
TG=$(AS service_role - "select string_agg(n.title, '|' order by n.title) from public.notification_email_targets_v1(100) t join public.user_notifications n on n.id=t.id")
check "$TG" 'A after grant|B after grant' 'targets RPC: exactly the two allowed rows (not before-grant, revoked, muted, no-channel, no-prefs, nor the legacy member with no ledger row)'
check "$(AS service_role - "select count(*) from public.notification_email_targets_v1(1)")" 1 'targets RPC honours the limit'
refused_as authenticated $A 'permission denied for function' 'authenticated cannot call notification_email_targets_v1' "select * from public.notification_email_targets_v1(10)"
refused_as anon - 'permission denied for function' 'anon cannot call notification_email_targets_v1' "select * from public.notification_email_targets_v1(10)"
refused_as service_role - 'permission denied for function' 'not even service_role can call the helper directly' "select public.fn_notification_channel_allowed_v1('$A','email',null)"
check "$(Q -c "select public.fn_notification_channel_allowed_v1('$A','email',now())")" t 'helper (owner): A / email allowed now'
check "$(Q -c "select public.fn_notification_channel_allowed_v1('$A','whatsapp',now())")" f 'helper (owner): A / whatsapp not allowed (revoked)'
check "$(Q -c "select public.fn_notification_channel_allowed_v1(null,'email',now())")" f 'helper (owner): null user is never allowed'
# a revoke after a claim-ready row: revoke makes the very next claim fail
check "$(J "$(AS authenticated $B "select public.notification_channel_set_v1('email', false)")" ok)" true 'B revokes email'
nB2=$(mk $B 'B after revoke' "now()")
check "$(claim $nB2)" "" 'claim: B right after his revoke -> blocked at once'
check "$(J "$(AS authenticated $B "select public.notification_channel_set_v1('email', true)")" ok)" true 'B grants email again'
check "$(claim $nB2)" "" 'claim: a notification created while B was revoked stays blocked after he grants again (prospective)'
nB3=$(mk $B 'B after regrant' "now()")
check "$(claim $nB3)" "$nB3" 'claim: a notification created after the new grant is allowed'

echo "== 8. AC2 admin evidence =="
F "$HERE/AC2-admin-member-channel-evidence-v1.sql"; F "$HERE/AC2-admin-member-channel-evidence-v1.sql"
check "$(Q -c "select count(*) from pg_proc where proname='admin_member_channel_evidence_v1'")" 1 'AC2 applied twice: one function'
refused_as authenticated $A 'admin only' 'AC2 refuses a non-admin member' "select public.admin_member_channel_evidence_v1()"
refused_as anon - 'permission denied for function' 'AC2 refuses anon' "select public.admin_member_channel_evidence_v1()"
refused_as service_role - 'permission denied for function' 'AC2 refuses service_role (admin JWT only, as admin_wa_candidates)' "select public.admin_member_channel_evidence_v1()"
EV=$(AS authenticated $D "select public.admin_member_channel_evidence_v1()")
check "$(J "$EV" ok)|$(J "$EV" contract)" 'true|admin_member_channel_evidence_v1' 'AC2 returns the evidence for an admin'
check "$(J "$EV" channels,email,preference_saved,members)|$(J "$EV" channels,email,preference_saved,ledger_last_action_grant)|$(J "$EV" channels,email,preference_saved,legacy_without_consent_row)|$(J "$EV" channels,email,preference_saved,ledger_revoked_but_still_saved)" '5|2|2|1' 'tier 1 email: 5 saved = 2 ledger-granted (A,B) + 2 legacy with no ledger row (L,M) + 1 revoked-but-still-saved by a direct write (R)'
check "$(J "$EV" channels,email,send_recorded,notifications_30d)|$(J "$EV" channels,email,send_recorded,recipients_30d)|$(J "$EV" channels,email,send_recorded,recipients_without_preference_now)" '2|2|0' 'tier 2 email: 2 sends recorded, 2 recipients, none without a preference now'
check "$(J "$EV" channels,email,waiting_reply_notifications,eligible_by_preference)|$(J "$EV" channels,email,waiting_reply_notifications,no_preference)" '6|3' 'email queue: 6 waiting rows by preference (the stricter C2 gate may hold some), 3 with no preference'
check "$(J "$EV" channels,whatsapp,preference_saved,members)|$(J "$EV" channels,whatsapp,send_recorded,notifications_30d)|$(J "$EV" channels,whatsapp,send_recorded,recipients_without_preference_now)" '0|2|2' 'whatsapp: nobody prefers it now, yet 2 sends are recorded (A: the in-flight row; N: a row marked by the outbox path), to 2 members who do not prefer it: tier 1 and tier 2 are separate facts'
check "$(J "$EV" channels,whatsapp,linked_members)|$(J "$EV" channels,whatsapp,preferred_and_linked)|$(J "$EV" channels,whatsapp,cancelled_on_revoke_30d)|$(J "$EV" channels,whatsapp,queue_30d_by_status,expired)|$(J "$EV" channels,whatsapp,queue_30d_by_status,sent)" '1|0|1|1|1' 'whatsapp: 1 linked, queue by status (1 expired by revoke, 1 sent), 1 cancelled on revoke'
check "$(J "$EV" channels,push,preference_saved,members)|$(J "$EV" channels,push,send_recorded,notifications_30d)|$(J "$EV" channels,push,subscriptions,member_rows)|$(J "$EV" channels,push,subscriptions,visitor_rows)" '1|0|1|0' 'push: 1 preference, 0 sends, 1 member subscription, 0 visitor subscriptions'
check "$(J "$EV" channels,push,member_event_sender | cut -c1-4)" NONE 'push: the evidence says there is no member-event sender'
check "$(Q -c "select bool_and((\$j\$$EV\$j\$::jsonb #> array['channels',c,'delivery_confirmed','count']) = 'null'::jsonb) from unnest(array['email','push','whatsapp']) c")" t 'tier 3: delivery_confirmed.count is JSON null for every channel'
check "$(J "$EV" consent_ledger_30d,grant:email)|$(J "$EV" consent_ledger_30d,revoke:email)|$(J "$EV" consent_ledger_30d,grant:whatsapp)|$(J "$EV" consent_ledger_30d,revoke:whatsapp)|$(J "$EV" consent_ledger_30d,grant:push)" '4|2|1|1|1' 'consent ledger 30 days counts'
check "$(J "$EV" members,accounts)|$(J "$EV" members,with_prefs_row)|$(J "$EV" members,muted_now)" '8|6|1' 'members: 8 accounts (Z was erased), 6 prefs rows, 1 muted'
check "$(echo "$EV" | grep -ci '@\|a0000000-0000-4000\|972501234567\|push.example.test\|alice\|k256')" 0 'AC2 result contains no email, user id, phone, endpoint or name: aggregates only'
check "$(Q -c "select (\$j\$$EV\$j\$::jsonb->'channels'->'email'->'send_recorded'->>'last_recorded_at') is not null")" t 'AC2 gives the time of the last recorded send'

echo "== 9. C3 is SPEC ONLY =="
refused_file "$HERE/C3-push-projection.sql" 'SPEC ONLY' 'C3 as written refuses to run'
check "$(Q -c "select to_regprocedure('public.notification_push_targets_v1(integer)') is null")" t 'the refused C3 created nothing'
sed '/-- SPEC-ONLY-GUARD-BEGIN/,/-- SPEC-ONLY-GUARD-END/d' "$HERE/C3-push-projection.sql" > "$TMP/c3-draft.sql"
check "$(grep -c 'SPEC ONLY and must not be applied' "$TMP/c3-draft.sql")" 0 'draft check: the guard block was stripped (test copy only)'
F "$TMP/c3-draft.sql"
nP=$(Q -c "insert into public.user_notifications(user_id,email,kind,title,body) values ('$A','alice@example.test','dm','new private message','SECRET BODY') returning id")
check "$(AS service_role - "select count(*)||'|'||(count(*) filter (where body is null and kind='dm'))||'|'||(count(*) filter (where kind='reply' and body='body')) from public.notification_push_targets_v1(50)")" '2|1|1' 'draft: exactly two push targets, both A (push allowed + subscribed + created AFTER her push grant; older rows are held); the DM body is withheld'
check "$(AS service_role - "select count(*) from public.notification_push_subscriptions_v1('$A')")" 1 'draft: the member''s own subscription only'
check "$(AS service_role - "select public.notification_push_claim_v1('$nP')")" t 'draft: claim records push'
check "$(AS service_role - "select public.notification_push_claim_v1('$nP')")" f 'draft: a second claim is refused (at-most-once)'
check "$(AS service_role - "select count(*) from public.notification_push_targets_v1(50)")" 1 'draft: one target left after the claim'
check "$(AS service_role - "select public.notification_push_claim_v1('$nA_after')")" t 'draft: claim the other one'
check "$(AS service_role - "select count(*) from public.notification_push_targets_v1(50)")" 0 'draft: nothing left to push'
refused_as authenticated $A 'permission denied for function' 'draft: members cannot call the push targets' "select * from public.notification_push_targets_v1(5)"
Q -c "drop function public.notification_push_targets_v1(integer), public.notification_push_subscriptions_v1(uuid), public.notification_push_claim_v1(uuid), public.notification_push_release_v1(uuid)"

echo "== 9b. C2 v2 + C2b: explicit consent and an operator continuity decision are kept apart; continuity for the members served today; the member's own no; sending truth =="
LA1=a0000000-0000-4000-8000-000000000201; LA2=a0000000-0000-4000-8000-000000000202; LA3=a0000000-0000-4000-8000-000000000203
MB1=a0000000-0000-4000-8000-000000000211; MB2=a0000000-0000-4000-8000-000000000212
MC1=a0000000-0000-4000-8000-000000000221; MC2=a0000000-0000-4000-8000-000000000222; MC3=a0000000-0000-4000-8000-000000000223; MC4=a0000000-0000-4000-8000-000000000224
MD1=a0000000-0000-4000-8000-000000000231; MF1=a0000000-0000-4000-8000-000000000241
MN1=a0000000-0000-4000-8000-000000000251; MN2=a0000000-0000-4000-8000-000000000252; MN3=a0000000-0000-4000-8000-000000000253
Q <<SQL
insert into public.users(id,email,role,display_name) values
 ('$LA1','la1@example.test','member','la1'),('$LA2','la2@example.test','member','la2'),('$LA3','la3@example.test','member','la3'),
 ('$MB1','mb1@example.test','member','mb1'),('$MB2','mb2@example.test','member','mb2'),
 ('$MC1','mc1@example.test','member','mc1'),('$MC2','mc2@example.test','member','mc2'),('$MC3','mc3@example.test','member','mc3'),('$MC4','mc4@example.test','member','mc4'),
 ('$MD1','md1@example.test','member','md1'),('$MN1','mn1@example.test','member','mn1'),('$MN2','mn2@example.test','member','mn2'),('$MN3',null,'member','mn3');
insert into public.notification_prefs(user_id,topics,channels,updated_at) values
 ('$LA1','{}','{email}', now() - interval '20 days'), ('$LA2','{}','{email,push}', now() - interval '40 days'), ('$LA3','{}','{email}', now() - interval '5 days'),
 ('$MB1','{topic:t}','{}', now() - interval '30 days'), ('$MC1','{}','{}', now() - interval '30 days');
insert into public.subscribers(email,source,active,unsubscribed_at) values
 ('mb1@example.test','mailpoet-import',true,null),('mb2@example.test','mailpoet-import',true,null),
 ('mc1@example.test','site-signup',true,null),('mc2@example.test','site-signup',true,null),('mc3@example.test','site-signup',true,null),('mc4@example.test','site-signup',true,null),
 ('md1@example.test','mailpoet-import',false,null),('mn2@example.test','site-signup',true,null);
insert into public.user_notifications(user_id,email,kind,title,body,channels_sent,created_at)
 select u, (select coalesce(email,'x@example.test') from public.users where id=u), 'reply', 'served earlier', 'b', array['in_app','email'], now() - interval '10 days'
   from unnest(array['$LA1','$LA2','$LA3','$MB1','$MB2','$MC1','$MC2','$MC3','$MC4','$MD1','$MN1','$MN3']::uuid[]) u;
insert into public.user_notifications(user_id,email,kind,title,body,channels_sent,created_at) values
 ('$MN2','mn2@example.test','reply','served long ago','b',array['in_app','email'], now() - interval '120 days');
-- N1 already made a choice in the new mechanism: C2b must never overwrite it
insert into public.notification_prefs(user_id,topics,channels) values ('$MN1','{}','{email}');
insert into public.notification_channel_consent(user_id,channel,action,source) values ('$MN1','email','grant','personal-area');
SQL
DR=$("${PSQL[@]}" -qtAX -f "$HERE/C2b-legacy-consent-dry-run.sql" | cut -d'|' -f1,2 | tr '\n' ' ')
check "$DR" 'A|5 B|2 C|4 D|1 ' 'C2b dry run (read only): B=2 C=4 held D=1 as designed; A=5 = the 3 members with a saved choice + 2 who already have a ledger row (N1, bob), which only the real file can exclude'
check "$(echo "$("${PSQL[@]}" -qtAX -f "$HERE/C2b-legacy-consent-dry-run.sql")" | grep -ci '@\|a0000000')" 0 'the dry run prints counts only: no id, no email'

# 1. C2 v2 alone cuts them off: that is why C2b is one approval window with it
nLA1=$(mk $LA1 'LA1 pending before import' "now()"); nMB1=$(mk $MB1 'MB1 pending before import' "now()"); nMC1=$(mk $MC1 'MC1 pending before import' "now()")
check "$(claim $nLA1)|$(claim $nMB1)|$(claim $nMC1)" "||" 'before C2b: members served today (class A, B, C) are blocked by C2 v2 alone: a preference or a subscription is neither explicit consent nor a decision'
# 2. a count that differs from the approved one writes nothing
Q <<SQL
insert into public.users(id,email,role,display_name) values ('$MF1','mf1@example.test','member','mf1');
insert into public.subscribers(email,source,active,unsubscribed_at) values ('mf1@example.test','site-signup',true, now());
insert into public.user_notifications(user_id,email,kind,title,body,channels_sent,created_at) values ('$MF1','mf1@example.test','reply','served earlier','b',array['in_app','email'], now() - interval '3 days');
SQL
refused_file "$HERE/C2b-legacy-consent-import.sql" 'live counts' 'C2b refuses when the live counts differ from the approved ones (an unsubscribed member appeared: F=1)'
check "$(Q -c "select count(*) from public.notification_continuity_decision")" 0 'the refused C2b wrote nothing'
Q -c "delete from public.user_notifications where user_id='$MF1'"
# 3. apply, twice
FPDATA="$(Q -c "select md5(string_agg(p::text, '|' order by id)) from public.notification_prefs p")|$(Q -c "select md5(string_agg(s::text, '|' order by id)) from public.subscribers s")|$(Q -c "select md5(string_agg(n::text, '|' order by id)) from public.user_notifications n")|$(Q -c "select md5(string_agg(k::text, '|' order by id)) from public.notification_channel_consent k")"
F "$HERE/C2b-legacy-consent-import.sql"
check "$(Q -c "select string_agg(basis||'/'||reason||'='||n, ',' order by basis, reason) from (select basis, reason, count(*) n from public.notification_continuity_decision where action='decide' group by 1,2) s")" 'member_saved_choice/prefs-email=3,service_continuity/mailpoet-active=2,service_continuity/signup-account=4' 'C2b applied: 3 saved-choice + 2 mailpoet + 4 account-subscription continuity decisions, nothing else'
F "$HERE/C2b-legacy-consent-import.sql"
check "$(Q -c "select count(*) from public.notification_continuity_decision")" 9 'C2b applied a second time: no new rows (idempotent)'
check "$(Q -c "select count(*) from public.notification_continuity_decision where user_id in ('$MD1','$MF1','$MN1','$MN2','$MN3')")" 0 'held or excluded members got no decision: D (inactive), F (unsubscribed), N1 (own choice), N2 (not served in 90 days), N3 (no email)'
check "$(Q -c "select (c.created_at = p.updated_at)::text from public.notification_continuity_decision c join public.notification_prefs p using (user_id) where c.user_id='$LA1'")" true 'class A decision is dated at the member own preference time, not at the import'
check "$(Q -c "select md5(string_agg(p::text, '|' order by id)) from public.notification_prefs p")|$(Q -c "select md5(string_agg(s::text, '|' order by id)) from public.subscribers s")|$(Q -c "select md5(string_agg(n::text, '|' order by id)) from public.user_notifications n")|$(Q -c "select md5(string_agg(k::text, '|' order by id)) from public.notification_channel_consent k")" "$FPDATA" 'C2b changed no row of notification_prefs, subscribers, user_notifications or the CONSENT LEDGER (md5 of every row, before and after): no consent was written for anyone'
check "$(Q -c "select count(*) from public.notification_channel_consent where user_id in ('$LA1','$LA2','$LA3','$MB1','$MB2','$MC1','$MC2','$MC3','$MC4')")" 0 'none of the 9 has a consent-ledger row: a continuity decision is not recorded as consent'
refused_as authenticated $LA1 'permission denied' 'a member cannot write the decision table' "insert into public.notification_continuity_decision(user_id,channel,action,basis,reason) values ('$LA1','email','decide','service_continuity','prefs-email')"
refused_as authenticated $LA1 'permission denied' 'a member cannot even read the decision table' "select count(*) from public.notification_continuity_decision"
refused_as service_role - 'permission denied' 'service_role cannot write the decision table' "insert into public.notification_continuity_decision(user_id,channel,action,basis,reason) values ('$LA1','email','decide','service_continuity','x')"
refused_q 'append-only' 'the decision table is append-only (UPDATE refused)' -c "update public.notification_continuity_decision set reason='y'"
refused_q 'append-only' 'the decision table is append-only (DELETE refused)' -c "delete from public.notification_continuity_decision"
refused_as authenticated $LA1 'permission denied' 'a member cannot write the ledger directly' "insert into public.notification_channel_consent(user_id,channel,action,source) values ('$LA1','email','grant','x')"
# 4. continuity: the claim notify-reply-email makes succeeds for the served members, not for the held ones
check "$(claim $nLA1)|$(claim $nMB1)|$(claim $nMC1)" "$nLA1|$nMB1|$nMC1" 'after C2b: class A, B and C are served exactly as before, with no new approval from them'
nMD1=$(mk $MD1 'MD1 pending' "now()"); nMC2=$(mk $MC2 'MC2 pending' "now()"); nLA2=$(mk $LA2 'LA2 pending' "now()")
check "$(claim $nMD1)" "" 'class D (inactive subscription) stays held: no reply email until they choose it'
# 5. a member's saved choice is the ground of class A: removing it by any path ends it at once; putting it back restores it
Q -c "update public.notification_prefs set channels = array_remove(channels,'email') where user_id='$LA2'"
check "$(claim $nLA2)" "" 'saved-choice member removes the saved email channel (any path): blocked at once'
Q -c "update public.notification_prefs set channels = array_append(channels,'email') where user_id='$LA2'"
check "$(claim $nLA2)" "$nLA2" 'and putting it back restores it (the choice is theirs)'
# 6. service continuity: ledger-free, a mute pauses it, the member's own no ends it, an explicit consent afterwards is prospective
Q -c "update public.notification_prefs set muted_until = now() + interval '1 day' where user_id='$MB1'"
nMB1b=$(mk $MB1 'MB1 pending muted' "now()")
check "$(claim $nMB1b)" "" 'continuity member who muted notifications: blocked while muted'
Q -c "update public.notification_prefs set muted_until = null where user_id='$MB1'"
check "$(claim $nMB1b)" "$nMB1b" 'unmuted: served again'
check "$(J "$(AS authenticated $MC1 "select public.notification_channel_set_v1('email', false)")" recorded)" true 'MC1 (continuity, no email in prefs) says no in the personal area: a revoke row IS recorded in the ledger'
nMC1b=$(mk $MC1 'MC1 pending after the no' "now()")
check "$(claim $nMC1b)" "" 'MC1 right after saying no: blocked at once (the continuity decision ends)'
check "$(J "$(AS authenticated $MC1 "select public.notification_channel_set_v1('email', true)")" ok)" true 'MC1 chooses email again, explicitly (now a real consent in the ledger)'
check "$(claim $nMC1b)" "" 'a reply created while MC1 had said no stays blocked after the new consent (prospective)'
nMC1c=$(mk $MC1 'MC1 pending after the new consent' "now()")
check "$(claim $nMC1c)" "$nMC1c" 'a reply created after the new consent is allowed'
# MC2 confirms explicitly while the continuity decision is still active: a reply that arrived in between is NOT lost
nMC2old=$(mk $MC2 'MC2 reply between import and confirm' "now()")
check "$(J "$(AS authenticated $MC2 "select public.notification_channel_set_v1('email', true)")" ok)" true 'MC2 (continuity) confirms email in the personal area (explicit consent now exists)'
check "$(claim $nMC2old)" "$nMC2old" 'the reply that arrived before the confirmation is still sent (the continuity decision covered it)'
# 7. sending truth, per channel, for the caller only; consent and continuity are separate facts
SV=$(AS authenticated $LA1 "select public.notification_channel_sending_v1()")
check "$(J "$SV" email,allowed)|$(J "$SV" email,explicit_consent)|$(J "$SV" email,continuity)|$(J "$SV" email,basis)" 'true|false|member_saved_choice|member_saved_choice' 'sending truth, saved-choice member: allowed, NO explicit consent, continuity = member_saved_choice'
SV=$(AS authenticated $MB2 "select public.notification_channel_sending_v1()")
check "$(J "$SV" email,allowed)|$(J "$SV" email,explicit_consent)|$(J "$SV" email,continuity)|$(J "$SV" email,basis)" 'true|false|service_continuity|service_continuity' 'sending truth, subscription member with no prefs row: allowed, NO explicit consent, continuity = service_continuity (never shown as consent)'
SV=$(AS authenticated $MC2 "select public.notification_channel_sending_v1()")
check "$(J "$SV" email,allowed)|$(J "$SV" email,explicit_consent)|$(J "$SV" email,basis)" 'true|true|explicit' 'sending truth, a member who confirmed: explicit consent, basis explicit'
SV=$(AS authenticated $MD1 "select public.notification_channel_sending_v1()")
check "$(J "$SV" email,allowed)|$(J "$SV" email,explicit_consent)|$(Q -c "select (\$j\$$SV\$j\$::jsonb #> '{email,continuity}') = 'null'::jsonb")|$(Q -c "select (\$j\$$SV\$j\$::jsonb #> '{email,basis}') = 'null'::jsonb")" 'false|false|t|t' 'sending truth, held member: not allowed, no consent, no continuity, basis null'
SV=$(AS authenticated $A "select public.notification_channel_sending_v1()")
check "$(J "$SV" push,allowed)|$(J "$SV" push,delivery_path)|$(J "$SV" push,reason)" 'false|false|no_member_event_sender' 'sending truth: push is never allowed and says why (no member-event sender): a push offer is not made before a delivery path exists'
check "$(J "$SV" whatsapp,allowed)|$(J "$SV" whatsapp,linked)" 'false|true' 'sending truth: whatsapp mirrors the existing projection rule (A is linked but does not prefer it now)'
check "$(echo "$SV" | grep -ci '@\|a0000000\|972501234567\|endpoint')" 0 'sending truth carries no address, number, id or endpoint'
refused_as anon - 'permission denied for function' 'anon cannot call notification_channel_sending_v1' "select public.notification_channel_sending_v1()"
refused_as service_role - 'permission denied for function' 'service_role cannot call notification_channel_sending_v1' "select public.notification_channel_sending_v1()"
check "$(AS service_role - "select count(*) from public.notification_email_targets_v1(100) t join public.user_notifications n on n.id=t.id where n.user_id in ('$MD1','$MF1','$MN3')")" 0 'the targets RPC never lists a held member'

echo "== 10. rollbacks, in reverse order =="
F "$HERE/AC2-admin-member-channel-evidence-v1.rollback.sql"
check "$(Q -c "select to_regprocedure('public.admin_member_channel_evidence_v1()') is null")" t 'AC2 rollback: the function is gone'
LB=$(Q -c "select count(*) from public.notification_continuity_decision")
LL=$(Q -c "select count(*) from public.notification_channel_consent")
F "$HERE/C2b-legacy-consent-import.rollback.sql"
check "$(Q -c "select count(*) - $LB from public.notification_continuity_decision")|$(Q -c "select count(*) - $LL from public.notification_channel_consent")" '9|0' 'C2b rollback: one withdraw row appended for each of the 9 continuity decisions, nothing deleted, the consent ledger untouched'
nLA3=$(mk $LA3 'LA3 after C2b rollback' "now()")
check "$(claim $nLA3)" "" 'C2b rollback: a continued member is back to needing their own consent'
nMC2z=$(mk $MC2 'MC2 after C2b rollback' "now()")
check "$(claim $nMC2z)" "$nMC2z" 'C2b rollback: a member who gave explicit consent (MC2) is still served: the rollback never touches real consent'
F "$HERE/C2b-legacy-consent-import.rollback.sql"
check "$(Q -c "select count(*) - $LB from public.notification_continuity_decision")" 9 'C2b rollback twice: no further rows (idempotent)'
refused_file "$HERE/C1-channel-consent.rollback.sql" 'roll back C2 first' 'C1 rollback refuses while C2 objects exist'
F "$HERE/C2-email-gate.rollback.sql"
check "$(Q -c "$FP_TRG_SQL")" "$TR0" 'C2 rollback: the trigger set on user_notifications has the original fingerprint'
check "$(Q -c "select count(*) from pg_proc where proname in ('fn_notification_channel_allowed_v1','notification_email_targets_v1','fn_user_notification_email_gate_v1','fn_notification_continuity_basis_v1','notification_channel_sending_v1')")" 0 'C2 rollback: all C2 functions are gone'
check "$(claim $nC)" "$nC" 'C2 rollback: the original behaviour is back (the un-consented claim now succeeds again, as before C2)'
LC0=$(Q -c "select count(*) from public.notification_channel_consent")
refused_file "$HERE/C1-channel-consent.rollback.sql" 'consent ledger holds' 'C1 rollback refuses to drop a ledger that has rows'
check "$(Q -c "select count(*) from public.notification_channel_consent")" "$LC0" 'the ledger is intact after the refusal (same row count)'
"${PSQL[@]}" -qX -c "set sod.allow_ledger_drop = 'yes'" -f "$HERE/C1-channel-consent.rollback.sql" >/dev/null
check "$(Q -c "select (to_regclass('public.notification_channel_consent') is null)::text||'|'||(to_regprocedure('public.notification_channel_set_v1(text,boolean,text)') is null)::text||'|'||(to_regprocedure('public.notification_channel_state_v1()') is null)::text")" 'true|true|true' 'C1 rollback (with the explicit ledger flag): table and functions gone'
check "$(Q -c "$FP_FUNCS_SQL")" "$FP0" 'ALL rollbacks done: the original objects, grants, RLS and policies are back to the production fingerprint (md5)'
check "$(Q -c "$FP_TRG_SQL")" "$TR0" 'ALL rollbacks done: trigger fingerprint equals the original'
check "$(Q -c "select md5(pg_get_functiondef('public.fn_user_notification_wa_project()'::regprocedure))")" 935373b5ec737523b9e45b7930687046 'fn_user_notification_wa_project md5 equals production after every apply and rollback'
check "$(Q -c "select md5(pg_get_functiondef('public.outbox_mark_system(text,text,text)'::regprocedure))")" 45c3bcec90e9e2c6bdf184a539a3d62d 'outbox_mark_system md5 equals production after every apply and rollback'
check "$(Q -c "select channels::text||'|'||topics::text from public.notification_prefs where user_id='$A'")" '{email,push}|{topic:x,topic:y}' 'the members'' own prefs (data) were not rolled back and A''s topics are still intact'

echo "== 11. edge function edit set (notify-reply-email) =="
AR="$HERE/evidence/notify-reply-email.index.ts.as-read"
check "$(sha256sum "$AR" | cut -c1-64)" 164927436ca1c664d0827ed72403259256ff755be15150e1f352c23496d2823c 'the as-read source of notify-reply-email has the recorded sha256'
check "$(sha256sum "$HERE/evidence/send-push.index.ts.as-read" | cut -c1-64)" 6080616c11a031b844f4b84a48b7c0d0042059a3039b04809d094613c01afa8b 'the as-read source of send-push has the recorded sha256'
python3 -I - "$HERE" "$TMP" <<'PY'
import json, sys, hashlib
here, tmp = sys.argv[1], sys.argv[2]
d = json.load(open(here + '/C2-notify-reply-email.edits.json', encoding='utf-8'))
src = open(here + '/' + d['base_file'], encoding='utf-8').read()
assert hashlib.sha256(src.encode()).hexdigest() == d['base_sha256']
out = src
for e in d['edits']:
    assert out.count(e['old_str']) == 1, 'old_str not unique: ' + e['id']
    out = out.replace(e['old_str'], e['new_str'])
open(tmp + '/rebuilt.ts', 'w', encoding='utf-8').write(out)
print('edits applied:', len(d['edits']))
PY
check "$(sha256sum "$TMP/rebuilt.ts" | cut -c1-64)" "$(sha256sum "$HERE/C2-notify-reply-email.proposed.index.ts" | cut -c1-64)" 'applying the JSON edits to the as-read source reproduces the proposed file byte for byte'
cp "$AR" "$TMP/patched.ts"; patch -s "$TMP/patched.ts" < "$HERE/C2-notify-reply-email.diff"
check "$(sha256sum "$TMP/patched.ts" | cut -c1-64)" "$(sha256sum "$HERE/C2-notify-reply-email.proposed.index.ts" | cut -c1-64)" 'patch(1) of the .diff onto the as-read source reproduces the proposed file'
check "$(grep -c 'kind=eq.reply' "$HERE/C2-notify-reply-email.proposed.index.ts")|$(grep -c 'rpc/notification_email_targets_v1' "$HERE/C2-notify-reply-email.proposed.index.ts")|$(grep -c '/2029/me/notifications' "$HERE/C2-notify-reply-email.proposed.index.ts")" '0|1|1' 'proposed source: no ungated select left, one gated RPC call, one revoke link'
check "$(python3 -I - "$AR" "$HERE/C2-notify-reply-email.proposed.index.ts" <<'PY2'
import re, sys
a = open(sys.argv[1], encoding='utf-8').read(); b = open(sys.argv[2], encoding='utf-8').read()
f = lambda s, n: re.search(r'(async function ' + n + r'.*?\n)', s).group(1)
print(f(a, 'claimAndSend') == f(b, 'claimAndSend') and f(a, 'resendSend') == f(b, 'resendSend'))
PY2
)" True 'claimAndSend and resendSend (the claim-then-send logic) are byte-identical in the proposal'
ESB="$HERE/../../../../node_modules/.bin/esbuild"
if [ -x "$ESB" ]; then
  for f in "$AR" "$HERE/C2-notify-reply-email.proposed.index.ts"; do "$ESB" --loader=ts --log-level=error < "$f" > "$TMP/esb.js" || { echo "FAIL TypeScript syntax: $f"; exit 1; }; done
  pass=$((pass+1)); echo "PASS esbuild (syntax only, not Deno type-check): both the as-read and the proposed edge source parse as TypeScript"
else
  echo "SKIP esbuild syntax check (node_modules/.bin/esbuild not found); the edge source was NOT parsed"
fi
echo "ALL PASS ($pass)"
