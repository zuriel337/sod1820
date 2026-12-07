#!/usr/bin/env bash
# "חדש בעולם" D6 v2 (ZURIEL 2.12.2026) on an isolated REAL PostgreSQL. Nothing touches a shared database.
# The base is the verbatim deployed memoized feed (docs/reviews/discovery-center-cache-20261130/APPLIED.sql, body 7c895e1d). Proves: the guard accepts exactly that body;
# anything approved for publication appears with no other step (and anything not approved, person-only or from Or HaGeula does not); historical material connected to
# the tree is told from a new discovery; credit appears only with a public profile (also through the contributor name for a Post source); a type no code knows is admitted;
# library ciphers join with their own page; a revocation, a re-credit and a new approval show on the very next call although the feed is memoized; the index serves the
# signature read; the rollback restores the exact previous body, drops the index and leaves the ACL alone.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); H=$ROOT/docs/reviews/discovery-center-cache-20261130; P=$ROOT/supabase/proposed/discovery-center-20261126; FX=$ROOT/test/fixtures
PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}
if [ ! -x "$PG_BIN/initdb" ]; then echo "SKIP: no PostgreSQL binaries at $PG_BIN"; exit 0; fi
TMP=$(mktemp -d); chmod 755 "$TMP"
RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su "${PG_USER:-postgres}" -s /bin/bash -c); chown "${PG_USER:-postgres}" "$TMP"; fi
as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"
as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p 54398 -c listen_addresses=' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
PSQL=("$PG_BIN/psql" -h "$TMP" -p 54398 -U postgres)
"${PSQL[@]}" -qc 'create database review' >/dev/null
Q() { "${PSQL[@]}" -d review -v ON_ERROR_STOP=1 -qtAX "$@"; }
F() { "${PSQL[@]}" -d review -v ON_ERROR_STOP=1 -qtAX -f "$1" >/dev/null; }
pass=0; check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
feed() { Q -c "select public.discovery_center_feed_v1()::text" ; }
j() { feed | python3 -c "import sys,json; d=json.load(sys.stdin); print($1)"; }

F "$H/harness/setup.sql"; F "$H/harness/deps.sql"
F "$ROOT/docs/reviews/writer-continuity-20261129/discovery_center_feed_v1_latest_groups.sql"
# The live ACL (read 2.12.2026): PUBLIC, postgres, anon, authenticated may execute.
Q -c "grant execute on function public.discovery_center_feed_v1() to anon, authenticated" >/dev/null
F "$H/APPLIED.sql"
F "$FX/world-activity-d6-schema.sql"; F "$FX/world-activity-d6-data.sql"; Q -c "analyze" >/dev/null
BASE=$(Q -c "select md5(prosrc) from pg_proc where oid='public.discovery_center_feed_v1()'::regprocedure")
check "$BASE" "7c895e1d38731719102a240ecf7c8259" "the base is the deployed memoized body"
ACL=$(Q -c "select proacl::text from pg_proc where oid='public.discovery_center_feed_v1()'::regprocedure")
check "$(j "'world_activity' in d")" "False" "before D6 the feed has no world activity"

# The guard refuses a drifted body (and leaves nothing behind).
Q -c "create or replace function public.discovery_center_feed_v1() returns jsonb language sql as 'select ''{}''::jsonb'" >/dev/null
DRIFT=$("${PSQL[@]}" -d review -qtAX -f "$P/D6-world-activity.sql" 2>&1 || true)
echo "$DRIFT" | grep -q "source changed" && { pass=$((pass+1)); echo "PASS the guard refuses a drifted live body"; } || { echo "FAIL the guard did not refuse: $DRIFT"; exit 1; }
check "$(Q -c "select count(*) from pg_indexes where indexname='research_objects_world_published_idx'")" "0" "a refused apply leaves no index (one transaction)"
F "$ROOT/docs/reviews/writer-continuity-20261129/discovery_center_feed_v1_latest_groups.sql"; F "$H/APPLIED.sql"   # restore the deployed body (the drift stub replaced it)
check "$(Q -c "select md5(prosrc) from pg_proc where oid='public.discovery_center_feed_v1()'::regprocedure")" "7c895e1d38731719102a240ecf7c8259" "the deployed body is restored for the real apply"

