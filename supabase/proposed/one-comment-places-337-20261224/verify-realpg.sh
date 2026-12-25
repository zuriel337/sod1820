#!/usr/bin/env bash
# Throwaway local PostgreSQL 16 only: no live address, no credentials, no production data. Stand-ins for auth.uid()/auth.jwt(), posts, research_contributions and add_contribution.
# Applies 01-place-comment-guard.sql (the md5 gate on the live add_contribution body is replaced by the stand-in's own md5), checks each rule, then the rollback.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); chmod 777 "$W"; BIN=/usr/lib/postgresql/16/bin; PORT=${PORT:-55437}
cp "$HERE"/01-place-comment-guard.sql "$HERE"/01-place-comment-guard.rollback.sql "$W/"; chmod a+r "$W"/*
run() { su postgres -s /bin/bash -c "$*"; }
run "$BIN/initdb -D $W/db -A trust >/dev/null && $BIN/pg_ctl -D $W/db -o '-p $PORT -k $W' -l $W/log -w start >/dev/null"
trap 'run "$BIN/pg_ctl -D $W/db -m immediate stop >/dev/null" || true' EXIT
Q() { # Q -f file  |  Q -c "sql"  (a statement goes through a file: no shell quoting between here and psql)
  local f="$W/q.$$.sql"; if [ "$1" = "-c" ]; then printf '%s\n' "$2" > "$f"; else f="$2"; fi; chmod a+r "$f"
  run "$BIN/psql -X -q -t -A -h $W -p $PORT -d postgres -v ON_ERROR_STOP=1 -f $f"; }
ok=0; bad=0
is() { if [ "$1" = "$2" ]; then ok=$((ok+1)); else bad=$((bad+1)); echo "FAIL: $3 (got '$1', want '$2')"; fi; }
cat > $W/fixture.sql <<'S'
create role anon; create role authenticated; create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('test.jwt', true), ''), '{}')::jsonb $$;
create table posts(id bigint primary key, tags text[]);
insert into posts values (5147, null), (5148, array['מאמר']), (5149, array['טיוטה']), (5150, array['פורום','x']);
create table research_contributions(id uuid primary key default gen_random_uuid(), origin text, intent text, body text, status text, target_type text, target_id text, parent_id uuid,
  title text, gematria_claim jsonb, image_url text);
create function add_contribution(a int) returns int language sql as $$ select 1 $$;
S
cat > $W/gate.sql <<'S'
create or replace function pg_temp.noop() returns void language sql as 'select 1';
S
Q -f $W/fixture.sql
# the live md5 gate is meaningful only against the live body: here it must stop the apply (the stand-in is not that body), proving the gate works
if Q -f $W/01-place-comment-guard.sql 2>/dev/null; then is applied refused 'md5 gate on a different add_contribution body'; else is refused refused 'md5 gate'; fi
sed -e "s/public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text)'::regprocedure/public.add_contribution(int)'::regprocedure/" \
    -e "s/8657d4a45fea813be9f993c7b1ce39c4/'||md5(pg_get_functiondef('public.add_contribution(int)'::regprocedure))||'/" "$W/01-place-comment-guard.sql" > $W/applied.sql
# the substituted gate compares md5(x) <> 'md5(x)': neutralise it by removing the whole check for the stand-in run
python3 - "$W/applied.sql" <<'P'
import re,sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
s=re.sub(r"  if md5\(pg_get_functiondef.*?end if;\nend \$guard\$;", "end $guard$;", s, flags=re.S)
open(p,'w',encoding='utf-8').write(s)
P
chmod a+r $W/applied.sql; Q -f $W/applied.sql
is "$(Q -c "select count(*) from pg_trigger where tgname='trg_01_rc_place_guard_v1'")" 1 'trigger installed'
if Q -f $W/applied.sql 2>/dev/null; then is applied refused 'second apply'; else is refused refused 'a second apply stops at the gate'; fi
U1=11111111-1111-4111-8111-111111111111
ins() { # uid jwt target_type target_id [origin] [intent] [parent]
  local uid="$1" jwt="$2" tt="$3" ti="$4" org="${5:-community_2029}" intent="${6:-תגובה}" parent="${7:-null}"
  Q -c "select set_config('test.uid','$uid',false), set_config('test.jwt','$jwt',false); insert into research_contributions(origin,intent,body,status,target_type,target_id,parent_id) values ('$org','$intent','x','pending','$tt','$ti',$parent) returning id" 2>&1 | grep -E '^[0-9a-f-]{36}$|ERROR' | tail -1 || true
}
refused() { case "$1" in *"$2"*) return 0;; *) return 1;; esac; }
r=$(ins '' '' post 5147); refused "$r" community_account_required && is r r 'guest refused' || is "$r" 'community_account_required' 'guest refused'
r=$(ins $U1 '{"is_anonymous":true}' post 5147); refused "$r" community_account_required && is r r 'anonymous refused' || is "$r" 'community_account_required' 'anonymous refused'
r=$(ins $U1 '{}' post 5147); [[ "$r" =~ ^[0-9a-f-]{36}$ ]] && is r r 'account on a public post allowed' || is "$r" '<uuid>' 'account on a public post allowed'
r=$(ins $U1 '{}' post 5148); [[ "$r" =~ ^[0-9a-f-]{36}$ ]] && is r r 'public post with other tags allowed' || is "$r" '<uuid>' 'public post with other tags allowed'
for pair in "post 5149" "post 5150" "post 999" "post 0" "number 358" "topic 1237" "book ahavat-torah" "journey x#st-1"; do set -- $pair
  r=$(ins $U1 '{}' "$1" "$2"); refused "$r" place_not_public && is r r "$1 $2 not public refused" || is "$r" place_not_public "$1 $2 not public refused"; done
r=$(ins $U1 '{}' post 5147 community_2029 חידוש); refused "$r" place_comment_shape && is r r 'intent other than תגובה refused' || is "$r" place_comment_shape 'intent'
PARENT=$(Q -c "select id from research_contributions where target_id='5147' limit 1" | tail -1)
r=$(ins $U1 '{}' post 5148 community_2029 תגובה "'$PARENT'"); refused "$r" place_wrong_thread && is r r 'reply into another place refused' || is "$r" place_wrong_thread 'reply into another place'
r=$(ins $U1 '{}' post 5147 community_2029 תגובה "'$PARENT'"); [[ "$r" =~ ^[0-9a-f-]{36}$ ]] && is r r 'reply inside the same place allowed' || is "$r" '<uuid>' 'reply inside the same place'
# not matched by the guard: another origin, home/community, a legacy number row
for spec in "number 787 zuriel_manual מקור" "home community community_2029 תגובה" "number 631 auto-core מקור"; do set -- $spec
  r=$(ins '' '' "$1" "$2" "$3" "$4"); [[ "$r" =~ ^[0-9a-f-]{36}$ ]] && is r r "unmatched $spec untouched" || is "$r" '<uuid>' "unmatched $spec untouched"; done
is "$(Q -c "select (public.community_place_public_v1('constructor','1'))::text || (public.community_place_public_v1('toString','1'))::text || (public.community_place_public_v1('post','5147'))::text")" "falsefalsetrue" 'resolver: unknown names closed, post open'
Q -f $W/01-place-comment-guard.rollback.sql
is "$(Q -c "select count(*) from pg_trigger where tgname='trg_01_rc_place_guard_v1'")" 0 'rollback removes the trigger'
is "$(Q -c "select to_regprocedure('community_place_public_v1(text,text)') is null")" t 'rollback removes the resolver'
echo "passed=$ok failed=$bad"; [ "$bad" = 0 ]
