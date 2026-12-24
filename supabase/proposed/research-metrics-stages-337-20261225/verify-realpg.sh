#!/usr/bin/env bash
# These two files on top of package 20A, in one throwaway PostgreSQL at the size of the live tables. No live address, no credentials; every row is invented.
# The server and its rows are those of package 20A's own test (everything above its first "vacuum analyze"), so both packages are tested on the same ground.
set -euo pipefail
ME=$(cd "$(dirname "$0")" && pwd); A="$ME/../research-activity-layers-337-20261224"
BASH_ARGV0="$A/verify-package-realpg.sh"; eval "$(sed '/^Q -c "vacuum analyze"/,$d' "$A/verify-package-realpg.sh")"
cp -R "$ME/." "$D/n"; chmod -R a+rX "$D"
Q <<'S'
alter table gematria_words add misratar bigint, add kadmi bigint, add updated_at timestamptz default now(); alter table research_contributions add updated_at timestamptz default now();
insert into gematria_methods values ('קדמי','kadmi','משולש',true,true),('ישן','ragil','ישן',false,true);
update gematria_words set updated_at=created_at, other_method=case when id::text<'8' or all_values && '{272,1237,454}'::bigint[] then 'רגיל' end;
insert into contributors(slug,display_name,wa_names) values ('kandro','בודק א','{"א בודק"}'),('levi','בודק ב','{}');
vacuum analyze;
S
run 01-readers.apply.psql; run 03-shared-readers.sql; run 04-findings-list.sql; run w/01-states.sql; run w/02-label.sql
FP="select md5(string_agg(p.oid::regprocedure||md5(pg_get_functiondef(p.oid))||coalesce(p.proacl::text,''),'|' order by p.oid::regprocedure::text)) from pg_proc p where pronamespace='public'::regnamespace and prokind='f'"
DATA="select md5(string_agg(x,'|' order by x)) from (select r::text x from research_objects r union all select g::text from gematria_words g union all select c::text from channel_updates c union all select k::text from research_contributions k) s"
all() { Q -c "delete from analytics_cache where producer='research_findings_v1'"; Q -c "set role anon; select research_findings_v1()${1:-}"; }
num() { Q -c "set role anon; select research_findings_v1('number','$1')$2"; }
sum() { Q -c "select (j->'stages'->>'research')::int+(j->>'partly_approved')::int+(j->>'awaiting_research')::int+(j->>'no_review')::int-(j->>'findings')::int from research_findings_v1($1) j"; }
F0=$(Q -c "$FP"); D0=$(Q -c "$DATA")
no 'the command room figures need the first file' run n/02-command-room-metrics.sql
is "$(Q -c "$FP")" "$F0" 'a refused file leaves nothing behind'
if [ "${1:-}" != time ]; then
# --- one expression, no method: the regular value 272, the researcher's own value 1237
W=00000000-0000-0000-0000-0000000d0001
Q -c "insert into gematria_words(id,phrase,ragil,kadmi,all_values,is_verified,is_published,source) values ('$W','הנה מקום פלא',272,1237,'{272,1237}',true,true,'בודק א')"
T0=$(all "->>'findings'"); N0=$(num 272 "->>'findings'"); M0=$(num 1237 "->>'findings'")
D1=$(Q -c "$DATA"); timed n/01-method-and-freshness.sql; timed n/02-command-room-metrics.sql
is "$(Q -c "$DATA")" "$D1" 'no row changed'; AD="set t.uid='00000000-0000-0000-0000-0000000000ad'; select admin_research_metrics_v1()"
a() { Q -c "$AD$1"; }
is "$(num 272 "->>'findings'")/$(num 1237 "->>'findings'")" "$((N0-1))/$M0" 'an expression without a method is counted under no number: not 272, and not 1237'
is "$(Q -c "select count(*) from fn_research_finding_records_v1(null) where rid='words:$W' and k like 'phrase:%' and research and not calc and here")" 1 'it is still one finding: approved as an expression, no value checked'
is "$(Q -c "set role anon; select research_findings_v1('researcher','kandro')->>'findings'")" 1 'and one finding of its researcher'
is "$(a "->'no_method'->'items'->0->>'phrase'")" 'הנה מקום פלא' 'the administrator sees it first in the follow-up list'
is "$(a "->'no_method'->'items'->0->'values'")" '[{"label": "רגיל", "value": 272, "method": "רגיל"}, {"label": "משולש", "value": 1237, "method": "קדמי"}]' 'with every value of the engine, for a person to choose'
B=$(all "->>'findings'")
# --- a method nobody knows, or one that is switched off, is no method
Q -c "update gematria_words set other_method='קדמי (משולש)' where id='$W'"; is "$(num 272 "->>'findings'")/$(a "->'no_method'->'items'->0->>'registered'")" "$((N0-1))/קדמי (משולש)" 'an unknown method name is not read as regular, and is shown as written'
Q -c "update gematria_words set other_method='ישן' where id='$W'"; is "$(num 272 "->>'findings'")" "$((N0-1))" 'nor is a method that was switched off'
Q -c "update gematria_words set other_method=null where id='$W'"
# --- the researcher's message states 1237: the word joins that finding and lends it nothing
CU=$(Q -c "insert into channel_updates(text,source,status,channel,contributor_id,ext_msg_id) select 'הודעה','auto','live','gilui-yomi',id,'m-kandro' from contributors where slug='kandro' returning id")
R=$(Q -c "insert into research_objects(kind,statement,value,source,source_ref,status,privacy_scope,engine_verified,engine_detail) values ('fact','הנה מקום פלא = 1237',1237,'channel_updates','channel_updates:$CU#1','candidate','public',true,'{\"claimed_expression\":\"הנה מקום פלא\"}') returning id")
is "$(num 1237 "->>'findings'")/$(num 272 "->>'findings'")/$(all "->>'findings'")" "$((M0+1))/$((N0-1))/$B" 'when a source states 1237, the same one finding stands under 1237 and the total does not grow'
E="select e->>'source'||':'||(e->>'state')||':'||(e->>'calc')||':'||coalesce(e->>'method','none') from jsonb_array_elements(research_findings_list_v1(1237,40)->'items') i, jsonb_array_elements(i->'evidence') e where i->>'text' like 'הנה מקום פלא%' order by 1"
is "$(Q -c "set role anon; $E" | tr '\n' ' ')" 'research:awaiting:true:none words:none:false:none ' 'both evidences are kept; the word brings no approval, no check and no method'
is "$(Q -c "select i->>'state'||(i->>'published') from jsonb_array_elements(research_findings_list_v1(1237,40)->'items') i where i->>'text' like 'הנה מקום פלא%'")" awaitingfalse 'so the finding still waits, and is not called published'
is "$(a "->'no_method'->'items'->0->>'stated'")" '[1237]' 'the follow-up list shows the value the source states'
is "$(a "->'writers'" | python3 -c "import json,sys; print(json.dumps([w for w in json.load(sys.stdin) if w['slug']=='kandro'][0]['waiting'],sort_keys=True))")" '{"all": 1, "closed": 0, "no_method": 1, "no_value": 0, "not_checked": 0, "ready": 0}' 'the researcher waits for one reason: the method'
# --- the method is registered: same finding, now with its value; the approval is the word's own
Q -c "update gematria_words set other_method='קדמי', updated_at=now() where id='$W'"
is "$(num 1237 "->>'findings'")/$(num 272 "->>'findings'")/$(all "->>'findings'")" "$((M0+1))/$((N0-1))/$B" 'registering the method changes no count: one finding before, one after'
is "$(Q -c "set role anon; $E" | tr '\n' ' ')" 'research:awaiting:true:none words:approved:true:משולש ' 'and now the word is approved, checked and named by its method'
Q -c "update research_objects set engine_detail=engine_detail||'{\"method\":\"קדמי\"}' where id='$R'"
is "$(a "->'writers'" | python3 -c "import json,sys; print([w for w in json.load(sys.stdin) if w['slug']=='kandro'][0]['waiting']['ready'])")" 1 'with its method the record is ready for a decision'
# --- approval, tree and publication: each its own answer, one finding, and the stored total follows
Q -c "delete from analytics_cache where producer='research_findings_v1'"; P0=$(Q -c "select research_findings_v1()#>>'{stages,promo}'"); Z0=$(a "->'findings'->>'ready'")
Q -c "update analytics_cache set payload=payload||jsonb_build_object('generated_at',now()-interval '61 seconds') where producer='research_findings_v1'"; G=$(Q -c "select research_findings_v1()->>'generated_at'")
is "$(Q -c "select research_findings_v1()->>'generated_at'")" "$G" 'after its first minute an unchanged answer is still served from store'
K=$(Q -c "select k from fn_research_finding_records_v1(null) where rid='research:$R'")
Q -c "update research_objects set status='approved', meta=jsonb_build_object('governance',jsonb_build_object('human_gate','ZURIEL','standing_approval',true,'published',false)) where id='$R'"
is "$(Q -c "select state||bool_or(promo) from (select fn_research_finding_state_v1(bool_or(research),bool_or(waits)) state,bool_or(promo) promo from fn_research_finding_records_v1(1237) where source='research' and rid='research:$R') x group by state")" approvedfalse 'approved is not published'
S0=$(a "->'routes'->>'standing'"); is "$(Q -c "select count(*) from research_objects where status in ('approved','canonical') and meta#>>'{governance,standing_approval}'='true'")" "$S0" 'a standing approval is counted by its own route'
C0=$(a "->>'closed_records'")
Q -c "insert into research_objects(kind,statement,value,source,source_ref,status,privacy_scope,engine_verified,meta) select 'fact','ראיה '||w,1237,'channel_updates','channel_updates:$CU#proof'||w,'approved','public_candidate',true,jsonb_build_object('ext',jsonb_build_object('corpus_admission',jsonb_build_object('matched_word_id',w))) from unnest(array['$W','00000000-0000-0000-0000-000000000000']) w"
is "$(a "->>'closed_records'")" "$((C0+1))" 'evidence kept behind a public expression is not called closed; without a public expression it is'
Q -c "delete from research_objects where statement in ('ראיה $W','ראיה 00000000-0000-0000-0000-000000000000')"
# publication of a second finding, that only the message states
R2=$(Q -c "insert into research_objects(kind,statement,value,source,source_ref,status,privacy_scope,engine_verified,engine_detail,meta) values ('fact','אור פלאי = 454',454,'channel_updates','channel_updates:$CU#2','approved','public',true,'{\"claimed_expression\":\"אור פלאי\",\"method\":\"רגיל\"}','{\"governance\":{\"standing_approval\":true,\"published\":false}}') returning id")
Q -c "delete from analytics_cache where producer='research_findings_v1'"; T1=$(Q -c "select research_findings_v1()#>>'{stages,promo}'")
is "$(a "->'findings'->>'ready'")" "$((Z0+1))" 'checked and approved, not published: it is in "ready"'
Q -c "update research_objects set meta=jsonb_set(meta,'{governance,published}','true') where id='$R2'"
is "$(Q -c "select research_findings_v1()#>>'{stages,promo}'")" "$T1" 'inside the first minute the stored answer is served'
Q -c "update analytics_cache set payload=payload||jsonb_build_object('generated_at',now()-interval '61 seconds') where producer='research_findings_v1'"
is "$(Q -c "set role anon; select research_findings_v1()#>>'{stages,promo}'")/$(a "->'findings'->>'ready'")" "$((T1+1))/$Z0" 'a minute later the publication is in the total, and it left "ready"'
is "$(Q -c "set role anon; select r->>'promo' from jsonb_array_elements(research_findings_v1()->'researchers') r where r->>'slug'='kandro'")/$(num 454 "->'stages'->>'promo'")" "2/$(Q -c "select count(distinct k) from fn_research_finding_records_v1(454) where here and promo")" 'the researcher and the number say the same'
# --- the same finding by two more ways, by the other researcher too, shown in many places
CV=$(Q -c "insert into channel_updates(text,source,status,channel,contributor_id,ext_msg_id) select 'עוד','auto','live','gilui-yomi',id,'m-levi' from contributors where slug='levi' returning id"); T2=$(all "->>'findings'")
Q -c "insert into research_objects(kind,statement,value,source,source_ref,status,privacy_scope,engine_verified,engine_detail) values ('fact','אור פלאי = 454',454,'channel_updates','channel_updates:$CV#1','approved','public',true,'{\"claimed_expression\":\"אור פלאי\",\"method\":\"רגיל\"}')"
Q -c "insert into gematria_words(phrase,ragil,all_values,is_verified,is_published,source,other_method) values ('אור פלאי',454,'{454}',true,true,'בודק ב','רגיל')"
is "$(all "->>'findings'")" "$T2" 'a finding of two researchers in three records is one finding'
TP=$(Q -c "select node_id from topic_cards limit 2"); ND=$(Q -c "insert into nodes(type,label) values ('number','454x') returning id"); for t in $TP; do Q -c "insert into edges(from_node,to_node,relation_type) values ('$t','$ND','converges_on')"; done
Q -c "update research_objects set promoted_node_id='$ND' where id='$R2'"
is "$(all "->>'findings'")/$(Q -c "select count(*) from jsonb_array_elements(research_findings_v1()->'by_topic') t join topic_cards c on c.slug=t->>'slug' where c.node_id in ($(echo $TP | sed "s/\([^ ]*\)/'\1'/g;s/ /,/g")) and (t->>'findings')::int>0")" "$T2/2" 'under two topics it is in both, and once in the total'
# --- one definition everywhere
is "$(sum "")/$(sum "'number','1237'")/$(sum "'number','786'")" 0/0/0 'the four approval answers are every finding, in every scope'
Q -c "delete from analytics_cache where producer='research_findings_v1'"
is "$(a "->'findings'" | python3 -c "import json,sys; f=json.load(sys.stdin); print(f['all'],f['calc'],f['approved'],f['partly'],f['published'],f['tree'])")" "$(Q -c "select concat_ws(' ',j->>'findings',j->'stages'->>'calc',j->'stages'->>'research',j->>'partly_approved',j->'stages'->>'promo',j->'stages'->>'tree') from research_findings_v1() j")" 'the command room and the public total are the same count'
is "$(Q -c "select count(*) from generate_series(1,2900) n(v) where v in (786,272,1237,454,417,98) and (research_findings_v1('number',v::text)->>'findings')<>(research_findings_list_v1(v,40)->>'findings')")" 0 'a list and its total agree'
is "$(Q -c "set t.uid='00000000-0000-0000-0000-0000000000ad'; select count(*) from jsonb_array_elements(admin_research_metrics_v1()->'writers') w where (select sum(v::int) from jsonb_each_text(w->'waiting') t(k,v) where k<>'all')<>(w->'waiting'->>'all')::int")" 0 'the reasons for waiting add up, for every researcher'
# --- closed material never reaches a public total
Q -c "insert into channel_updates(id,text,source,status,channel,contributor_id,private_reason,ext_msg_id) select '00000000-0000-0000-0000-0000000d00ff','סגור','auto','live','gilui-yomi',id,'personal','m-closed' from contributors where slug='kandro'" 2>/dev/null || true
no 'a visitor may not read the command room figures' Q -c "set role anon; select admin_research_metrics_v1()"
no 'nor may a member' Q -c "set t.uid='00000000-0000-0000-0000-0000000000be'; set role authenticated; select admin_research_metrics_v1()"
no 'nor the internal rules' Q -c "set role anon; select fn_research_word_method_v1('רגיל')"
is "$(all | grep -c 'phrase:\|no_method\|_mark\|_sig' || true)" 0 'the public answer says nothing about the follow-up list or its own storage'
is "$(cd "$D" && Q -f ACCEPTANCE.psql | grep -c '|t$')/$(cd "$D" && Q -f ACCEPTANCE-04.psql | grep -c '|t$')" 14/8 'the acceptance files of package 20A still pass'
else
run n/01-method-and-freshness.sql; run n/02-command-room-metrics.sql; Q -c "vacuum analyze"
Q <<'S'
create function pg_temp.t(q text, times int) returns text language plpgsql as $$ declare a timestamptz; x numeric[]:='{}'; begin for i in 1..times loop a:=clock_timestamp(); execute q; x:=x||round(extract(epoch from clock_timestamp()-a)::numeric*1000,1); end loop;
 return (select percentile_disc(0.5) within group (order by v)||' / '||max(v) from unnest(x) v); end $$;
