#!/usr/bin/env bash
# D7 (ZURIEL 2.12.2026): "מעבר לכוכבים" as a followable sub-series, on an isolated REAL PostgreSQL. Nothing touches a shared database. The base is the two function bodies of migration
# 20261129235900 (the deployed ones: md5 5778e909… and 65b21b90…). Proves: the guard refuses drifted bodies and leaves nothing behind; after D7 the sub-series is a follow subject, the five
# existing series are unchanged, an unknown key is still empty; membership is the parent's admission AND the exact tag (the tag alone, or the parent alone, does not make a member of the
# sub-series); the ACLs are unchanged; the rollback restores both bodies exactly.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); P=$ROOT/supabase/proposed/follow-sub-series-20261202
PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}
if [ ! -x "$PG_BIN/initdb" ]; then echo "SKIP: no PostgreSQL binaries at $PG_BIN"; exit 0; fi
TMP=$(mktemp -d); chmod 755 "$TMP"
RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su "${PG_USER:-postgres}" -s /bin/bash -c); chown "${PG_USER:-postgres}" "$TMP"; fi
as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"
as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p 54399 -c listen_addresses=' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
PSQL=("$PG_BIN/psql" -h "$TMP" -p 54399 -U postgres)
"${PSQL[@]}" -qc 'create database review' >/dev/null
Q() { "${PSQL[@]}" -d review -v ON_ERROR_STOP=1 -qtAX "$@"; }
F() { "${PSQL[@]}" -d review -v ON_ERROR_STOP=1 -qtAX -f "$1" >/dev/null; }
pass=0; check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
BODY() { Q -c "select md5(prosrc) from pg_proc where oid='$1'::regprocedure"; }
S='public.canonical_follow_subject(text,text)'; K='public.post_content_series_keys_v1(text[],text[],text,bigint)'

# the deployed bodies, taken from the migration that created them
python3 - "$ROOT/supabase/migrations/20261129235900_follow_content_series_only_v1.sql" "$TMP/base.sql" <<'PY'
import re,sys
s=open(sys.argv[1]).read()
f1=re.search(r"CREATE OR REPLACE FUNCTION public\.canonical_follow_subject\(.*?\$function\$\s*;",s,re.S).group(0)
f2=re.search(r"create function public\.post_content_series_keys_v1\(.*?\$series\$\s*;",s,re.S).group(0)
open(sys.argv[2],"w").write("create function public.canonical_follow_topic(t text) returns text language sql immutable as 'select t';\n"+f1+"\n"+f2+"\nrevoke all on function public.post_content_series_keys_v1(text[],text[],text,bigint) from public, anon, authenticated;\n")
open(sys.argv[2]+".subject","w").write(f1+"\n")
PY
Q -c "create role anon; create role authenticated" >/dev/null; F "$TMP/base.sql"
check "$(BODY $S)" "5778e909d237d809048c0e2241880999" "the base canonical_follow_subject is the deployed body"
check "$(BODY $K)" "65b21b90e26875fdc0f3153166a5aaa0" "the base post_content_series_keys_v1 is the deployed body"
ACL_S=$(Q -c "select coalesce(proacl::text,'NULL') from pg_proc where oid='$S'::regprocedure"); ACL_K=$(Q -c "select proacl::text from pg_proc where oid='$K'::regprocedure")
check "$(Q -c "select canonical_follow_subject('series','beyond-the-stars')")" "" "before D7 the sub-series is not a follow subject"

# a drifted body is refused and nothing changes
Q -c "create or replace function public.canonical_follow_subject(p_entity_type text, p_stable_id text) returns text language sql immutable as 'select ''x''::text'" >/dev/null
OUT=$("${PSQL[@]}" -d review -qtAX -f "$P/D7-beyond-the-stars-follow.sql" 2>&1 || true)
echo "$OUT" | grep -q "not the ones this file was written against" && { pass=$((pass+1)); echo "PASS the guard refuses drifted bodies"; } || { echo "FAIL guard: $OUT"; exit 1; }
check "$(BODY $K)" "65b21b90e26875fdc0f3153166a5aaa0" "a refused apply changes nothing (one transaction)"
F "$TMP/base.sql.subject"
check "$(BODY $S)" "5778e909d237d809048c0e2241880999" "the deployed body is restored for the real apply"

F "$P/D7-beyond-the-stars-follow.sql"
check "$(Q -c "select canonical_follow_subject('series','beyond-the-stars')")" "series:beyond-the-stars" "the sub-series is a follow subject"
for k in reality-map mah-kore-habora dimension-five sod-hashmal messages-from-righteous; do check "$(Q -c "select canonical_follow_subject('series','$k')")" "series:$k" "the existing series $k is unchanged"; done
check "$(Q -c "select canonical_follow_subject('series','nope')")" "" "an unknown series is still empty"
check "$(Q -c "select post_content_series_keys_v1(array['מימד חמש'], array['מעבר לכוכבים'], 'בדרך לנצח', null)")" "{beyond-the-stars,dimension-five}" "a Post of the parent with the tag is a member of both"
check "$(Q -c "select post_content_series_keys_v1(array['מימד חמש'], array[]::text[], 'בדרך לנצח', null)")" "{dimension-five}" "the parent alone is not a member of the sub-series"
check "$(Q -c "select post_content_series_keys_v1(array['מימד חמש'], array['מעבר לכוכבים'], 'אחר', null)")" "{}" "the tag alone (outside the parent's admission) admits nothing"
check "$(Q -c "select post_content_series_keys_v1(array['הצופן בסרטים'], array['מעבר לכוכבים'], null, 5003)")" "{beyond-the-stars,dimension-five}" "the dual-membership Posts of the parent count like the parent's"
check "$(Q -c "select post_content_series_keys_v1(null, array['מפת המציאות'], null, null)")" "{reality-map}" "the other series rules are unchanged"
check "$(Q -c "select coalesce(proacl::text,'NULL') from pg_proc where oid='$S'::regprocedure")" "$ACL_S" "the ACL of canonical_follow_subject is unchanged"
check "$(Q -c "select proacl::text from pg_proc where oid='$K'::regprocedure")" "$ACL_K" "the ACL of post_content_series_keys_v1 is unchanged"

F "$P/ROLLBACK-D7.sql"
check "$(BODY $S)" "5778e909d237d809048c0e2241880999" "rollback restores canonical_follow_subject exactly"
check "$(BODY $K)" "65b21b90e26875fdc0f3153166a5aaa0" "rollback restores post_content_series_keys_v1 exactly"
check "$(Q -c "select canonical_follow_subject('series','beyond-the-stars')")" "" "after rollback the sub-series is not a follow subject"
echo "ALL $pass CHECKS PASSED"