F "$P/D6-world-activity.sql"
AFTER=$(Q -c "select md5(prosrc) from pg_proc where oid='public.discovery_center_feed_v1()'::regprocedure")
[ "$AFTER" != "$BASE" ] && { pass=$((pass+1)); echo "PASS D6 replaced the body"; } || { echo "FAIL body unchanged"; exit 1; }
check "$(Q -c "select proacl::text from pg_proc where oid='public.discovery_center_feed_v1()'::regprocedure")" "$ACL" "the ACL is unchanged"
check "$(Q -c "select count(*) from pg_indexes where indexname='research_objects_world_published_idx'")" "1" "the partial index exists"

# What appears, in order, with credit.
check "$(j "[(i['kind'],i['type'],i['source']) for i in d['world_activity']['items']]")" \
  "[('attachment', 'gematria', 'research'), ('discovery', 'research', 'research'), ('discovery', 'future_kind', 'research'), ('discovery', 'gematria', 'research'), ('discovery', 'gematria', 'research'), ('discovery', 'cipher', 'cipher'), ('discovery', 'cipher', 'cipher')]" \
  "newest first: the historical link, then the approved findings, then the library ciphers; unapproved, person-only, Or HaGeula, hidden, private and unsafe rows are absent"
check "$(j "[i['phrase'] for i in d['world_activity']['items']]")" "['עשרים', 'ממצא כללי מפוסט', 'סוג מחקר עתידי', 'ביטוי סודי', 'ביטוי ראשון', 'צופן של פרופיל פרטי', 'צופן ציבורי']" "the phrases, in that order"
check "$(j "[i['credit_name'] for i in d['world_activity']['items']]")" "['צבי (OPOC)', 'writer 5', 'צבי (OPOC)', None, 'צבי (OPOC)', None, 'writer 7']" "credit: channel researcher, contributor name for a Post source, none for a private profile (research and cipher)"
check "$(j "[i['slug'] for i in d['world_activity']['items'] if i['source']=='cipher']")" "['secret-cipher', 'צופן-ציבורי-72']" "a cipher carries its own page slug"
check "$(j "d['world_activity']['items'][0]['source_at'] is not None and d['world_activity']['items'][0]['at'] > d['world_activity']['items'][0]['source_at']")" "True" "a historical link carries both dates: connected now, source older"
check "$(j "(d['world_activity']['periods']['total']['discovery'], d['world_activity']['periods']['total']['attachment'])")" "(6, 1)" "the total counts discoveries and historical links apart"
check "$(j "[(r['label'], r['discovery'], r['attachment']) for r in d['world_activity']['periods']['total']['researchers']]")" "[('צבי (OPOC)', 2, 1), ('writer 5', 1, 0), ('writer 7', 1, 0)]" "researchers by credit: only public profiles, ranked"

