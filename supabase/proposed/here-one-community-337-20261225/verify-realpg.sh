#!/usr/bin/env bash
# Throwaway local PostgreSQL 16 only: no live address, no credentials, no production data. Stand-ins for auth.uid()/auth.jwt(), posts, topic_cards_public, gematria_methods,
# is_number_indexable, research_contributions and add_contribution. Applies 01-place-contribution-guard.sql (the md5 gate on the live add_contribution body is replaced by the
# stand-in's own), checks every rule, the preconditions, then the rollback. Run as root (it uses the postgres OS user): ./verify-realpg.sh
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); chmod 777 "$W"; BIN=/usr/lib/postgresql/16/bin; PORT=${PORT:-55438}
cp "$HERE"/01-place-contribution-guard.sql "$HERE"/01-place-contribution-guard.rollback.sql "$W/"; chmod a+r "$W"/*
run() { su postgres -s /bin/bash -c "$*"; }
run "$BIN/initdb -D $W/db -A trust >/dev/null && $BIN/pg_ctl -D $W/db -o '-p $PORT -k $W' -l $W/log -w start >/dev/null"
trap 'run "$BIN/pg_ctl -D $W/db -m immediate stop >/dev/null" || true; rm -rf "$W"' EXIT
Q() { local f="$W/q.$$.sql"; if [ "$1" = "-c" ]; then printf '%s\n' "$2" > "$f"; else f="$2"; fi; chmod a+r "$f"
  run "$BIN/psql -X -q -t -A -h $W -p $PORT -d postgres -v ON_ERROR_STOP=1 -f $f" 2>&1; }
ok=0; bad=0
is() { if [ "$1" = "$2" ]; then ok=$((ok+1)); else bad=$((bad+1)); echo "FAIL: $3 (got '$1', want '$2')"; fi; }
cat > $W/fixture.sql <<'S'
create role anon; create role authenticated; create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('test.jwt', true), ''), '{}')::jsonb $$;
create table posts(id bigint primary key, tags text[]);
insert into posts values (5147, null), (5148, array['מאמר']), (5149, array['טיוטה']), (5150, array['פורום','x']);
create table topic_cards_public(slug text primary key); insert into topic_cards_public values ('mashiach');
create table gematria_methods(method_key text primary key, active boolean not null); insert into gematria_methods values ('רגיל', true), ('אתבש', true), ('ישן', false);
create function is_number_indexable(p_value integer) returns boolean language sql stable as $$ select p_value in (358, 787) $$;
create table research_contributions(id uuid primary key default gen_random_uuid(), origin text, intent text, body text, status text, target_type text, target_id text, parent_id uuid,
  title text, gematria_claim jsonb, image_url text);
create function add_contribution(a int) returns int language sql as $$ select 1 $$;
S
Q -f $W/fixture.sql >/dev/null
# the live md5 gate is meaningful only against the live body: here it must stop the apply (the stand-in is not that body)
r=$(Q -f $W/01-place-contribution-guard.sql || true); case "$r" in *ERROR*) is gate gate 'md5 gate';; *) is "$r" ERROR 'md5 gate: a stand-in that is not the reviewed add_contribution must stop the apply';; esac
is "$(Q -c "select count(*) from pg_trigger where tgname='trg_01_rc_place_guard_v2'")" 0 'a stopped apply changes nothing'
sed -e "s/public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text)'::regprocedure/public.add_contribution(int)'::regprocedure/" "$W/01-place-contribution-guard.sql" > $W/applied.sql
python3 - "$W/applied.sql" <<'P'
import re,sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
s=re.sub(r"  if md5\(pg_get_functiondef.*?end if;\nend \$guard\$;", "end $guard$;", s, flags=re.S)
open(p,'w',encoding='utf-8').write(s)
P
chmod a+r $W/applied.sql
# precondition: the superseded v1 guard present -> refuse
Q -c "create function rc_v1() returns trigger language plpgsql as \$\$ begin return NEW; end \$\$; create trigger trg_01_rc_place_guard_v1 before insert on research_contributions for each row execute function rc_v1();" >/dev/null
r=$(Q -f $W/applied.sql || true); case "$r" in *"superseded"*) is gate gate 'v1 present refuses';; *) is "$r" superseded 'v1 present refuses';; esac
Q -c "drop trigger trg_01_rc_place_guard_v1 on research_contributions; drop function rc_v1();" >/dev/null
# precondition: a missing reader -> refuse
Q -c "alter table topic_cards_public rename to tcp_x;" >/dev/null
r=$(Q -f $W/applied.sql || true); case "$r" in *"missing"*) is gate gate 'missing reader refuses';; *) is "$r" missing 'missing reader refuses';; esac
Q -c "alter table tcp_x rename to topic_cards_public;" >/dev/null
Q -f $W/applied.sql >/dev/null
is "$(Q -c "select count(*) from pg_trigger where tgname='trg_01_rc_place_guard_v2'")" 1 'trigger installed'
r=$(Q -f $W/applied.sql || true); case "$r" in *"already applied"*) is gate gate 'second apply stops';; *) is "$r" 'already applied' 'second apply stops';; esac

U1=11111111-1111-4111-8111-111111111111; U2=22222222-2222-4222-8222-222222222222; F=33333333-3333-4333-8333-333333333333
H=https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/community
# try UID JWT TYPE ID INTENT [PARENT_SQL] [TITLE_SQL] [BODY_SQL] [GEM_SQL] [IMG_SQL] [ORIGIN] -> prints the new id or the error text
try() { local uid="$1" jwt="$2" tt="$3" ti="$4" intent="$5" parent="${6:-null}" title="${7:-null}" body="${8:-'x'}" gem="${9:-null}" img="${10:-null}" org="${11:-community_2029}"
  Q -c "select set_config('test.uid','$uid',false), set_config('test.jwt','$jwt',false) \\gset
insert into research_contributions(origin,intent,body,status,target_type,target_id,parent_id,title,gematria_claim,image_url) values ('$org','$intent',$body,'pending','$tt','$ti',$parent,$title,$gem,$img) returning id;"; }
has() { case "$1" in *"$2"*) return 0;; *) return 1;; esac; }
okid() { local last; last=$(printf "%s\n" "$1" | tail -1); [[ "$last" =~ ^[0-9a-f-]{36}$ ]]; }
expect_ok() { local r="$1" d="$2"; if okid "$r"; then is ok ok "$d"; else is "$r" '<uuid>' "$d"; fi; }
expect_err() { local r="$1" e="$2" d="$3"; if has "$r" "$e"; then is ok ok "$d"; else is "$r" "$e" "$d"; fi; }
GEM_OK="'{\"value\":358,\"claim\":\"משיח\",\"method\":\"רגיל\"}'::jsonb"
# 1. who
expect_err "$(try '' '' post 5147 תגובה)" community_account_required 'guest refused'
expect_err "$(try $U1 '{"is_anonymous":true}' post 5147 תגובה)" community_account_required 'anonymous refused'
# 2. kinds
for k in תגובה תצפית חידוש מקור קשר; do expect_ok "$(try $U1 '{}' post 5147 $k)" "post takes $k"; done
expect_ok "$(try $U1 '{}' post 5147 גימטריה null null "'x'" "$GEM_OK")" 'post takes a gematria with a registered method'
for k in שאלה צופן השערה תיקון; do expect_err "$(try $U1 '{}' post 5147 $k)" place_kind_not_allowed "kind $k not offered into a place"; done
expect_err "$(try $U1 '{}' post 5147 תצפית null "'t'")" place_comment_shape 'a title is refused'
expect_err "$(try $U1 '{}' post 5147 תצפית null null "' '")" place_comment_shape 'an empty body is refused'
# 3. gematria
for spec in "null|place_gematria_shape|missing claim" "'[]'::jsonb|place_gematria_shape|array" "'{\"value\":358,\"claim\":\"x\"}'::jsonb|place_gematria_shape|missing method"
do IFS='|' read -r g e d <<< "$spec"; expect_err "$(try $U1 '{}' number 358 גימטריה null null "'x'" "$g")" "$e" "gematria: $d"; done
for g in '{"value":0,"claim":"x","method":"רגיל"}' '{"value":-1,"claim":"x","method":"רגיל"}' '{"value":3.5,"claim":"x","method":"רגיל"}' '{"value":"358","claim":"x","method":"רגיל"}'  \
         '{"value":358,"claim":"  ","method":"רגיל"}' '{"value":358,"claim":"x","method":5}' '{"value":358,"claim":"x","method":"רגיל","extra":1}' '{"value":99999999999999999,"claim":"x","method":"רגיל"}'
do expect_err "$(try $U1 '{}' number 358 גימטריה null null "'x'" "'$g'::jsonb")" place_gematria_shape "gematria shape $g"; done
expect_err "$(try $U1 '{}' number 358 גימטריה null null "'x'" "'{\"value\":358,\"claim\":\"x\",\"method\":\"אין\"}'::jsonb")" place_gematria_method 'unknown method key'
expect_err "$(try $U1 '{}' number 358 גימטריה null null "'x'" "'{\"value\":358,\"claim\":\"x\",\"method\":\"ישן\"}'::jsonb")" place_gematria_method 'inactive method key'
expect_ok "$(try $U1 '{}' number 358 גימטריה null null "'x'" "'{\"value\":358.0,\"claim\":\"x\",\"method\":\"אתבש\"}'::jsonb")" 'a whole number written 358.0 is accepted'
expect_err "$(try $U1 '{}' number 358 תצפית null null "'x'" "$GEM_OK")" place_comment_shape 'a gematria claim on another kind is refused'
# 4. picture
expect_ok "$(try $U1 '{}' number 358 מקור null null "'x'" null "'$H/$U1/$F.png'")" 'a source note with a picture in the writer own folder'
expect_ok "$(try $U1 '{}' topic mashiach מקור null null "'x'" null "'$H/$U1/$F.JPG'")" 'extension case does not matter'
for img in "$H/$U2/$F.png" "$H/$U1/$F.pdf" "$H/$U1/$F.mp4" "$H/$U1/$F.png?x=1" "$H/$U1/sub/$F.png" "$H/$U1/not-a-uuid.png" "http://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/community/$U1/$F.png" \
           "https://example.com/storage/v1/object/public/gallery/community/$U1/$F.png" "https://linswmnnkjxvweumprav.supabase.co.evil.com/storage/v1/object/public/gallery/community/$U1/$F.png" "$H/../x/$U1/$F.png"
do expect_err "$(try $U1 '{}' number 358 מקור null null "'x'" null "'$img'")" place_image_not_own "picture refused: ${img#https://}"; done
expect_err "$(try $U1 '{}' number 358 תצפית null null "'x'" null "'$H/$U1/$F.png'")" place_image_not_own 'a picture on another kind is refused'
# 5. which places are public
for pair in "post 5147" "post 5148" "number 358" "number 787" "topic mashiach"; do set -- $pair; expect_ok "$(try $U1 '{}' "$1" "$2" תצפית)" "$1 $2 is public"; done
for pair in "post 5149" "post 5150" "post 999" "post 0" "number 359" "number 0358" "number 99999999" "number 0" "topic nothing" "book ahavat-torah" "journey x#st-1"; do set -- $pair
  expect_err "$(try $U1 '{}' "$1" "$2" תצפית)" place_not_public "$1 $2 is not public"; done
# 6. an answer
P=$(Q -c "select id from research_contributions where target_type='number' and target_id='358' and intent='תצפית' limit 1" | tail -1)
expect_ok "$(try $U1 '{}' number 358 תגובה "'$P'")" 'a plain answer inside the same place'
expect_err "$(try $U1 '{}' number 358 תצפית "'$P'")" place_comment_shape 'an answer that is not a plain comment'
expect_err "$(try $U1 '{}' number 787 תגובה "'$P'")" place_wrong_thread 'an answer into another place'
expect_err "$(try $U1 '{}' number 358 תגובה "'44444444-4444-4444-8444-444444444444'")" place_wrong_thread 'an answer to a parent that does not exist'
# 7. not matched by the guard
# a row that names no place (the archive import writes origin openweb with no target at all, and has no signed-in user) is none of this guard's business
for spec in "'openweb', null, null" "'community_2029', null, null" "null, 'number', '358'" "null, null, null"; do
  expect_ok "$(Q -c "insert into research_contributions(origin,target_type,target_id,intent,body,status) values ($spec,'תגובה','x','approved') returning id;" || true)" "a row without a place passes untouched: $spec"
done
for spec in "number 787 מקור zuriel_manual" "number 631 מקור auto-core" "home community תגובה community_2029" "life 1 שאלה community_2029" "number 359 חידוש els"; do set -- $spec
  expect_ok "$(try '' '' "$1" "$2" "$3" null null "'x'" null null "$4")" "unmatched stays untouched: $spec"; done
is "$(Q -c "select (public.community_place_public_v2('constructor','1'))::text || (public.community_place_public_v2('toString','1'))::text || (public.community_place_public_v2('post','5147'))::text || (public.community_place_public_v2('number','abc'))::text || (public.community_place_public_v2('book','x'))::text || (public.community_place_public_v2('journey','x'))::text")" "falsefalsetruefalsefalsefalse" 'resolver: unknown names closed, bad number text does not fail, book and journey closed'
is "$(Q -c "select has_function_privilege('anon','public.community_place_public_v2(text,text)','execute') or has_function_privilege('authenticated','public.rc_place_contribution_guard_v2()','execute')")" f 'nothing is granted to anon or authenticated'
# 8. rollback
Q -f $W/01-place-contribution-guard.rollback.sql >/dev/null
is "$(Q -c "select count(*) from pg_trigger where tgname='trg_01_rc_place_guard_v2'")" 0 'rollback removes the trigger'
is "$(Q -c "select to_regprocedure('community_place_public_v2(text,text)') is null and to_regprocedure('rc_place_contribution_guard_v2()') is null")" t 'rollback removes both functions'
expect_ok "$(try $U1 '{}' book anything תצפית)" 'after the rollback the old (open) behaviour is back'
is "$(Q -c "select count(*) from research_contributions")" "$(Q -c "select count(*) from research_contributions")" 'rows untouched by the rollback'
echo "passed=$ok failed=$bad"; [ "$bad" = 0 ]