select 'busiest number, totals:       '||pg_temp.t('select research_findings_v1(''number'',''786'')',9);
select 'busiest number, list of 12:   '||pg_temp.t('select research_findings_list_v1(786,12)',9);
select 'a quiet number, list of 12:   '||pg_temp.t('select research_findings_list_v1(1237,12)',9);
select 'all findings, first read:     '||pg_temp.t('delete from analytics_cache where producer=''research_findings_v1''; select research_findings_v1()',5);
select 'all, stored, first minute:    '||pg_temp.t('select research_findings_v1()',9);
select 'the mark alone:               '||pg_temp.t('select fn_research_findings_mark_v1()',9);
set t.uid='00000000-0000-0000-0000-0000000000ad';
select 'command room figures:         '||pg_temp.t('select admin_research_metrics_v1()',5);
S
a=$(date +%s%N); for i in $(seq 1 12); do Q -c "set role anon; select research_findings_v1()->>'findings'" >> "$T/many" & done; wait $(jobs -p) 2>/dev/null || true
is "$(sort -u "$T/many" | wc -l)/$(wc -l < "$T/many")" 1/12 'twelve visitors at once receive one and the same answer'
D1=$(Q -c "$DATA"); run n/02-command-room-metrics.rollback.sql; run n/01-method-and-freshness.rollback.sql
is "$(Q -c "$FP")" "$F0" 'after the undo every function and permission is that of package 20A, to the letter'
is "$(Q -c "$DATA")/$D1" "$D0/$D0" 'and no row was changed, by the files or by their undo'
run n/01-method-and-freshness.sql; run n/02-command-room-metrics.sql; no 'a file does not apply twice' run n/01-method-and-freshness.sql
fi
echo "$n checks PASS"