# Memoized, yet exact: the feed is cached; each change below must show on the very next call, with no other step.
Q -c "select public.discovery_center_feed_v1()" >/dev/null   # a warm hit
Q -c "update research_objects set meta = jsonb_set(meta, '{governance,published}', 'false') where id='b0000000-0000-4000-8000-000000000001'" >/dev/null
check "$(j "'ביטוי ראשון' in [i['phrase'] for i in d['world_activity']['items']]")" "False" "an approval withdrawn disappears on the next call"
Q -c "update contributors set dossier_settings='{\"visibility\":\"private\"}' where slug='tzvi-opoc'" >/dev/null
check "$(j "[i['credit_name'] for i in d['world_activity']['items'] if i['phrase'] in ('עשרים','סוג מחקר עתידי')]")" "[None, None]" "a profile made private loses its name on the next call"
Q -c "update contributors set dossier_settings='{\"visibility\":\"public\"}' where slug='tzvi-opoc'" >/dev/null
Q -c "update els_records set status='hidden' where id='f0000000-0000-4000-8000-000000000001'" >/dev/null
check "$(j "'צופן ציבורי' in [i['phrase'] for i in d['world_activity']['items']]")" "False" "a cipher taken out of the library disappears on the next call"
Q -c "update els_records set home_hidden=true where id='f0000000-0000-4000-8000-000000000005'" >/dev/null
check "$(j "'צופן של פרופיל פרטי' in [i['phrase'] for i in d['world_activity']['items']]")" "False" "a cipher hidden from the Home disappears on the next call"
# A researcher and a type that did not exist before, approved: it appears on its own.
Q -c "insert into contributors(id, slug, display_name, kind, active, locked, building, dossier_settings) values ('a0000000-0000-4000-8000-000000000009','new-researcher','חוקר חדש','person',true,false,false,'{\"visibility\":\"public\"}')" >/dev/null
Q -c "insert into channel_updates(id, contributor_id, created_at, status, channel) values ('c0000000-0000-4000-8000-000000000009','a0000000-0000-4000-8000-000000000009', now(), 'live', 'research')" >/dev/null
Q -c "insert into research_objects(id, created_at, source_ref, privacy_scope, status, meta, kind, statement, source, contributor, engine_detail) values ('b0000000-0000-4000-8000-000000000009', now(), 'channel_updates:c0000000-0000-4000-8000-000000000009', 'public', 'approved', pg_temp.gov(true, interval '1 minute') || '{\"ext\":{\"presentation\":{\"variants\":{\"he\":{\"title\":\"ממצא של סוג חדש\"}}}}}', 'fact', 'x', 'x', 'new', '{\"type\":\"brand_new_type\"}')" 2>/dev/null || \
Q -c "create function pg_temp.gov2() returns jsonb language sql as \$\$ select jsonb_build_object('governance', jsonb_build_object('published', true, 'approved_at', to_char(now() at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS\"Z\"')), 'ext', jsonb_build_object('presentation', jsonb_build_object('variants', jsonb_build_object('he', jsonb_build_object('title', 'ממצא של סוג חדש'))))) \$\$; insert into research_objects(id, created_at, source_ref, privacy_scope, status, meta, kind, statement, source, contributor, engine_detail) values ('b0000000-0000-4000-8000-000000000009', now(), 'channel_updates:c0000000-0000-4000-8000-000000000009', 'public', 'approved', pg_temp.gov2(), 'fact', 'x', 'x', 'new', '{\"type\":\"brand_new_type\"}')" >/dev/null
check "$(j "[(i['phrase'], i['type'], i['credit_name'], i['credit_slug']) for i in d['world_activity']['items']][0]")" "('ממצא של סוג חדש', 'brand_new_type', 'חוקר חדש', 'new-researcher')" "a new researcher and a new type appear first, credited, with no code or SQL change"

# Speed: the signature's published-rows read uses the small index.
PLAN=$(Q -c "explain select count(*) from public.research_objects r where r.privacy_scope='public' and r.status in ('approved','canonical') and r.meta#>>'{governance,published}'='true'" | tr '\n' ' ')
echo "$PLAN" | grep -q "research_objects_world_published_idx" && { pass=$((pass+1)); echo "PASS the published-rows read is served by the partial index (default planner settings)"; } || { echo "FAIL index not used: $PLAN"; exit 1; }

# Rollback: the exact previous body, no index, same ACL, no record lost.
ROWS=$(Q -c "select count(*) from research_objects"); F "$P/ROLLBACK-D6.sql"
check "$(Q -c "select md5(prosrc) from pg_proc where oid='public.discovery_center_feed_v1()'::regprocedure")" "7c895e1d38731719102a240ecf7c8259" "rollback restores the exact previous body"
check "$(Q -c "select proacl::text from pg_proc where oid='public.discovery_center_feed_v1()'::regprocedure")" "$ACL" "rollback leaves the ACL"
check "$(Q -c "select count(*) from pg_indexes where indexname='research_objects_world_published_idx'")" "0" "rollback drops the index"
check "$(j "'world_activity' in d")" "False" "after rollback the feed has no world activity"
check "$(Q -c "select count(*) from research_objects")" "$ROWS" "rollback deletes no record"
echo "ALL $pass CHECKS PASSED"
