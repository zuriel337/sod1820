#!/usr/bin/env bash
# Disposable, socket-only local PostgreSQL. Use the existing fixtures and replay engine.
set -euo pipefail
cd "$(dirname "$0")/.."
P=supabase/proposed/els-public-auto-20261211
BIN=${PG_BIN:-$(compgen -G '/usr/lib/postgresql/*/bin' | sort -V | tail -1 || true)}
[[ -x "$BIN/initdb" ]] || { echo 'Local PostgreSQL required'; exit 1; }
D=$(mktemp -d)
run() { if [[ $(id -u) == 0 ]]; then runuser -u postgres -- "$@"; else "$@"; fi; }
cleanup() { run "$BIN/pg_ctl" -D "$D/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$D"; }
trap cleanup EXIT
if [[ $(id -u) == 0 ]]; then chown postgres "$D"; fi
run "$BIN/initdb" -D "$D/data" -U postgres -A trust --locale=C.UTF-8 >/dev/null
run "$BIN/pg_ctl" -D "$D/data" -o "-h '' -p 55449 -k $D" -l "$D/log" -w start >/dev/null
q() { "$BIN/psql" -X -v ON_ERROR_STOP=1 -h "$D" -p 55449 -U postgres -d postgres -qAt "$@"; }
q -f test/els-native-save-fixture.sql
q -f test/els-publication-tiers-pre.sql >/dev/null
q -c 'alter table els_records add column home_hidden boolean default false; drop function fn_els_corpus_id(text),fn_els_term_norm(text),els_publish_truth_gate_v1(text,text,int,text,int,text,bool);'
q -f test/els-tanakh-canonical-stream-fixture.sql
node -e "const s=require('fs').readFileSync('tools/els/data/tk-letters.txt','utf8').slice(0,304805); console.log([...s].map((c,i)=>(i+1)+','+c).join('\\n'))" | q -c 'copy torah_stream(idx,ch) from stdin csv'
for f in supabase/migrations/{20260916150[5-9]00,20260916151000,20260929200732,20260930004844}_g3_els_*.sql; do q -f "$f" >/dev/null; done
q <<'SQL'
CREATE OR REPLACE FUNCTION public.fn_els_term_norm(p_term text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select translate(regexp_replace(coalesce(p_term,''),'[^א-ת]','','g'),'ךםןףץ','כמנפצ')
$function$;
SQL
sed -n '/^create or replace function public.els_publish_truth_gate_v1(/,/^grant execute on function public.els_publish_truth_gate_v1/p' supabase/migrations/20260930123633_g3_els_publish_truth_gate_v1.sql | q
sed '/^do \$guard\$/, /^\$guard\$;/d' supabase/proposed/els-publication-tiers-20261126/apply.sql | q
# Local stand-ins record the two existing trigger events without sending anything.
q <<'SQL'
create table test_broadcasts (id uuid);
create function notify_on_cipher_publish() returns trigger language plpgsql as $$begin
  if new.status='published' then insert into test_broadcasts values(new.id); end if; return new;
end$$;
create function els_published_to_ticker() returns trigger language plpgsql as $$begin
  if new.status='published' then insert into test_broadcasts values(new.id); end if; return new;
end$$;
-- Library consent alone never opts into the existing broadcast or ticker.
create or replace trigger trg_cipher_notify after insert or update of status on public.els_records
  for each row execute function public.notify_on_cipher_publish();
create or replace trigger trg_els_published_to_ticker after insert or update of status on public.els_records
  for each row execute function public.els_published_to_ticker();
SQL
q -f "$P/apply.sql"
q -f test/els-public-auto.sql
# Two devices submit the same finding. Only one ID is published, and even a repeated
# save must not restore it after withdrawal by silently updating the private row.
race="begin; set local role authenticated; set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
select save_els_matrix('אליהו',p_public=>true,p_library_consent=>'{\"central_library\":\"v1\"}'::jsonb,p_skip=>1820,p_direction=>'back',p_start_index=>37550);
commit;"
q -c "$race" > "$D/id1" & first=$!
q -c "$race" > "$D/id2"
wait "$first"
cmp "$D/id1" "$D/id2"
id=$(cat "$D/id1")
q -c "select test_expect((select count(*)=1 from els_records where auto_published and owner_user_id='00000000-0000-0000-0000-000000000002'),'concurrent receipts')"
if q -f "$P/rollback.sql" 2>"$D/refusal"; then echo 'Unexpected rollback over additional publications'; exit 1; fi
grep -q 'Automatic publications exist' "$D/refusal"
q -c "begin; set local role authenticated; set local request.jwt.claim.sub='00000000-0000-0000-0000-000000000002';
select test_expect(self_publish_matrix('$id',false)->>'visibility'='private','withdraw after retry'); commit;"
q -f "$P/rollback.sql"
q -c "select test_expect((select status='draft' and visibility='private' and not self_published from els_records where id='$id'),'rollback keeps withdrawal private')"
echo 'ELS public auto: PASS'
