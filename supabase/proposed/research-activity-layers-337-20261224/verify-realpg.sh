#!/usr/bin/env bash
# Runs the real apply/rollback files on a throwaway local PostgreSQL 16. No live address, no credentials, no production data.
# Real here (fixtures/, exact live texts of 24.12.2026): the pulse, fn_persist_discovery, the cache reader and versioner, the uid functions,
# the word value and word eligibility functions. Stand-ins: the letter calculators (read from a tiny bidim table) and fn_relation_candidate.
set -euo pipefail
SRC=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); cp -R "$SRC/." "$D/"; chmod -R a+rX "$D"; FN=$D/fixtures
PG=${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)}; T=$(mktemp -d); chmod 755 "$T"; [ "$(id -u)" != 0 ] || chown postgres "$T"
as() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$1"; else bash -c "$1"; fi; }
as "$PG/initdb -D $T/data -A trust -U postgres >/dev/null"; as "$PG/pg_ctl -D $T/data -o '-k $T -p 54411 -c listen_addresses=' -l $T/log -w start >/dev/null"
trap 'as "$PG/pg_ctl -D $T/data -m immediate stop >/dev/null" || true; rm -rf "$T" "$D"' EXIT
Q() { "$PG/psql" -h "$T" -p 54411 -U postgres -v ON_ERROR_STOP=1 -qtAX "$@"; }
n=0; is() { if [ "$1" = "$2" ]; then n=$((n+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
Q <<'S'
create role anon; create role authenticated; create role service_role; set check_function_bodies=off;
create table events(ts timestamptz,surface text,event_type text,session_id text,sod_id text,is_bot boolean default false,props jsonb default '{}');
create table crawl_daily(day date,bot text,bucket text,hits int,blocked boolean);
create table research_contributions(id uuid default gen_random_uuid(),origin text,intent text,research_state text,target_type text,target_id text,title text,gematria_claim jsonb,graph_node_id uuid,thread_hidden_at timestamptz,status text,created_at timestamptz default now(),deleted_at timestamptz,parent_id uuid,body text,author_contributor_id uuid,author_user_id uuid,author_name text);
create table posts(id serial,slug text,title text,tags text[],created_at timestamptz default now(),date timestamptz default now(),source text,home_hidden boolean);
create table els_records(id uuid primary key default gen_random_uuid(),title text default 'כותרת הצופן',status text,visibility text,home_hidden boolean,created_at timestamptz default now(),author_name text,corpus_id text,term_norm text,skip_distance int,start_index int,primary_number int,anchor_numbers int[]);
create table gallery_images(id uuid default gen_random_uuid(),image_url text,published smallint,min_tier smallint,curator_hidden boolean,wp_gallery_id int default 1);
create table edges(from_node uuid,to_node uuid,relation_type text default 'contains');
create table page_views(kind text); create table search_log(created_at timestamptz default now()); create table traffic_history(source text,granularity text,views bigint);
create table topic_cards_public(id int,slug text,node_id uuid);
create table channel_updates(id uuid primary key default gen_random_uuid(),contributor_id uuid,status text default 'live',expires_at timestamptz,channel text default 'torat-haremez',image_url text);
create table channel_update_group_proof(update_id uuid,held_at timestamptz);
create table contributors(id uuid default gen_random_uuid(),slug text,display_name text,wa_names text[],active boolean default true,merged_into uuid,locked boolean,building boolean,dossier_settings jsonb);
create table gematria_words(id uuid primary key default gen_random_uuid(),phrase text,ragil int,created_at timestamptz default now(),is_verified boolean default true,is_published boolean default true,is_encrypted boolean default false,source text,public_trend_approved boolean default false,node_id uuid,all_values int[],other_method text,visibility_tier smallint default 3,notes text);
create table gematria_blocklist(pattern text);
create table gematria_methods(method_key text,db_column text,display_label text,active boolean,in_engine boolean);
insert into gematria_methods values ('רגיל','ragil','רגיל',true,true);
create table bidim(word_id uuid,phrase text,method text,value bigint);
create table scan_runs(id bigserial,run_id text unique,scan_type text,params jsonb,items_scanned int,candidates_found int,diamonds_found int,notes text,created_at timestamptz default now());
create table analytics_cache(cache_key text primary key,payload jsonb,computed_at timestamptz,cache_kind text,producer text,producer_version text,input_identity text,expires_at timestamptz,billable_state text,invalidated_at timestamptz,invalidation_reason text,hit_count int default 0,last_hit_at timestamptz);
create table research_objects(id uuid primary key default gen_random_uuid(),created_at timestamptz not null default now(),kind text not null,statement text not null,terms text[] default '{}',value int,relates text[] default '{}',source text,source_ref text,contributor text,confidence int,engine_verified boolean,engine_detail jsonb,evidence text,status text not null default 'candidate',promoted_node_id uuid,parent_id uuid,meta jsonb default '{}',owner_person_id uuid,privacy_scope text not null default 'private');
create function fn_ti_clean_classification(a date,b date) returns table(session_id text,clean_classification text) language sql stable as $$ select distinct session_id,'human' from events $$;
create function fn_ti_surface2029(p text) returns text language sql immutable as $$ select 'page' $$;
create function heb_letter_key(t text) returns text language sql immutable as $$ select coalesce(string_agg(c,'' order by c),'') from regexp_split_to_table(translate(coalesce(t,''),'ךםןףץ','כמנפצ'),'') c where c between 'א' and 'ת' $$;
create function fn_method_version_snapshot(m text[]) returns jsonb language sql as $$ select null::jsonb $$;
do $$ declare r record; begin for r in select * from (values ('fn_ragil','רגיל'),('fn_miluy','מילוי'),('fn_misratar','מסתתר'),('kadmi_calc','קדמי'),('fn_gadol','גדול'),('fn_siduri','סידורי'),('atbash_calc','אתבש'),('fn_albam','אלבם'),('fn_ribua','ריבוע')) x(f,m) loop execute format('create function %I(p text) returns int language sql stable as $f$ select value::int from bidim where phrase=p and method=%L limit 1 $f$',r.f,r.m); end loop; end $$;
create function fn_relation_candidate(p_a text,p_b text) returns jsonb language sql stable as $$ select jsonb_build_object('noise_flags',case when p_a||p_b like '%רעש%' then '["x"]'::jsonb else '[]'::jsonb end,'engine_evidence',jsonb_agg(jsonb_build_object('method',x.method,'value',x.value,'normalized_rarity',0.001*length(x.method))),'engine_signal_components',jsonb_build_object('effective_independent_group_count',count(*))) from bidim x join bidim y on y.method=x.method and y.value=x.value where x.phrase=p_a and y.phrase=p_b $$;
S
for f in gematria_public_word_eligible gematria_word_method_value_v1 fn_research_source_uid fn_research_claim_uid analytics_cache_producer_version_v1 analytics_cache_get_v1 fn_persist_discovery; do { echo "set check_function_bodies=off;"; cat "$FN/$f.sql"; echo ";"; } | Q; done
Q -c "create unique index ro_uid on research_objects (fn_research_source_uid(source_ref), fn_research_claim_uid(statement)) where created_at >= '2026-08-29 21:00:00+00'::timestamptz"
{ echo "set check_function_bodies=off;"; cat "$D/fn_ti_activity_pulse2029.before.sql"; echo ";"
  echo "revoke all on function fn_ti_activity_pulse2029(integer) from public; create function research_pulse_2029(p_hours integer default 24) returns jsonb language sql security definer as 'select public.fn_ti_activity_pulse2029(p_hours)'; grant execute on function research_pulse_2029(integer) to anon;"; } | Q
Q <<'S'
insert into channel_updates(id,status,channel) values ('00000000-0000-0000-0000-000000000001','live','torat-haremez'),('00000000-0000-0000-0000-000000000002','live','torat-haremez'),('00000000-0000-0000-0000-000000000003','private','blaze-888');
insert into research_objects(kind,statement,source,source_ref,status,privacy_scope,engine_verified,created_at,meta) values
 ('claim','a','channel_updates','channel_updates:00000000-0000-0000-0000-000000000001#a1','approved','public',true,now()-interval '1 hour','{}'),
 ('claim','b','channel_updates','channel_updates:00000000-0000-0000-0000-000000000001#a2','approved','public',false,now()-interval '1 hour','{}'),
 ('claim','c','channel_updates','channel_updates:00000000-0000-0000-0000-000000000002#a1','candidate','public',true,now()-interval '1 hour','{}'),
 ('claim','d','channel_updates','channel_updates:00000000-0000-0000-0000-000000000002#a2','approved','private',true,now()-interval '1 hour','{}'),
 ('claim','e','channel_updates','channel_updates:00000000-0000-0000-0000-000000000002#a3','approved','public',true,now()-interval '1 hour','{"ext":{"personal_scope":{"scope":"person_only"}}}'),
 ('claim','g','channel_updates','channel_updates:00000000-0000-0000-0000-000000000003#a1','approved','public',true,now()-interval '1 hour','{}'),
 ('claim','f','channel_updates','channel_updates:00000000-0000-0000-0000-000000000001#a4','canonical','public',true,now()-interval '60 days','{}');
S
run() { (cd "$D" && Q -f "$1" >/dev/null); }
B=$(Q -c "select (fn_ti_activity_pulse2029(24)-'computed_at'-'from'-'to')::text")
is "$(Q -c "select fn_ti_activity_pulse2029(24) ? 'agents'")" f 'before: the pulse has no agent layer'
run 01-readers.apply.psql
is "$(Q -c "select fn_ti_activity_pulse2029(24)->'agents'")" '{"findings": 2, "verified": 1, "materials": 2}' 'two open materials with a public finding, two approved findings, one verified; private, closed-source, waiting and person-only rows are not findings; the old cached row is not served'
is "$(Q -c "begin; update research_objects set privacy_scope='private'; delete from analytics_cache; select fn_ti_activity_pulse2029(24)->'agents'; rollback")" '{"findings": 0, "verified": 0, "materials": 0}' 'a window of private research only answers exactly like an empty one'
is "$(Q -c "select (fn_ti_activity_pulse2029(24)-'computed_at'-'from'-'to'-'agents')::text")" "$B" 'every existing pulse key is unchanged'
is "$(Q -c "select has_function_privilege('anon','fn_ti_activity_pulse2029(integer)','execute')::text||has_function_privilege('anon','research_pulse_2029(integer)','execute')::text")" falsetrue 'grants unchanged'
if run 01-readers.apply.psql 2>/dev/null; then is applied refused 'second apply'; else is refused refused 'a second apply stops at the version gate'; fi
# --- shared readers: every case is one finding, so an expected count can be read off this list
Q <<'S'
delete from research_objects; delete from channel_updates; delete from contributors;
insert into contributors(id,slug,display_name,wa_names,dossier_settings) values
 ('00000000-0000-0000-0000-00000000000a','aleph','חוקר א','{}','{}'),('00000000-0000-0000-0000-00000000000b','bet','חוקר ב','{}','{}'),
 ('00000000-0000-0000-0000-00000000000c','hidden','חוקר נסתר','{}','{"visibility":"private"}');
insert into channel_updates(id,contributor_id) values ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-00000000000c');
insert into research_objects(kind,statement,value,source,source_ref,status,privacy_scope,engine_verified,promoted_node_id,created_at,contributor,engine_detail,meta)
select 'fact',v.s,v.n,'channel_updates','channel_updates:00000000-0000-0000-0000-00000000000'||v.u,v.st,v.p,v.ev,v.node::uuid,now()-v.age::interval,'חוקר א',v.ed::jsonb,v.m::jsonb from (values
 ('שלום = 376',376,'1#a1','approved','public',true,null,'1 day','{}','{}'),            -- 1  א, also a word of ב
 ('שלום  =  376',376,'2#a1','candidate','public',null,null,'2 days','{}','{}'),        --    the same finding from ב, waiting: partly approved, neither approved nor counted twice
 ('ניסוח אחר לגמרי',358,'1#a2','canonical','public',true,'00000000-0000-0000-0000-0000000000ff','3 days','{"claimed_expression":"משיח"}','{"governance":{"published":true}}'),  -- 2
 ('רעיון שממתין',null,'2#a2','candidate','public',null,null,'60 days','{}','{}'),       -- 3  waiting
 ('של חוקר נסתר',358,'3#a1','approved','public',false,null,'1 day','{}','{}'),          -- 4  counted, never named, even though the free text names א
 ('פרטי',358,'1#a3','approved','private',true,null,'1 day','{}','{}'),
 ('אישי',358,'1#a4','approved','public',true,null,'1 day','{}','{"ext":{"personal_scope":{"scope":"person_only"}}}'),
 ('נדחה',358,'1#a5','rejected','public',true,null,'1 day','{}','{}'),
 ('מקור שנמחק',358,'9#a1','approved','public',true,null,'1 day','{}','{}')) v(s,n,u,st,p,ev,node,age,ed,m);
delete from gematria_words;
insert into gematria_words(phrase,ragil,all_values,source,is_verified,is_published,is_encrypted,created_at) values
 ('שלום',376,'{376}','חוקר ב',true,true,false,now()),('משיח',358,'{358}','contribution:חוקר א',true,true,false,now()),
 ('נחש',358,'{358}','חוקר א',true,true,false,now()),        -- 5
 ('ממתין',500,'{500}','חוקר א',false,false,false,now()),('מוצפן',501,'{501}','חוקר א',true,true,true,now()),('חסום',502,'{502}','חוקר א',true,true,false,now()),
 ('בסיס',72,'{72}','excel_import',true,true,false,now()),('נסתר',710,'{710}','חוקר נסתר',true,true,false,now());
insert into gematria_blocklist values ('חסום');
insert into els_records(status,visibility,author_name,corpus_id,term_norm,skip_distance,start_index,primary_number,anchor_numbers) values
 ('published','public','חוקר ב','torah','משיח',50,7,358,'{}'),('published','public','חוקר א','torah','משיח',50,7,358,'{}'),  -- 6 one cipher, two rows
 ('published','public','חוקר א',null,null,50,null,1,'{358}'),                                                              -- 7 no exact position recorded
 ('hidden','public','חוקר א',null,null,1,null,358,'{}'),('published','private','חוקר א',null,null,1,null,358,'{}');
insert into research_contributions(origin,intent,status,research_state,author_contributor_id,body,gematria_claim,target_type,target_id,parent_id,deleted_at,thread_hidden_at,created_at) values
 ('number','חידוש','approved','validated','00000000-0000-0000-0000-00000000000b','תרומה','{}','number','358',null,null,null,now()),  -- 8
 ('openweb','תצפית','approved','idea',null,'שיחה','{}',null,null,null,null,null,now()),('auto-post','מקור','published','published','00000000-0000-0000-0000-00000000000a','מראה','{"phrase":"x","value":"358"}',null,null,null,null,null,now()),
 ('number','חידוש','hidden','validated','00000000-0000-0000-0000-00000000000b','מוסתר','{}','number','358',null,null,null,now()),('number','חידוש','approved','validated','00000000-0000-0000-0000-00000000000b','נמחק','{}','number','358',null,now(),null,now()),
 ('number','חידוש','approved','validated','00000000-0000-0000-0000-00000000000b','שרשור מוסתר','{}','number','358',null,null,now(),now());
insert into gallery_images(image_url,published,min_tier,curator_hidden) values ('a',1,0,false),('a',1,0,false),('b',1,0,null),('c',0,0,false),('d',1,2,false),('e',1,0,true);
S
run 03-shared-readers.sql
J() { Q -c "select $2 from (select research_findings_v1($1) j) x"; }
is "$(J "" "(j->>'records')||' '||(j->>'findings')")" '12 8' 'twelve public records are eight findings; private, person-only, rejected, orphan, waiting word, encrypted, blocked, base corpus, discussion, mirror, hidden and deleted never enter'
is "$(J "" "j->'stages'")" '{"calc": 4, "tree": 1, "promo": 6, "intake": 8, "research": 4}' 'each stage is counted from its own evidence'
is "$(J "" "concat_ws(' ',j->'stages'->>'research',j->>'partly_approved',j->>'awaiting_research',j->>'no_review',(j->'stages'->>'research')::int+(j->>'partly_approved')::int+(j->>'awaiting_research')::int+(j->>'no_review')::int=(j->>'findings')::int)")" '4 1 1 2 t' 'approved, partly approved, awaiting and never reviewed add up to every finding'
is "$(Q -c "select string_agg(state||' '||n, ',' order by state) from (select state, count(*) n from (select fn_research_finding_state_v1(bool_or(research),bool_or(waits)) state from fn_research_finding_records_v1() group by k having bool_or(here)) f group by 1) x")" 'approved 4,awaiting 1,none 2,partly 1' 'a list that groups the same records says exactly what the total says'
is "$(Q -c "select string_agg(source||':'||state, ',' order by source, state) from fn_research_finding_records_v1(376)")" 'research:approved,research:awaiting,words:approved' 'and beside each record its own state'
is "$(Q -c "explain select * from fn_research_finding_records_v1(376)" | grep -c 'Function Scan on fn_research_finding_records_v1')" 0 'the planner reads the records as part of the calling query, so one number stays a small read'
is "$(J "" "concat_ws(' ',j->'evidence'->>'approved',j->'evidence'->>'awaiting',j->'evidence'->>'no_review')")" '7 2 3' 'each of the twelve records keeps its own state'
is "$(J "'number','376'" "concat_ws(' ',j->>'findings',j->'stages'->>'research',j->>'partly_approved',j->>'awaiting_research',j->'evidence'->>'approved',j->'evidence'->>'awaiting')")" '1 0 1 0 2 1' 'two approved evidences and one waiting: one finding, partly approved, and the waiting one stays waiting'
is "$(J "" "(j->>'awaiting_research')||' '||(j->>'in_several_sources')")" '1 2' 'one finding waits; the two kept by two sources are counted once'
is "$(J "" "j->'sources'")" '{"words": 3, "ciphers": 2, "research": 4, "contributions": 1}' 'a shared finding is listed under both of its sources'
is "$(J "" "(select string_agg((r->>'slug')||':'||(r->>'findings'),',') from jsonb_array_elements(j->'researchers') r)")" 'aleph:5,bet:4' 'a finding of two researchers belongs to both; the private profile is not named, by its link or by its free text'
is "$(J "" "(j->>'credited')||' '||(j->>'documents')")" '7 2' 'credited findings and distinct public documents'
is "$(J "" "((j->'added'->>'month')::int <= (j->>'findings')::int)")" t 'a period never exceeds the total'
is "$(J "'number','358'" "(j->>'findings')||' '||(j->'stages'->>'research')||' '||(j ? 'researchers')")" '6 4 false' 'one number: only its own findings, and no researcher list'
is "$(J "'number','376'" "(j->>'records')||' '||(j->>'findings')")" '3 1' 'one number: three records of one finding'
is "$(J "'researcher','aleph'" "(j->>'findings')")/$(J "'researcher','bet'" "(j->>'findings')")" 5/4 'one researcher: the same count as in the list'
is "$(Q -c "select count(*) from (values (research_findings_v1('researcher','hidden')),(research_findings_v1('researcher','nobody')),(research_findings_v1('number','0')),(research_findings_v1('number','9999999999')),(research_findings_v1('number','1;x')),(research_findings_v1('all','x')),(research_findings_v1('other','1')),(research_findings_v1(null,null))) v(x) where x is null")" 8 'a private profile answers like an unknown one; malformed questions answer nothing'
is "$(Q -c "select count(*)||' '||count(*) filter (where cache_key like '%number%') from analytics_cache where producer='research_findings_v1'")" '3 0' 'the existing memo holds the whole and the two researchers, never a number'
Q -c "update research_objects set status='approved' where status='candidate'"
is "$(J "" "j->>'awaiting_research'")" 1 'within ten minutes the stored answer is served'
Q -c "update contributors set dossier_settings='{\"visibility\":\"private\"}' where slug='bet'"
is "$(J "" "(select string_agg(r->>'slug',',') from jsonb_array_elements(j->'researchers') r)")" aleph 'a profile that turns private leaves the stored answer at once'
# --- the list reads the same core (file 04): the same findings, the same states, each evidence with its own
Q -c "update research_objects set status='candidate' where statement='שלום  =  376'; delete from analytics_cache; update contributors set dossier_settings='{}' where slug='bet'"
if (cd "$D" && sed 's/fn_research_finding_state_v1/fn_missing_state/g' 04-findings-list.sql | Q -f - >/dev/null 2>&1); then is applied refused 'gate'; else is refused refused 'the list does not apply without the core'; fi
run 04-findings-list.sql
is "$(Q -c "select bool_and((l->>'findings')=(t->>'findings') and jsonb_array_length(l->'items')=(t->>'findings')::int and l->'next'='null'::jsonb
   and (select count(*) from jsonb_array_elements(l->'items') i where i->>'state'='approved')=(t->'stages'->>'research')::int and (select count(*) from jsonb_array_elements(l->'items') i where i->>'state'='partly')=(t->>'partly_approved')::int
   and (select count(*) from jsonb_array_elements(l->'items') i where i->>'state'='awaiting')=(t->>'awaiting_research')::int and (select count(*) from jsonb_array_elements(l->'items') i where i->>'state'='none')=(t->>'no_review')::int
   and (select count(*) from jsonb_array_elements(l->'items') i, jsonb_array_elements(i->'evidence'))=(t->>'records')::int and (select count(*) from jsonb_array_elements(l->'items') i, jsonb_array_elements(i->'evidence') e where e->>'state'='awaiting')=(t->'evidence'->>'awaiting')::int
   and (select count(*) from jsonb_array_elements(l->'items') i where (i->>'calc')::boolean)=(t->'stages'->>'calc')::int and (select count(*) from jsonb_array_elements(l->'items') i where i->>'tree' is not null)=(t->'stages'->>'tree')::int)||' '||count(*)
   from (select research_findings_list_v1(v,40) l, research_findings_v1('number',v::text) t from unnest(array[1,72,358,376,500,501,502,710]) v) x")" 'true 8' 'list and totals agree on every number: findings, four states, records, each evidence, calculation and tree'
is "$(Q -c "select concat_ws(' ',i->>'state',i->>'text',jsonb_array_length(i->'researchers'),(select string_agg((e->>'source')||':'||(e->>'state'),',' order by e->>'source',e->>'state') from jsonb_array_elements(i->'evidence') e)) from (select research_findings_list_v1(376)->'items'->0 i) x")" 'partly שלום = 376 2 research:approved,research:awaiting,words:approved' 'one finding, two researchers, three evidences: the waiting one stays waiting'
is "$(Q -c "with recursive p as (select 1 n, research_findings_list_v1(358,2) j union all select n+1, research_findings_list_v1(358,2,j->>'next') from p where j->>'next' is not null and n<9) select count(distinct i->>'key')||' '||count(*)||' '||max(n) from p, jsonb_array_elements(j->'items') i")" '6 6 3' 'pages: every finding once, none lost, and it ends'
is "$(Q -c "select count(*) from (values (research_findings_list_v1(null)),(research_findings_list_v1(0)),(research_findings_list_v1(-5)),(research_findings_list_v1(358,5,'x')),(research_findings_list_v1(358,5,'2026-13-99|'||md5('a')))) v(x) where x is null")|$(Q -c "select jsonb_array_length(research_findings_list_v1(358,9999)->'items')||(research_findings_list_v1(999999)->>'findings')")" '5|60' 'malformed questions answer nothing; an unknown number is an empty list'
is "$(Q -c "select (replace(research_findings_list_v1(358,40)::text,'של חוקר נסתר','') ~ 'hidden|חוקר נסתר|פרטי|אישי|נדחה|נמחק|מוסתר|חסום')")" f 'nothing private, personal, rejected, hidden or deleted, and no private profile, by slug or by name'
Q -c "update channel_updates set image_url='https://x/a.jpg' where id='00000000-0000-0000-0000-000000000001'"
M() { Q -c "select concat_ws(' ',coalesce(i->>'image','-'),coalesce(e->'origin'->>'id','-')) from (select research_findings_list_v1(376)->'items'->0 i) x, jsonb_array_elements(i->'evidence') e where e->>'source'='research' and e->>'state'='approved'"; }
m1=$(M); Q -c "update channel_updates set status='private' where id='00000000-0000-0000-0000-000000000001'"; m2=$(M); Q -c "update channel_updates set status='live',image_url='storage-object:1' where id='00000000-0000-0000-0000-000000000001'"; m3=$(M)
is "$m1|$m2|$m3" 'https://x/a.jpg 00000000-0000-0000-0000-000000000001|- -|- 00000000-0000-0000-0000-000000000001' 'a picture and a message id are given only when the message is open; a stored file reference never leaves'
is "$(Q -c "select has_function_privilege('anon','research_findings_list_v1(integer,integer,text)','execute')::text||has_function_privilege('anon','fn_research_finding_records_v1(integer)','execute')::text||(select bool_or(a.grantee=0) from pg_proc p, aclexplode(p.proacl) a where p.proname='research_findings_list_v1')::text")" truefalsefalse 'one proposed grant, none to PUBLIC, and the core stays closed'
is "$(Q -c "set role anon; select jsonb_array_length(research_findings_list_v1(358)->'items')")" 6 'a visitor reads the list without reading any table'
is "$(Q -c "begin; insert into research_objects(kind,statement,value,source,source_ref,status,privacy_scope,created_at) values
 ('fact',E'צלצלו 052-000-0000 או 0500000000, @972500000000 @123456789012345 a.b@example.com https://chat.whatsapp.com/AbC1 · 160+105+120+105=490 · 1820','376','channel_updates','channel_updates:00000000-0000-0000-0000-000000000001#z','approved','public',now()),
 ('fact','מספר השטר 100-3-00184 = 377','377','channel_updates','channel_updates:00000000-0000-0000-0000-000000000001#y','approved','public',now());
 select (l::text !~ '0520000000|052-000|05000|97250|123456789|example.com|whatsapp')||' '||(l::text like '%160+105+120+105=490 · 1820%')||' '||(l->>'findings')||' '||(l::text ~ 'פרט קשר')||' '||(research_findings_list_v1(377)::text like '%100-3-00184%') from (select research_findings_list_v1(376,40) l) x; rollback")" 'true true 2 true true' 'contact details in a wording are never shown; sums, serial numbers and the count stay as they are'
is "$(cd "$D" && Q -f ACCEPTANCE-04.psql | grep -c '|t$')/$(grep -c "' as check\|^union all select" "$D/ACCEPTANCE-04.psql")" 8/8 'the acceptance file of the list passes'
run 04-findings-list.rollback.sql
is "$(Q -c "select to_regprocedure('research_findings_list_v1(integer,integer,text)') is null and to_regprocedure('fn_research_finding_records_v1(integer)') is not null")" t 'the list leaves alone; the core stays'
Q -c "update channel_updates set image_url=null; update contributors set dossier_settings='{\"visibility\":\"private\"}' where slug='bet'; update research_objects set status='approved' where status='candidate'; delete from analytics_cache"
# --- one new finding through its whole life (number 611, read live: a number is not stored). records findings | intake calc research tree promo | sources
Q -c "update contributors set dossier_settings='{}' where slug='bet'"
F() { Q -c "select (j->>'records')||' '||(j->>'findings')||' | '||(s->>'intake')||(s->>'calc')||(s->>'research')||(s->>'tree')||(s->>'promo')||' | '||(j->'sources'->>'research')||(j->'sources'->>'words')||(j->'sources'->>'ciphers')||(j->'sources'->>'contributions') from (select j, j->'stages' s from (select research_findings_v1('number','611') j) y) x"; }
C=20000000-0000-0000-0000-000000000001
P() { Q -c "select (j->'totals')::text||(j->'activity')::text from (select fn_ti_activity_pulse2029(24) j) x"; }
P0=$(P)
Q -c "insert into research_contributions(id,origin,intent,status,research_state,author_contributor_id,body,gematria_claim,target_type,target_id,created_at) values ('$C','community','חידוש','pending','raw','00000000-0000-0000-0000-00000000000a','הודעה: תורה זה 611','{\"claim\":\"תורה = 611\",\"value\":\"611\"}','number','611',now())"
is "$(F)" '0 0 | 00000 | 0000' 'life: a message waiting for display is not public and is not counted'
Q -c "update research_contributions set status='approved' where id='$C'"
is "$(F)" '1 1 | 10001 | 0001' 'life: received and shown: one finding, no approval claimed'
Q -c "update research_contributions set gematria_claim=gematria_claim||'{\"verified\":true}' where id='$C'"
is "$(F)" '1 1 | 11001 | 0001' 'life: its calculation is verified: only that stage moves'
Q -c "insert into research_objects(kind,statement,value,source,source_ref,status,privacy_scope,contributor) values ('fact','תורה = 611',611,'channel_updates','channel_updates:00000000-0000-0000-0000-000000000002#life','candidate','public','x')"
is "$(F)" '2 1 | 11001 | 1001' 'life: another researcher sends the same finding: two records, still one finding'
H() { Q -c "select concat_ws(' ',j->>'findings',j->'stages'->>'research',j->>'partly_approved',j->>'awaiting_research',j->>'no_review') from (select research_findings_v1('number','611') j) x"; }
is "$(H)" '1 0 0 1 0' 'life: one record waits and none is approved: awaiting'
Q -c "update research_contributions set research_state='validated' where id='$C'"
is "$(H)" '1 0 1 0 0' 'life: approved in one place only: partly approved, not approved'
Q -c "update research_objects set status='approved' where source_ref like '%#life'"
is "$(H)" '1 1 0 0 0' 'life: the waiting record is decided too: approved'
is "$(F)" '2 1 | 11101 | 1001' 'life: approved in both places: approved once'
Q -c "update research_objects set promoted_node_id=gen_random_uuid(),status='canonical' where source_ref like '%#life'; update research_contributions set graph_node_id=gen_random_uuid() where id='$C'"
is "$(F)" '2 1 | 11111 | 1001' 'life: placed in the tree from both: once'
Q -c "insert into gematria_words(phrase,ragil,all_values,source,notes) values ('תורה',611,'{611}','חוקר א','קודם מממצא-וואטסאפ ($C)')"
is "$(F)" '3 1 | 11111 | 1101' 'life: promoted to the corpus: three records in three sources, one finding'
Q -c "update research_contributions set status='hidden' where id='$C'; update research_objects set status='rejected' where source_ref like '%#life'"
is "$(F)" '1 1 | 11101 | 0100' 'life: hidden and rejected records leave, with the stage only they proved'
Q -c "update research_contributions set status='approved' where id='$C'; update research_objects set status='canonical' where source_ref like '%#life'"
is "$(P)" "$P0" 'life: no step of a finding is an activity of people'
# a message with two expressions and its promotion, through the wizard and through the researcher page
Q -c "insert into research_contributions(id,origin,intent,status,research_state,author_contributor_id,body,gematria_claim,target_type,target_id,created_at) values ('20000000-0000-0000-0000-000000000002','beit_midrash','חידוש','approved','validated','00000000-0000-0000-0000-00000000000a','שני ביטויים','{\"claim\":\"גבורות = 617 = ברכות\",\"value\":\"617\"}','number','617',now())"
N() { Q -c "select (j->>'records')||' '||(j->>'findings') from (select research_findings_v1('number','$1') j) x"; }
is "$(N 617)" '1 1' 'a message with two expressions is one finding'
Q -c "insert into gematria_words(phrase,ragil,all_values,source) values ('גבורות',617,'{617}','wizard:חוקר א')"
is "$(N 617)" '2 2' 'one of the two enters the corpus: the message still says something more'
Q -c "insert into gematria_words(phrase,ragil,all_values,source) values ('ברכות',617,'{617}','contributor:bet')"
is "$(N 617)" '3 2' 'both are findings now: the message is their evidence, not a third finding'
# a message about two numbers: אבא=4, אמא=42. Each number gets its own finding, and the message is not a second one in either
Q -c "insert into research_contributions(id,origin,intent,status,research_state,author_contributor_id,body,gematria_claim,target_type,target_id,created_at) values ('20000000-0000-0000-0000-000000000003','beit_midrash','חידוש','approved','raw','00000000-0000-0000-0000-00000000000a','אבא ואמא','{\"claim\":\"אבא = 4, אמא = 42\"}','number','4',now())"
is "$(N 4)|$(N 42)" '1 1|0 0' 'a message about two numbers starts as one finding, at the number it was written on'
Q -c "insert into gematria_words(phrase,ragil,all_values,source) values ('אבא',4,'{4}','חוקר א')"
is "$(N 4)|$(N 42)" '2 2|0 0' 'one of its expressions enters the corpus: the message still says something more'
Q -c "insert into gematria_words(phrase,ragil,all_values,source) values ('אמא',42,'{42}','חוקר א')"
is "$(N 4)|$(N 42)" '2 1|1 1' 'both expressions are findings: the number page counts what the total counts'
# --- only what a visitor may open is counted (number 613). Every row below is marked public and approved; the source decides
Q <<'X'
insert into channel_updates(id,contributor_id,status,expires_at) values ('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-00000000000a','live',null),('00000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-00000000000a','private',null),
 ('00000000-0000-0000-0000-000000000013','00000000-0000-0000-0000-00000000000a','off',null),('00000000-0000-0000-0000-000000000014','00000000-0000-0000-0000-00000000000a','hidden',null),('00000000-0000-0000-0000-000000000015','00000000-0000-0000-0000-00000000000a','live',now()-interval '1 hour');
insert into posts(id,slug,tags) values (901,'open','{}'),(902,'draft','{טיוטה}');
insert into gallery_images(id,image_url,published,min_tier,curator_hidden) values ('00000000-0000-0000-0000-000000000021','p',1,0,false),('00000000-0000-0000-0000-000000000022','q',1,2,false);
insert into research_objects(kind,statement,value,source_ref,status,privacy_scope,contributor) select 'fact','מקור '||x,613,x,'approved','public','חוקר א' from unnest(array['channel_updates:00000000-0000-0000-0000-000000000011#p','channel_updates:00000000-0000-0000-0000-000000000012#p',
 'channel_updates:00000000-0000-0000-0000-000000000013#p','channel_updates:00000000-0000-0000-0000-000000000014#p','channel_updates:00000000-0000-0000-0000-000000000015#p','posts:901','posts:902','gallery_images:00000000-0000-0000-0000-000000000021','gallery_images:00000000-0000-0000-0000-000000000022','conversation:1','wa_bot_log:1']) x;
insert into research_objects(kind,statement,value,source_ref,status,privacy_scope,contributor) values ('fact','פרטי לגמרי',613,'channel_updates:00000000-0000-0000-0000-000000000011#q','approved','private','חוקר א');
insert into research_contributions(origin,intent,status,research_state,author_contributor_id,body,target_type,target_id) values ('whatsapp_dm','חידוש','published','validated','00000000-0000-0000-0000-00000000000a','הודעה פרטית','number','613');
delete from analytics_cache where producer='research_findings_v1';
X
is "$(N 613)" '5 5' 'an open message, a message whose time in "now" ended, a message waiting for processing, an open post and image count; off, hidden, draft, closed image, chat, a private message and private research do not'
S613() { Q -c "update channel_updates set $1 where id='00000000-0000-0000-0000-000000000012'"; N 613; }
is "$(S613 "status='intake'")|$(S613 "status='merged'")|$(S613 "status='active'")" '5 5|5 5|4 4' 'waiting and merged count under their new names; an unknown state does not'
is "$(S613 "status='private',channel='blaze-888'")|$(S613 "status='intake'")|$(S613 "channel=null")" '4 4|4 4|4 4' 'a group whose opening was not decided does not count, whatever its state'
Q -c "alter table channel_updates add column private_reason text"
is "$(S613 "status='private',channel='torat-haremez',private_reason='hide_request'")|$(S613 "private_reason=null")" '4 4|5 5' 'a message withheld for a recorded reason leaves the count, and returns when the reason is lifted'
Q -c "insert into channel_update_group_proof values ('00000000-0000-0000-0000-000000000012',now())"
is "$(N 613)" '4 4' 'a message the administrator holds does not count'
Q -c "delete from channel_update_group_proof"
is "$(Q -c "select count(*) from fn_research_open_findings_v1() where value=613")/$(Q -c "select has_function_privilege('anon','fn_research_open_findings_v1()','execute')::text||has_function_privilege('authenticated','fn_research_open_findings_v1()','execute')::text")" 5/falsefalse 'the one rule answers the same rows to every reader and no visitor may call it' 
A0=$(J "'researcher','aleph'" "j->>'findings'"); Q -c "update channel_updates set status='hidden' where id='00000000-0000-0000-0000-000000000011'; delete from analytics_cache where producer='research_findings_v1'"
is "$((A0-$(J "'researcher','aleph'" "j->>'findings'")))|$(N 613)" '1|4 4' 'a message that is hidden leaves the researcher count and the total'
Q -c "update channel_updates set status='live' where id='00000000-0000-0000-0000-000000000011'"
# --- a future cut by topic reads the one tree: a finding under two topics is one finding in the total
Q <<'X'
update research_objects set promoted_node_id='00000000-0000-0000-0000-0000000000e1' where source_ref='posts:901'; update research_objects set promoted_node_id='00000000-0000-0000-0000-0000000000e2' where source_ref='gallery_images:00000000-0000-0000-0000-000000000021';
insert into edges values ('00000000-0000-0000-0000-0000000000e1','00000000-0000-0000-0000-0000000000f1'),('00000000-0000-0000-0000-0000000000f2','00000000-0000-0000-0000-0000000000e1'),('00000000-0000-0000-0000-0000000000e2','00000000-0000-0000-0000-0000000000f2');
do $x$ declare f text; g text; t text; begin
 foreach t in array array['f1','f2','f1f2'] loop
  f := replace(pg_get_functiondef('research_findings_v1(text,text)'::regprocedure),'research_findings_v1','topic_probe_'||t);
  g := replace(f,'where here and (v_cid is null or v_cid = any(cids))',format($q$where here and exists (select 1 from edges e where (e.from_node = any(nodes) and right(e.to_node::text,2) = any(%1$L)) or (e.to_node = any(nodes) and right(e.from_node::text,2) = any(%1$L)))$q$, case when t='f1f2' then '{f1,f2}' else '{'||t||'}' end::text[]));
  if g = f then raise exception 'the cut point moved'; end if; execute g;
 end loop; end $x$;
X
is "$(Q -c "select string_agg(j->>'findings',' ') from (values (topic_probe_f1('number','613')),(topic_probe_f2('number','613')),(topic_probe_f1f2('number','613')),(research_findings_v1('number','613'))) v(j)")" '1 2 2 5' 'topics through the one tree: one and two findings, two together and not three, and the total does not move'
# --- the count by topic, in the one answer
Q -c "insert into topic_cards_public values (1,'t1','00000000-0000-0000-0000-0000000000f1'),(2,'t2','00000000-0000-0000-0000-0000000000f2'),(3,'t3',null); update edges set from_node='00000000-0000-0000-0000-0000000000f1',to_node='00000000-0000-0000-0000-0000000000e1' where to_node='00000000-0000-0000-0000-0000000000f1'; update edges set from_node='00000000-0000-0000-0000-0000000000f2',to_node='00000000-0000-0000-0000-0000000000e2' where to_node='00000000-0000-0000-0000-0000000000f2'; insert into edges values ('00000000-0000-0000-0000-0000000000f2','00000000-0000-0000-0000-0000000000e1','contains'),('00000000-0000-0000-0000-0000000000f1','00000000-0000-0000-0000-0000000000e2','candidate_link')"
T() { Q -c "select (j->>'findings')||' '||coalesce((select string_agg((t->>'slug')||':'||(t->>'findings')||':'||(t->>'research'),',') from jsonb_array_elements(j->'by_topic') t),'-') from (select research_findings_v1() j) x"; }
total=$(J "" "j->>'findings'")
is "$(T)" "$total t2:2:2,t1:1:1" 'by topic: a finding under two topics is one in each, a link written twice is one, another kind of link does not count, and the total does not move'
Q -c "delete from topic_cards_public where slug='t2'"
is "$(T)" "$total t1:1:1" 'a topic that stops being public leaves the stored answer at once'
Q -c "delete from topic_cards_public"
Q -c "drop function topic_probe_f1(text,text); drop function topic_probe_f2(text,text); drop function topic_probe_f1f2(text,text); delete from research_objects where value=613; delete from analytics_cache where producer='research_findings_v1'"
Q -c "delete from analytics_cache where producer='research_findings_v1'"
is "$(Q -c "select bool_and((r->>'findings')=(x->>'findings') and (r->>'research')=(x->'stages'->>'research') and (r->>'partly')=(x->>'partly_approved') and (r->>'promo')=(x->'stages'->>'promo'))::text||' '||count(*) from (select r, research_findings_v1('researcher',r->>'slug') x from jsonb_array_elements(research_findings_v1()->'researchers') r) y")" 'true 2' 'a researcher alone and in the list agree, stage by stage'
# --- a future cut is one condition on the one list: a throwaway copy, cut by source, period and researcher together
Q <<'S'
do $x$ declare f text := pg_get_functiondef('research_findings_v1(text,text)'::regprocedure); g text; begin
 f := replace(f,'research_findings_v1','slice_probe');
 g := replace(f,'where here and (v_cid is null or v_cid = any(cids))',$q$where here and (v_cid is null or v_cid = any(cids)) and 'words' = any(sources) and at >= now() - interval '12 hours'$q$);
 if g = f then raise exception 'the cut point moved'; end if; execute g; end $x$;
S
is "$(Q -c "select (a->>'findings')||' '||(a->'sources'->>'words')||' '||(b->>'findings') from (select slice_probe('all') a, slice_probe('researcher','aleph') b) x")" '6 6 6' 'a cut by source, period and researcher together stays consistent'
Q -c "drop function slice_probe(text,text); delete from analytics_cache where producer='slice_probe' or producer='research_findings_v1'; update contributors set dossier_settings='{\"visibility\":\"private\"}' where slug='bet'"
is "$(Q -c "select has_function_privilege('anon','research_findings_v1(text,text)','execute')::text||has_function_privilege('authenticated','community_rhythm_v1(date)','execute')::text||(select bool_or(a.grantee=0) from pg_proc p, aclexplode(p.proacl) a where p.proname in ('research_findings_v1','community_rhythm_v1'))::text")" truetruefalse 'the two proposed grants, and none to PUBLIC'
Q <<'S'
delete from research_contributions;
insert into research_contributions(id,parent_id,status,created_at,deleted_at) select v.i::uuid,v.p::uuid,v.s,(((now() at time zone 'Asia/Jerusalem')::date-v.d)+v.h) at time zone 'Asia/Jerusalem',case when v.x then now() end from (values
 ('10000000-0000-0000-0000-000000000001',null,'approved',2,time '09:30',false),('10000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','approved',1,time '10:00',false),
 ('10000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000002','approved',1,time '23:59',false),('10000000-0000-0000-0000-000000000004',null,'approved',1,time '00:00',false),
 ('10000000-0000-0000-0000-000000000005',null,'hidden',1,time '11:00',false),('10000000-0000-0000-0000-000000000006',null,'approved',1,time '11:00',true),
 ('10000000-0000-0000-0000-000000000007',null,'approved',0,time '00:00',false),('10000000-0000-0000-0000-000000000008',null,'approved',5,time '12:00',false)) v(i,p,s,d,h,x);
S
is "$(Q -c "with d as (select (now() at time zone 'Asia/Jerusalem')::date t), j as (select community_rhythm_v1(t-3) j,t from d) select (j->>'total')||' '||(j->'cal'->>(t-2)::text)||' '||(j->'cal'->>(t-1)::text)||' '||(j->'threads'->>(t-2)::text)||' '||(j->'threads'->>(t-1)::text)||' '||(select sum(n::int) from jsonb_array_elements(j->'hours') r, jsonb_array_elements_text(r) n)||' '||((j->>'through')::date=t-1) from j")" '4 1 3 2 0 4 true' 'whole days only; a reply to a reply stays in its thread; hidden, deleted, today and earlier days are out'
is "$(Q -c "select count(*) from (values (community_rhythm_v1(null)),(community_rhythm_v1(current_date-900)),(community_rhythm_v1(current_date+2))) v(x) where x is null")" 3 'an unbounded or future question answers nothing'
is "$(cd "$D" && Q -f ACCEPTANCE.psql | grep -c '|t$')/$(grep -c "' as check\|^union all select" "$D/ACCEPTANCE.psql")" 14/14 'the read-only acceptance file passes'
if run 03-shared-readers.sql 2>/dev/null; then is applied refused 'second apply'; else is refused refused 'a second apply is refused'; fi
run 03-shared-readers.rollback.sql
is "$(Q -c "select to_regprocedure('research_findings_v1(text,text)') is null and to_regprocedure('community_rhythm_v1(date)') is null and not exists(select 1 from analytics_cache where producer='research_findings_v1')")" t 'rollback leaves nothing behind'
Q -c "delete from research_objects; delete from gematria_words; delete from gematria_blocklist; delete from contributors"
run 01-readers.rollback.psql
is "$(Q -c "select md5(pg_get_functiondef('fn_ti_activity_pulse2029(integer)'::regprocedure))")" cf1e629dbf849dff1e7f7fe19c43c174 'rollback restores the exact live pulse'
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
