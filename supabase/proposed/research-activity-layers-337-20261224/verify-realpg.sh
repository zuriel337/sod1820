#!/usr/bin/env bash
# Runs the real apply/rollback files on a throwaway local PostgreSQL 16. No live address, no credentials, no production data.
# Real here: the two readers, fn_persist_discovery, the cache reader and versioner, the uid functions.
# Stand-ins: the letter calculators (read from a tiny bidim table) and fn_relation_candidate (counts shared methods).
set -euo pipefail
D=$(cd "$(dirname "$0")" && pwd); FN=${FN_DIR:?folder with the real engine function texts}
PG=${PG_BIN:-/usr/lib/postgresql/16/bin}; T=$(mktemp -d); chmod 755 "$T"; chown postgres "$T"
as() { su postgres -s /bin/bash -c "$1"; }
as "$PG/initdb -D $T/data -A trust -U postgres >/dev/null"; as "$PG/pg_ctl -D $T/data -o '-k $T -p 54411 -c listen_addresses=' -l $T/log -w start >/dev/null"
trap 'as "$PG/pg_ctl -D $T/data -m immediate stop >/dev/null" || true; rm -rf "$T"' EXIT
Q() { "$PG/psql" -h "$T" -p 54411 -U postgres -v ON_ERROR_STOP=1 -qtAX "$@"; }
n=0; is() { if [ "$1" = "$2" ]; then n=$((n+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
Q <<'S'
create role anon; create role authenticated; create role service_role; set check_function_bodies=off;
create table events(ts timestamptz,surface text,event_type text,session_id text,sod_id text,is_bot boolean default false,props jsonb default '{}');
create table crawl_daily(day date,bot text,bucket text,hits int,blocked boolean);
create table research_contributions(id uuid default gen_random_uuid(),origin text,status text,created_at timestamptz default now(),deleted_at timestamptz,parent_id uuid,body text,author_contributor_id uuid,author_user_id uuid,author_name text);
create table posts(slug text,title text,tags text[],created_at timestamptz default now());
create table els_records(status text,visibility text,home_hidden boolean,created_at timestamptz default now());
create table page_views(kind text); create table search_log(created_at timestamptz default now()); create table traffic_history(source text,granularity text,views bigint);
create table topic_cards_public(id int);
create table channel_updates(id uuid primary key default gen_random_uuid(),contributor_id uuid,status text default 'live',expires_at timestamptz);
create table contributors(id uuid default gen_random_uuid(),display_name text,wa_names text[],active boolean default true,merged_into uuid,locked boolean,building boolean,dossier_settings jsonb);
create table gematria_words(id uuid primary key default gen_random_uuid(),phrase text,ragil int,created_at timestamptz default now(),is_verified boolean default true,is_published boolean default true,is_encrypted boolean default false,source text,public_trend_approved boolean default false);
create table bidim(word_id uuid,phrase text,method text,value bigint);
create table scan_runs(id bigserial,run_id text unique,scan_type text,params jsonb,items_scanned int,candidates_found int,diamonds_found int,notes text,created_at timestamptz default now());
create table analytics_cache(cache_key text primary key,payload jsonb,computed_at timestamptz,cache_kind text,producer text,producer_version text,input_identity text,expires_at timestamptz,billable_state text,invalidated_at timestamptz,hit_count int default 0,last_hit_at timestamptz);
create table research_objects(id uuid primary key default gen_random_uuid(),created_at timestamptz not null default now(),kind text not null,statement text not null,terms text[] default '{}',value int,relates text[] default '{}',source text,source_ref text,contributor text,confidence int,engine_verified boolean,engine_detail jsonb,evidence text,status text not null default 'candidate',promoted_node_id uuid,parent_id uuid,meta jsonb default '{}',owner_person_id uuid,privacy_scope text not null default 'private');
create function fn_ti_clean_classification(a date,b date) returns table(session_id text,clean_classification text) language sql stable as $$ select distinct session_id,'human' from events $$;
create function fn_ti_surface2029(p text) returns text language sql immutable as $$ select 'page' $$;
create function gematria_public_word_eligible(p_id uuid) returns boolean language sql stable as $$ select exists(select 1 from gematria_words where id=p_id and is_verified and is_published) $$;
create function heb_letter_key(t text) returns text language sql immutable as $$ select coalesce(string_agg(c,'' order by c),'') from regexp_split_to_table(translate(coalesce(t,''),'ךםןףץ','כמנפצ'),'') c where c between 'א' and 'ת' $$;
create function fn_method_version_snapshot(m text[]) returns jsonb language sql as $$ select null::jsonb $$;
do $$ declare r record; begin for r in select * from (values ('fn_ragil','רגיל'),('fn_miluy','מילוי'),('fn_misratar','מסתתר'),('kadmi_calc','קדמי'),('fn_gadol','גדול'),('fn_siduri','סידורי'),('atbash_calc','אתבש'),('fn_albam','אלבם'),('fn_ribua','ריבוע')) x(f,m) loop execute format('create function %I(p text) returns int language sql stable as $f$ select value::int from bidim where phrase=p and method=%L limit 1 $f$',r.f,r.m); end loop; end $$;
create function fn_relation_candidate(p_a text,p_b text) returns jsonb language sql stable as $$ select jsonb_build_object('noise_flags',case when p_a||p_b like '%רעש%' then '["x"]'::jsonb else '[]'::jsonb end,'engine_evidence',jsonb_agg(jsonb_build_object('method',x.method,'value',x.value,'normalized_rarity',0.001*length(x.method))),'engine_signal_components',jsonb_build_object('effective_independent_group_count',count(*))) from bidim x join bidim y on y.method=x.method and y.value=x.value where x.phrase=p_a and y.phrase=p_b $$;
S
for f in fn_research_source_uid fn_research_claim_uid analytics_cache_producer_version_v1 analytics_cache_get_v1 fn_persist_discovery; do { echo "set check_function_bodies=off;"; cat "$FN/$f.sql"; echo ";"; } | Q; done
Q -c "create unique index ro_uid on research_objects (fn_research_source_uid(source_ref), fn_research_claim_uid(statement)) where created_at >= '2026-08-29 21:00:00+00'::timestamptz"
{ echo "set check_function_bodies=off;"; cat "$D/fn_ti_activity_pulse2029.before.sql"; echo ";"; cat "$D/discovery_center_stats_v1.before.sql"; echo ";"
  echo "revoke all on function fn_ti_activity_pulse2029(integer) from public; create function research_pulse_2029(p_hours integer default 24) returns jsonb language sql security definer as 'select public.fn_ti_activity_pulse2029(p_hours)'; grant execute on function research_pulse_2029(integer) to anon;"; } | Q
Q <<'S'
insert into channel_updates(id) values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
insert into research_objects(kind,statement,source,source_ref,status,privacy_scope,engine_verified,created_at,meta) values
 ('claim','a','channel_updates','channel_updates:00000000-0000-0000-0000-000000000001#a1','approved','public',true,now()-interval '1 hour','{}'),
 ('claim','b','channel_updates','channel_updates:00000000-0000-0000-0000-000000000001#a2','approved','public',false,now()-interval '1 hour','{}'),
 ('claim','c','channel_updates','channel_updates:00000000-0000-0000-0000-000000000002#a1','candidate','public',true,now()-interval '1 hour','{}'),
 ('claim','d','channel_updates','channel_updates:00000000-0000-0000-0000-000000000002#a2','approved','private',true,now()-interval '1 hour','{}'),
 ('claim','e','channel_updates','channel_updates:00000000-0000-0000-0000-000000000002#a3','approved','public',true,now()-interval '1 hour','{"ext":{"personal_scope":{"scope":"person_only"}}}'),
 ('claim','f','channel_updates','channel_updates:00000000-0000-0000-0000-000000000001#a4','canonical','public',true,now()-interval '60 days','{}');
S
run() { (cd "$D" && Q -f "$1" >/dev/null); }
B=$(Q -c "select (fn_ti_activity_pulse2029(24)-'computed_at'-'from'-'to')::text"); BS=$(Q -c "select (discovery_center_stats_v1()-'generated_at')::text")
is "$(Q -c "select fn_ti_activity_pulse2029(24) ? 'agents'")" f 'before: the pulse has no agent layer'
run 01-readers.apply.psql
is "$(Q -c "select fn_ti_activity_pulse2029(24)->'agents'")" '{"findings": 2, "verified": 1, "materials": 2}' 'two materials read, two approved public findings, one verified; private, waiting and person-only rows are not findings; the old cached row is not served'
is "$(Q -c "select (fn_ti_activity_pulse2029(24)-'computed_at'-'from'-'to'-'agents')::text")" "$B" 'every existing pulse key is unchanged'
is "$(Q -c "select (discovery_center_stats_v1()-'generated_at'-'findings_approved'-'findings_pending')::text")" "$BS" 'every existing discovery key is unchanged'
is "$(Q -c "select (s->>'findings_approved')||'+'||(s->>'findings_pending')||'='||(s->>'research_public') from (select discovery_center_stats_v1() s) x")" '3+1=4' 'approved and waiting add up to the old number'
is "$(Q -c "select has_function_privilege('anon','fn_ti_activity_pulse2029(integer)','execute')::text||has_function_privilege('anon','research_pulse_2029(integer)','execute')::text")" falsetrue 'grants unchanged'
is "$(cd "$D" && Q -f ACCEPTANCE.psql | grep -c '|t$')" 4 'the read-only acceptance file passes'
if run 01-readers.apply.psql 2>/dev/null; then is applied refused 'second apply'; else is refused refused 'a second apply stops at the version gate'; fi
run 01-readers.rollback.psql
is "$(Q -c "select (fn_ti_activity_pulse2029(24)-'computed_at'-'from'-'to')::text")" "$B" 'rollback restores the exact pulse'
# --- bounded scan
Q <<'S'
insert into contributors(display_name) values ('פלוני אלמוני');
with w(p,r,o) as (values ('אבג',100,false),('דהו',100,true),('גבא',100,true),('זחט',100,true),('רעש',100,false),('פלוני אלמוני',100,false),('סוד סגור',100,true)) insert into gematria_words(phrase,ragil,created_at,is_published) select p,r,case when o then now()-interval '400 days' else now()-interval '1 day' end,p<>'סוד סגור' from w;
insert into bidim select id,phrase,m,v from gematria_words cross join (values ('רגיל',100),('מילוי',200),('אתבש',300)) x(m,v);
S
run 02-bounded-scan.apply.psql
is "$(Q -c "select bool_or(has_function_privilege(r,'fn_research_bounded_scan_v1(boolean,integer[])','execute')) from unnest(array['anon','authenticated','service_role']) r")" f 'nobody but the database owner can run it'
before=$(Q -c "select count(*) from research_objects")
is "$(Q -c "select (r->>'state')||' '||(r->>'candidates')||' '||(r->>'saved') from (select fn_research_bounded_scan_v1() r) x")" 'dry_run 2 0' 'default is a dry run: two pairs; anagram, noise, unpublished and named person are out'
is "$(Q -c "select count(*) from research_objects")/$(Q -c "select count(*) from scan_runs")" "$before/0" 'a dry run writes nothing'
is "$(Q -c "select (r->>'state')||' '||(r->>'saved') from (select fn_research_bounded_scan_v1(false) r) x")" 'saved 2' 'a saved run stores two'
is "$(Q -c "select string_agg(distinct status||'/'||privacy_scope,',') from research_objects where source_ref like 'bounded-scan:%'")" candidate/private 'every result is a private candidate'
is "$(Q -c "select fn_research_bounded_scan_v1(false)->>'why'")" weekly 'a second saved run in the same week is held'
Q -c "update scan_runs set created_at=now()-interval '8 days'; update gematria_words set created_at=now() where phrase='אבג'; update research_objects set status='rejected' where source_ref like 'bounded-scan:%'"
is "$(Q -c "select fn_research_bounded_scan_v1()->>'candidates'")" 0 'a rejected pair never comes back'
Q -c "insert into scan_runs(run_id,scan_type,created_at) select 'x'||i,'bounded_research_scan',now()-interval '9 days' from generate_series(1,3) i"
is "$(Q -c "select fn_research_bounded_scan_v1(false)->>'why'")" low_yield 'after four runs without one approval in five it stops'
Q -c "insert into research_objects(kind,statement,source,source_ref) select 'relation','p'||i,'discovery-engine','bounded-scan:t#'||i from generate_series(1,20) i"
is "$(Q -c "select fn_research_bounded_scan_v1(false)->>'why'")" waiting_for_review 'twenty waiting findings stop it'
if Q -c "select fn_research_bounded_scan_v1(true,array(select generate_series(1,13)))" >/dev/null 2>&1; then is ran refused 'focus'; else is refused refused 'more than twelve focus numbers are refused'; fi
run 02-bounded-scan.rollback.psql
is "$(Q -c "select to_regprocedure('fn_research_bounded_scan_v1(boolean,integer[])') is null")" t 'rollback removes the runner'
echo "$n checks PASS (isolated PostgreSQL)"
