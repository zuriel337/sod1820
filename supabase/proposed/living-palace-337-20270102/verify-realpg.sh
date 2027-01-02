#!/usr/bin/env bash
# The live stream proposal on an isolated, throwaway PostgreSQL. Synthetic accounts only; nothing reaches the live project.
set -euo pipefail
D=$(cd "$(dirname "$0")" && pwd)
PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}
TMP=$(mktemp -d); chmod 755 "$TMP"
RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su "${PG_USER:-postgres}" -s /bin/bash -c); chown "${PG_USER:-postgres}" "$TMP"; fi
as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres -E UTF8 --locale=C.UTF-8 >/dev/null"
as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p 54397 -c listen_addresses=' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
"$PG_BIN/psql" -h "$TMP" -p 54397 -U postgres -qc 'create database review'
Q() { "$PG_BIN/psql" -h "$TMP" -p 54397 -U postgres -d review -v ON_ERROR_STOP=1 -qtAX "$@"; }
pass=0; check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }

Q -c "create role anon; create role authenticated; grant usage on schema public to anon, authenticated;
create schema auth; grant usage on schema auth to anon, authenticated;
create function auth.uid() returns uuid language sql stable as \$\$ select nullif(current_setting('test.uid', true), '')::uuid \$\$;
create table public.users(id uuid primary key, role text default 'user', display_name text, full_name text);
create table public.contributors(user_id uuid, display_name text, created_at timestamptz default now());
create table public.community_account_standing_v1(user_id uuid primary key, state text, suspended_until timestamptz);
create table public.gematria_words(phrase text, is_published boolean, is_verified boolean);
create table public.topic_cards_public(slug text, title text);
insert into public.topic_cards_public values ('geula', 'נושא הגאולה');
create function public.rd_is_admin() returns boolean language sql stable security definer set search_path to 'public' as \$\$ select exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'admin') \$\$;
create function public.els_text_looks_sensitive(p_text text) returns boolean language sql immutable as \$f\$
  select coalesce(p_text ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,}' or p_text ~ '(\\+?\\d[\\d\\s().-]{7,}\\d)' or p_text ~* '(https?://|www\\.)', false) \$f\$;
insert into public.users values ('00000000-0000-0000-0000-00000000000a','user','דנה','שם פרטי מלא'),
  ('00000000-0000-0000-0000-00000000000b','user',null,'שם פרטי אחר'), ('00000000-0000-0000-0000-00000000000c','admin','מנהל',null);
insert into public.gematria_words values ('אור הגאולה', true, true), ('טיוטה', false, false);" >/dev/null
Q -f "$D/apply.sql" >/dev/null
Q -f "$D/apply.sql" >/dev/null && check ok ok 'apply can run twice'

A="set test.uid='00000000-0000-0000-0000-00000000000a'; set role authenticated;"
B="set test.uid='00000000-0000-0000-0000-00000000000b'; set role authenticated;"
C="set test.uid='00000000-0000-0000-0000-00000000000c'; set role authenticated;"
G="set role anon;"
pub() { Q -c "$1 select public.live_participation_publish_v1($2)->>'$3'"; }
feed() { Q -c "$G select $1 from public.live_participation_feed_v1($2)"; }

check "$(Q -c "$A select public.live_participation_state_v1()->>'open'")" false 'closed right after apply'
check "$(pub "$A" "'calculator_compute','אור'" reason)" closed 'nothing is published while closed'
Q -f "$D/enable.sql" >/dev/null
check "$(Q -c "$A select public.live_participation_state_v1()->>'open'")" false 'switched on but with no protected term stays closed'
Q -c "insert into public.live_participation_blocked_terms values ('אבגדהוז')" >/dev/null
check "$(Q -c "$A select public.live_participation_state_v1()->>'open'")" true 'open once a protected term is loaded'
check "$(Q -c "update public.live_participation_config set min_gap_seconds = 0 where id; select 'set'")" set 'test uses no gap between items'

for t in live_participation_items live_participation_consent live_participation_blocked_terms live_participation_config; do
  check "$( (Q -c "$A select count(*) from public.$t" 2>&1 || true) | grep -c 'permission denied')" 1 "a signed-in client cannot read $t"
done
check "$( (Q -c "$G select public.live_participation_publish_v1('number_open', null, 7)" 2>&1 || true) | grep -c 'permission denied')" 1 'a guest cannot publish'
check "$( (Q -c "$G select public.live_participation_join_v1('anonymous', 1)" 2>&1 || true) | grep -c 'permission denied')" 1 'a guest cannot join'
check "$( (Q -c "$A select public.live_participation_public_name('00000000-0000-0000-0000-00000000000c')" 2>&1 || true) | grep -c 'permission denied')" 1 'helpers are not callable by clients'

check "$(pub "$A" "'calculator_compute','אור'" reason)" not_joined 'no consent, no item'
check "$( (Q -c "$A select public.live_participation_join_v1('name', 0)" 2>&1 || true) | grep -c consent_version)" 1 'an old consent text is refused'
check "$( (Q -c "$B select public.live_participation_join_v1('name', 1)" 2>&1 || true) | grep -c no_public_name)" 1 'no public name: the private full name is never used'
Q -c "$A select public.live_participation_join_v1('name', 1)" >/dev/null
Q -c "$B select public.live_participation_join_v1('anonymous', 1)" >/dev/null
check "$(Q -c "select count(*) from public.live_participation_items")" 0 'joining publishes nothing from the past'

check "$(pub "$A" "'calculator_compute','  אור   הגאולה '" published)" true 'a completed action is published'
check "$(feed "label||'|'||shown_name||'|'||room" "'calculator'")" 'אור הגאולה|דנה|calculator' 'trimmed phrase, public name, room'
check "$(pub "$A" "'calculator_compute','אור הגאולה'" reason)" repeat 'the same item is not doubled'
check "$(pub "$A" "'calculator_compute','אור', null, null, true" reason)" private 'private research publishes nothing'
check "$(pub "$A" "'calculator_compute','אור', null, null, null" reason)" private 'an unknown privacy state counts as private'
check "$(pub "$A" "'life_journey','אור'" reason)" action 'an action outside the closed list is refused'

masked() { check "$(pub "$A" "'$1','$2'" masked)" true "$3"; }
masked calculator_compute '052-123-4567' 'a phone number is masked'
masked cipher_search 'a.b@example.com' 'an email is masked'
masked hall_run '123456' 'a long digit run is masked'
masked calculator_compute '1.2.1990' 'a date is masked'
masked cipher_search 'רחוב הרצל 5' 'an address is masked'
masked calculator_compute 'משפחת אבגדהוז' 'a protected term is masked'
masked calculator_compute 'א בְ ג-ד ה ו ז' 'points and separators do not hide a protected term'
masked calculator_compute "$(printf 'א%.0s' {1..61})" 'a long text is masked'
check "$(Q -c "select count(*) from public.live_participation_items where masked and label is not null")" 0 'masked text is not even stored'
check "$(pub "$A" "'number_open', null, 358" published)" true 'a number page'
check "$(pub "$A" "'number_open', null, 0" reason)" number 'an invalid number is refused'
check "$(pub "$A" "'book_open', null, null, 'sefer-yetzira'" reason)" ref 'a book that was not listed as public is refused'
Q -c "update public.live_participation_config set books = '{\"sefer-yetzira\": \"ספר יצירה\"}' where id" >/dev/null
check "$(pub "$A" "'book_open', null, null, 'sefer-yetzira'" published)" true 'a listed public book by its address'
check "$(pub "$A" "'topic_open', null, null, 'free-text-of-my-own'" reason)" ref 'an address with no public topic is refused'
check "$(pub "$A" "'topic_open', null, null, 'geula'" published)" true 'a public topic'
check "$(feed "label" "'topic'")" 'נושא הגאולה' 'the topic title comes from the server'
check "$(pub "$A" "'topic_open', null, null, 'http://x.y'" reason)" ref 'a link is not an address of a topic'

check "$(pub "$B" "'calculator_compute','חכמה'" published)" true 'an anonymous item'
check "$(feed "coalesce(shown_name,'-')||'|'||(at = date_trunc('minute', at))" "'calculator', 1")" '-|true' 'no name, time to the minute'
check "$(Q -c "select string_agg(a, ',' order by a) from unnest((select proargnames from pg_proc where proname='live_participation_feed_v1')) a where a in ('user_id','uid')")" '' 'the stream has no account column'
check "$(feed "count(*) filter (where mine)" "")" 0 'a guest owns nothing'
check "$(Q -c "$B select count(*) filter (where mine) from public.live_participation_feed_v1(null, 100)")" 1 'a participant sees which items are theirs'
check "$(feed "count(distinct room)" "null, 100")" 6 'the whole palace shows all rooms'
check "$(feed "count(*)" "'number'")" 1 'one room shows only its own'

AID=$(Q -c "select id from public.live_participation_items where number = 358")
check "$(Q -c "$B select public.live_participation_remove_v1('$AID')")" f 'another participant cannot remove it'
check "$(Q -c "$C select public.live_participation_remove_v1('$AID')")" t 'an administrator can remove it'
check "$(feed "count(*)" "'number'")" 0 'a removed item is gone from the stream'

Q -c "$A select public.live_participation_join_v1('anonymous', 1)" >/dev/null
check "$(Q -c "select count(*) from public.live_participation_items where shown_name is not null")" 0 'switching to anonymous removes the name from earlier items'
Q -c "insert into public.community_account_standing_v1 values ('00000000-0000-0000-0000-00000000000b','suspended', now() + interval '1 hour')" >/dev/null
check "$(pub "$B" "'calculator_compute','בינה'" reason)" suspended 'a suspended account does not publish'
Q -c "update public.live_participation_config set per_hour = 1 where id" >/dev/null
check "$(pub "$A" "'number_open', null, 12" reason)" rate 'the hourly limit holds'
Q -c "update public.live_participation_config set per_hour = 30, phrase_mode = 'published_only' where id" >/dev/null
check "$(pub "$A" "'calculator_compute','טיוטה'" masked)" true 'published-only mode masks an unpublished phrase'

Q -c "insert into public.live_participation_blocked_terms values ('חכמה')" >/dev/null
check "$(feed "count(*) filter (where label = 'חכמה')" "null, 100")" 0 'a term blocked later hides what was already shown'
Q -c "$A select public.live_participation_stop_v1()" >/dev/null
check "$(Q -c "select count(*) from public.live_participation_items where user_id='00000000-0000-0000-0000-00000000000a' and removed_at is null")" 0 'stopping hides all of my items'
check "$(pub "$A" "'number_open', null, 13" reason)" not_joined 'after stopping nothing is published'

before=$(Q -c "select count(*) from public.live_participation_items")
Q -f "$D/rollback.sql" >/dev/null
check "$(Q -c "select count(*) from pg_proc where proname like 'live_participation%'")|$(Q -c "select count(*) from public.live_participation_items")" "0|$before" 'rollback removes every function and deletes no row'
echo "LIVE STREAM REAL POSTGRES ${pass} checks PASS ($("$PG_BIN/postgres" --version); isolated)"
