#!/usr/bin/env bash
# The follow of a number and of the new ciphers, on the real functions of the follow engine in a throwaway local PostgreSQL.
# Synthetic accounts only; it never connects to a shared database. PG_BIN may point at another installation.
# The fixtures are the live bodies: watch_toggle, dispatch and resolve_topics match the live ones of 29.12.2026; the other three differ from them only in categories and series.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"; bin="${PG_BIN:-/usr/lib/postgresql/16/bin}"; dir="$(mktemp -d)"; run=()
if [ "$(id -u)" = 0 ]; then chown postgres "$dir"; run=(runuser -u postgres --); fi
cleanup() { "${run[@]}" "$bin/pg_ctl" -D "$dir/d" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$dir"; }
trap cleanup EXIT
"${run[@]}" "$bin/initdb" -D "$dir/d" -U postgres -A trust >/dev/null
"${run[@]}" "$bin/pg_ctl" -D "$dir/d" -w -o "-c listen_addresses='' -k $dir" -l "$dir/log" start >/dev/null
sql() { psql -X -h "$dir" -U postgres -qAt -v ON_ERROR_STOP=1 "$@"; }
sql <<'SQL'
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create table users(id uuid primary key, email text);
create table notification_prefs(id uuid primary key default gen_random_uuid(), user_id uuid unique, visitor_id text unique, email text, topics text[] not null default '{}', channels text[] not null default '{}',
 updated_at timestamptz not null default now(), created_at timestamptz not null default now(), intensity text not null default 'normal', muted_until timestamptz);
create table subscribe_events(id bigserial, user_id uuid, visitor_id text, topic text, source text, action text, created_at timestamptz default now());
create table persons(person_id uuid, account_user_id uuid); create table identity_edges(person_id uuid, kind text, legacy_id text);
create table user_notifications(id uuid default gen_random_uuid(), user_id uuid, email text, kind text, title text, body text, link text, source_topic text, source_ref text, channels_sent text[], dedupe_key text);
create unique index on user_notifications(dedupe_key) where dedupe_key is not null;
create table notification_events(entity_type text, stable_id text, kind text, source_ref text, topics text[], recipients int);
create function community_message_context(uuid) returns table(id uuid, parent_id uuid, is_deleted boolean) language sql as $$ select null::uuid, null::uuid, false where false $$;
create role anon; create role authenticated;
SQL
python3 -I - "$root/tests/fixtures" <<'P' | sql
import re,sys
engine=open(sys.argv[1]+'/follow-engine-live-20261026.sql',encoding='utf8').read(); toggle=open(sys.argv[1]+'/watch-toggle-live-20261129.sql',encoding='utf8').read()
def body(text,name): return re.search(r'CREATE OR REPLACE FUNCTION public\.'+name+r'\(.*?\n\$function\$\s*;?',text,re.S)[0].rstrip(';')+';'
for name in ('canonical_follow_topic','follow_topic_aliases','canonical_follow_subject','resolve_topics','dispatch'): print(body(engine,name))
print(body(toggle,'watch_toggle'))
P
A=11111111-1111-4111-8111-111111111111; B=22222222-2222-4222-8222-222222222222; G=33333333-3333-4333-8333-333333333333; H=44444444-4444-4444-8444-444444444444
sql -c "insert into users values('$A','a@example.test'),('$B','b@example.test')"
as() { sql -c "set test.uid='$1'; select watch_toggle('$2','knowledge_follow_2029',$3,$4)->>'following'"; }
topics() { sql -c "select coalesce((select array_to_string(topics,',') from notification_prefs where $1),'-')"; }
same() { [ "$1" = "$2" ] || { echo "not ok $3: got <$1> expected <$2>"; exit 1; }; echo "ok $3"; }
same "$(as $A number:16 true null)" true 'an account follows a number'
as $B codes:new true null >/dev/null; as '' number:7 true "'$G'" >/dev/null
same "$(topics "user_id='$A'")|$(topics "user_id='$B'")|$(topics "visitor_id='$G'")" 'number:16|codes:new|number:7' 'two accounts and a guest are apart'
as $B number:16 false "'$G'" >/dev/null; as $B codes:new true "'$G'" >/dev/null
same "$(topics "user_id='$A'")|$(topics "visitor_id='$G'")" 'number:16|number:7' 'an account cannot change another account or a guest it names'
as '' number:16 false "'$H'" >/dev/null
same "$(topics "user_id='$A'")|$(topics "visitor_id='$H'")" 'number:16|-' 'another guest changes nothing and leaves no row'
if sql -c "select watch_toggle('number:16','knowledge_follow_2029',true,null)" >/dev/null 2>&1; then echo 'not ok no identity'; exit 1; fi; echo 'ok without an identity nothing is saved'
for i in $(seq 12); do as $A number:1820 true null >/dev/null & done; wait
same "$(topics "user_id='$A'")|$(sql -c "select count(*) from subscribe_events where user_id='$A' and topic='number:1820'")" 'number:16,number:1820|1' 'twelve presses at once are one follow and one event'
same "$(sql -c "select dispatch('number','16','reality_new','pic','t','b','/number/16')")" 1 'a follower of the number is told once'
as $A stream:reality true null >/dev/null
same "$(sql -c "select dispatch('reality_stream','all','reality_new','pic','t','b','/x')")" 0 'the same picture through the stream is not told twice'
same "$(sql -c "select string_agg(distinct array_to_string(channels_sent,','),';') from user_notifications")" in_app 'the notice is in the site only'
same "$(sql -c "select string_agg(distinct array_to_string(channels,','),';') from notification_prefs")" '' 'following turns no channel on'
same "$(as $A number:16 false null)" false 'an account stops following'
as $A number:16 false null >/dev/null
same "$(sql -c "select count(*) from subscribe_events where user_id='$A' and topic='number:16' and action='unfollow'")|$(sql -c "select dispatch('number','16','reality_new','pic2','t','b','/number/16')")" '1|0' 'it is recorded once and no notice comes after it'
sql -c "update notification_prefs set topics='{num_7}' where visitor_id='$G'"; as '' number:7 false "'$G'" >/dev/null
same "$(topics "visitor_id='$G'")" '' 'the old spelling of a number is removed with it'
# A known property of the engine, the same for every follow that is already public: a browser that was joined to an account keeps writing to that account
# as a guest too, after signing out. It is recorded here so that a change of it is seen.
sql -c "insert into persons values('$G','$A'); insert into identity_edges values('$G','legacy_seed','$H')"; as '' codes:new true "'$H'" >/dev/null
same "$(sql -c "select 'codes:new'=any(topics) from notification_prefs where user_id='$A'")" t 'KNOWN LIMIT: a guest in a browser joined to an account writes to that account'
