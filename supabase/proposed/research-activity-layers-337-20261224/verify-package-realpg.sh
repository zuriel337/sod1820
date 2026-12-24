#!/usr/bin/env bash
# The whole database package in one throwaway PostgreSQL, at the size of the live tables (counts of 24.12.2026): apply in the order of PACKAGE.md, measure, use, undo in
# reverse, and compare. No live address, no credentials; every row is invented. Real here: every function in the two fixtures folders, the live indexes and columns the readers use.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); cp -R "$HERE/." "$D/"; mkdir "$D/w"; cp -R "$HERE/../world-classification-337-20261224/." "$D/w/"; chmod -R a+rX "$D"
PG=${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)}; T=$(mktemp -d); chmod 755 "$T"; [ "$(id -u)" != 0 ] || chown postgres "$T"
as() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$1"; else bash -c "$1"; fi; }
as "$PG/initdb -D $T/data -A trust -U postgres --locale=C.UTF-8 >/dev/null"; as "$PG/pg_ctl -D $T/data -o '-k $T -p 54413 -c listen_addresses= -c shared_buffers=256MB' -l $T/log -w start >/dev/null"
trap 'as "$PG/pg_ctl -D $T/data -m immediate stop >/dev/null" || true; rm -rf "$T" "$D"' EXIT
export PGOPTIONS="-c sod.hidden_contributor=00000000-0000-0000-0000-0000000000c9"
Q() { "$PG/psql" -h "$T" -p 54413 -U postgres -v ON_ERROR_STOP=1 -qtAX "$@"; }
n=0; is() { if [ "$1" = "$2" ]; then n=$((n+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
no() { if "${@:2}" >/dev/null 2>&1; then echo "FAIL $1 (it was accepted)"; exit 1; else n=$((n+1)); echo "PASS $1"; fi; }
run() { (cd "$(dirname "$D/$1")" && Q -f "$(basename "$1")" >/dev/null 2>"$T/err") || { grep -v NOTICE "$T/err" >&2; return 1; }; }
timed() { local a=$(date +%s%N); run "$1"; echo "     $1 took $(( ($(date +%s%N)-a)/1000000 )) ms"; }
Q --version | sed 's/^/client /'; Q -c "select 'server '||version()"
Q <<'S'
create role anon; create role authenticated; create role service_role; create schema auth; create schema storage; set check_function_bodies=off;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid',true),'')::uuid $$; grant usage on schema auth to anon, authenticated;
create table users(id uuid,role text); insert into users values ('00000000-0000-0000-0000-0000000000ad','admin'),('00000000-0000-0000-0000-0000000000be','user');
create function rd_is_admin() returns boolean language sql stable security definer as $$ select exists(select 1 from public.users u where u.id=auth.uid() and u.role='admin') $$;
create table channel_updates(id uuid primary key default gen_random_uuid(),text text,image_url text,source text,is_urgent boolean,status text default 'live',priority int,expires_at timestamptz,created_at timestamptz default now(),credit text,channel text,link_url text,ext_msg_id text,thumb_url text,page_only boolean default false,speaker text,seo_title text,topics text[],enrichment_status text,enrichment_source text,enriched_at timestamptz,contributor_id uuid,group_source_intake_public boolean);
create table research_objects(id uuid primary key default gen_random_uuid(),created_at timestamptz not null default now(),kind text not null,statement text not null,terms text[] default '{}',value int,relates text[] default '{}',source text,source_ref text,contributor text,confidence int,engine_verified boolean,engine_detail jsonb,evidence text,status text not null default 'candidate',promoted_node_id uuid,parent_id uuid,meta jsonb default '{}',owner_person_id uuid,privacy_scope text not null default 'private' check (privacy_scope in ('private','family_shared','public_candidate','public')));
create table research_object_revisions(id bigserial,research_object_id uuid,research_object_source_uid text,research_object_claim_uid text,change_kind text,changed_fields text[],before_snapshot jsonb,statement_before text,successor_id uuid,actor uuid,actor_fallback text,occurred_at timestamptz);
create table contributors(id uuid primary key default gen_random_uuid(),slug text unique,display_name text,wa_names text[],active boolean default true,merged_into text,locked boolean,building boolean,dossier_settings jsonb default '{"general_feed_enabled":"true"}');
create table channel_update_group_proof(update_id uuid primary key,source_id uuid,channel text,ext_msg_id text,group_chat_id text,identity_contributor_id uuid,identity_basis text,text_only boolean,held_at timestamptz,media_kind text);
create table channel_ingest_sources(id uuid,channel text,enabled boolean,intake_mode text,chat_id text); create table group_source_public_media(update_id uuid,media_kind text,object_path text); create table storage.objects(bucket_id text,name text);
create table nodes(id uuid primary key default gen_random_uuid(),type text,label text,is_active boolean default true,metadata jsonb default '{}');
create function fn_graph_space_is_public(m jsonb) returns boolean language sql immutable as $$ select coalesce(m->>'space','public')='public' $$;
create table decision_ledger(id uuid primary key default gen_random_uuid(),decision_type text not null,subject_type text,subject_ref text,candidate jsonb,domain text,created_by_agent text,agents_involved text[],human_decision text,human_reason text,decided_by text,result_ref jsonb,provenance jsonb,status text not null,created_at timestamptz default clock_timestamp(),updated_at timestamptz default now());
create table topic_cards(slug text,title text,status text,node_id uuid); create view topic_cards_public as select * from topic_cards where status='approved';
create table research_items(user_id uuid,bucket text,entity_type text,entity_ref text);
create table els_records(id uuid primary key default gen_random_uuid(),title text,search_term text,primary_number int,anchor_numbers int[],image_url text,status text,visibility text,self_published boolean,home_hidden boolean,corpus_id text,term_norm text,skip_distance int,start_index int,author_name text,created_at timestamptz default now());
create table gallery_images(id uuid primary key default gen_random_uuid(),name text,image_url text,ocr_text text,primary_value int,published smallint,min_tier smallint,wp_gallery_id int,curation_status text,curator_hidden boolean,created_at timestamptz default now());
create table events(ts timestamptz,surface text,event_type text,session_id text,sod_id text,is_bot boolean default false,props jsonb default '{}'); create table crawl_daily(day date,bot text,bucket text,hits int,blocked boolean);
create table research_contributions(id uuid primary key default gen_random_uuid(),origin text,intent text,research_state text,target_type text,target_id text,title text,gematria_claim jsonb,graph_node_id uuid,thread_hidden_at timestamptz,status text,created_at timestamptz default now(),deleted_at timestamptz,parent_id uuid,body text,author_contributor_id uuid,author_user_id uuid,author_name text);
create table posts(id bigserial primary key,slug text,title text,content text,tags text[],created_at timestamptz default now(),date timestamptz default now(),source text,home_hidden boolean);
create table edges(id uuid primary key default gen_random_uuid(),from_node uuid,to_node uuid,relation_type text); create table page_views(kind text); create table search_log(created_at timestamptz default now()); create table traffic_history(source text,granularity text,views bigint);
create table gematria_words(id uuid primary key default gen_random_uuid(),phrase text,ragil int,created_at timestamptz default now(),is_verified boolean,is_published boolean,is_encrypted boolean default false,source text,public_trend_approved boolean default false,node_id uuid,all_values bigint[],other_method text,visibility_tier smallint default 3,notes text);
create table gematria_blocklist(pattern text); create table gematria_methods(method_key text unique,db_column text,display_label text,active boolean,in_engine boolean); insert into gematria_methods values ('רגיל','ragil','רגיל',true,true);
create table analytics_cache(cache_key text primary key,payload jsonb,computed_at timestamptz,cache_kind text,producer text,producer_version text,input_identity text,expires_at timestamptz,billable_state text,invalidated_at timestamptz,invalidation_reason text,hit_count bigint default 0,last_hit_at timestamptz);
create function fn_ti_clean_classification(a date,b date) returns table(session_id text,clean_classification text) language sql stable as $$ select distinct session_id,'human' from events $$;
create function fn_ti_surface2029(p text) returns text language sql immutable as $$ select 'page' $$;
alter table channel_updates enable row level security; create policy cu_public_read on channel_updates for select using (status = 'live' and (expires_at is null or expires_at > now())); grant select on channel_updates to anon;
alter table research_objects enable row level security; create policy ro_public_read on research_objects for select using (privacy_scope='public' and coalesce(meta #>> '{ext,personal_scope,scope}','')<>'person_only'); grant select on research_objects to anon;
S
fn() { { echo "set check_function_bodies=off;"; cat "$1"; echo ";"; } | Q; }
for f in fn_research_source_uid fn_research_claim_uid fn_snapshot_research_object_revision fn_zvi_standing_approve_research_object guard_group_source_status_hold_v1 group_source_media_publishable_v1 world_group_source_arrivals_v2 admin_research_review admin_research_set_publication_v1 admin_research_attach_existing_graph_node_v1 channel_update_save_to_research; do fn "$D/w/fixtures/$f.sql"; done
for f in gematria_public_word_eligible gematria_word_method_value_v1 analytics_cache_producer_version_v1 analytics_cache_get_v1; do fn "$D/fixtures/$f.sql"; done; fn "$D/fn_ti_activity_pulse2029.before.sql"
Q <<'S'
revoke all on function fn_ti_activity_pulse2029(integer) from public; create function research_pulse_2029(p_hours integer default 24) returns jsonb language sql security definer as 'select public.fn_ti_activity_pulse2029(p_hours)'; grant execute on function research_pulse_2029(integer) to anon; grant execute on function world_group_source_arrivals_v2(integer,timestamptz) to anon;
create unique index research_objects_identity_uidx on research_objects (fn_research_source_uid(source_ref), fn_research_claim_uid(statement)) where created_at >= '2026-08-29 21:00:00+00'::timestamptz;
create index ro_value_idx on research_objects(value) where value is not null; create index research_objects_source_ref_base_idx on research_objects(split_part(coalesce(source_ref,''),'#',1));
create index idx_gem_all_values on gematria_words using gin(all_values); create index on gematria_words(ragil) where is_verified;
create index rc_target_idx on research_contributions(target_type,target_id,created_at desc); create index rc_facets_idx on research_contributions(origin,intent,research_state,status); create index rc_parent_idx on research_contributions(parent_id); create index rc_status_idx on research_contributions(status,created_at desc);
create index idx_edges_from on edges(from_node); create index idx_edges_to on edges(to_node); create index els_anchor on els_records using gin(anchor_numbers);
create trigger trg_00 before insert or update of status, source_ref on research_objects for each row execute function fn_zvi_standing_approve_research_object();
create trigger trg_u before update on research_objects for each row execute function fn_snapshot_research_object_revision(); create trigger trg_d before delete on research_objects for each row execute function fn_snapshot_research_object_revision();
create trigger trg_g before update of status on channel_updates for each row execute function guard_group_source_status_hold_v1();
set session_replication_role=replica;
select setseed(0.337);
create function w(s int) returns text language sql immutable as $$ select string_agg(substr('אבגדהוזחטיכלמנסעפצקרשת',1+(('x'||substr(md5(s||'.'||i),1,6))::bit(24)::int%22),1),'') from generate_series(1,3+s%4) i $$;   -- an invented word
insert into contributors(id,slug,display_name,wa_names,dossier_settings) values ('00000000-0000-0000-0000-0000000000c9','hid','נסתר חוקר','{}','{"visibility":"private"}');
insert into contributors(slug,display_name,wa_names,active,dossier_settings) select 'c'||i,'כותב '||i,case when i%9=0 then array['שם '||i] else '{}' end,i<=35,case when i%12=0 then '{"visibility":"private"}' else '{"general_feed_enabled":"true"}' end::jsonb from generate_series(1,2326) i;
insert into channel_updates(text,image_url,source,status,channel,ext_msg_id,contributor_id,group_source_intake_public,created_at,expires_at) select repeat(w(i)||' ',20),case when i%2=0 then 'https://x.example/'||i end,'auto',case when i<=2726 then 'live' when i<=4283 then 'private' when i<=4291 then 'private' else 'off' end,(array['torat-haremez','gilui-yomi','torat-haremez','blaze-888'])[case when i<=2726 then 1+i%2 else 1+i%4 end],'e'||i,(select id from contributors where slug='c'||(1+i%40)),i>2726 and i%4<>3 and i%3=0,now()-i*interval '1 hour',case when i%60=0 and i<=2726 then now()-interval '1 day' end from generate_series(1,4481) i;
insert into channel_update_group_proof select id,null,channel,ext_msg_id,'1@g.us',contributor_id,'verified_phone_unique',true,null,null from channel_updates where status='private';
insert into posts(slug,title,content,source) select 'p'||i,'פוסט '||i,repeat('תוכן ',300),'wp' from generate_series(1,1342) i;
insert into gallery_images(name,image_url,ocr_text,published,min_tier,wp_gallery_id,primary_value) select 'g'||i,'https://x.example/g'||i,repeat('טקסט ',60),case when i%8=0 then 2 else 1 end,0,1,i from generate_series(1,2618) i;
insert into nodes(type,label) select 'number',i::text from generate_series(1,3000) i; create temp table nn as select id,row_number() over (order by id)-1 r from nodes; create unique index on nn(r); analyze nn;
insert into topic_cards select 't'||i,'נושא '||i,'approved',gen_random_uuid() from generate_series(1,200) i;
insert into edges(from_node,to_node,relation_type) select t.node_id,(select id from nn where r=(('x'||substr(md5(t.slug||j),1,6))::bit(24)::int%3000)),(array['converges_on','contains','relates'])[1+j%3] from topic_cards t, generate_series(1,36) j;
-- values as crowded as the live ones: the ten busiest numbers hold 222 down to 58 findings
create temp table m as select id,row_number() over (order by created_at desc)::int r from channel_updates where status in ('live','private'); create unique index on m(r); analyze m;
insert into research_objects(created_at,kind,statement,value,source,source_ref,contributor,status,privacy_scope,engine_verified,engine_detail,promoted_node_id,meta)
 select now()-i*interval '20 min',case when i%9=0 then 'relation' when v is null then 'observation' else 'fact' end,case when i%16=0 then w(i-1)||' = '||coalesce(v,0) else w(i)||' '||w(i*7)||' = '||coalesce(v,0)||repeat(' '||w(i*3),i%50) end,v,'channel_updates','channel_updates:'||m.id||'#'||i,'כותב '||(1+i%60),
   case when i%100<65 then 'approved' when i%100<68 then 'canonical' when i%100<98 then 'candidate' else 'rejected' end,case when i<=10600 then 'public' else 'private' end,i%2=0,jsonb_build_object('claimed_expression',case when i%3=0 then w(i) end,'method','רגיל'),case when i%11=0 then (select id from nn where r=i%3000) end,'{}'
 from (select i,case when i%2=0 then null when i<444 then 786 when i<734 then 787 when i<1004 then 98 when i<1166 then 620 when i<1320 then 417 when i<1458 then 238 when i<1594 then 102 when i<1716 then 696 when i<1836 then 702 when i<1956 then 170 else 1+(i*7919)%2900 end v from generate_series(1,12325) i) x join m on m.r=1+i%4000;
insert into gematria_words(phrase,ragil,all_values,is_verified,is_published,source,notes) select w(i)||' '||w(i+77777),v,array[v,v+7,v*2+1,v+300,v+11]::bigint[],i%6<>0,i%7<>0,case when i%4=0 then 'contribution:כותב '||(1+i%60) when i%50=0 then 'wizard:כותב 9' else 'excel_import' end,null from (select i,case when i<=117 then 786 else 1+(i*7919)%1900 end v from generate_series(1,15523) i) x;
insert into els_records(title,status,visibility,primary_number,start_index,author_name,created_at) select 'צופן '||i,case when i<=92 then 'published' else 'draft' end,'public',1+i%50,i,'כותב '||i,now()-interval '1 day' from generate_series(1,143) i;
insert into research_contributions(origin,intent,status,research_state,body,author_name,parent_id,created_at) select 'openweb',(array['תצפית','תגובה'])[1+i%2],'approved','raw',repeat(w(i)||' ',25),'אורח '||i,case when i%2=1 then gen_random_uuid() end,now()-i*interval '1 hour' from generate_series(1,41377) i;
insert into research_contributions(origin,intent,status,research_state,gematria_claim,body,author_name,target_type,target_id) select 'number','gematria','approved',case when i%2=0 then 'validated' else 'raw' end,jsonb_build_object('claim',w(i)||' = '||w(i+5)||' = '||(700+i),'value',(700+i)::text),w(i),'כותב '||(1+i%60),'number',(700+i)::text from generate_series(1,100) i;
insert into events(ts,surface,event_type,session_id) select now()-i*interval '2 min','web','page_view','s'||i%400 from generate_series(1,20000) i;
set session_replication_role=origin;
S
Q -c "vacuum analyze"
run w/01-states.sql; run w/02-label.sql   # what the live database already has since 15:35 UTC
Q -c "insert into channel_updates(id,text,source,status,channel,group_source_intake_public,ext_msg_id,created_at) select gen_random_uuid(),'הגיעה אחר כך '||i,'auto','private','torat-haremez',true,'late'||i,now() from generate_series(1,5) i"
FP="select md5(string_agg(x,'|' order by x)) from (select 'f'||p.oid::regprocedure||md5(pg_get_functiondef(p.oid))||coalesce(p.proacl::text,'')||p.prosecdef x from pg_proc p where pronamespace='public'::regnamespace and prokind='f' union all select 'c'||attrelid::regclass||attname||atttypid::regtype||attnotnull from pg_attribute a join pg_class c on c.oid=a.attrelid where c.relnamespace='public'::regnamespace and attnum>0 and not attisdropped union all select 'i'||indexdef from pg_indexes where schemaname='public' union all select 'p'||tablename||policyname||roles::text||coalesce(qual,'')||coalesce(with_check,'') from pg_policies union all select 't'||tgrelid::regclass||pg_get_triggerdef(oid) from pg_trigger where not tgisinternal union all select 'g'||relname||coalesce(relacl::text,'')||relrowsecurity from pg_class where relnamespace='public'::regnamespace) s"
DATA="select string_agg(left(x,1)||':'||h,' ' order by x) from (select left(x,1) x, md5(string_agg(x,'|' order by x)) h from (select 'r'||md5(r::text) x from research_objects r union all select 'm'||md5(c::text) from channel_updates c union all select 'w'||md5(g::text) from gematria_words g union all select 'k'||md5(k::text) from research_contributions k union all select 'n'||md5(nn::text) from nodes nn union all select 'e'||md5(e::text) from edges e union all select 'a'||cache_key from analytics_cache where producer<>'fn_ti_activity_pulse2029') s group by left(x,1)) z"
# (the pulse stores its own answer for 60 seconds, with or without this package: that row is not compared)
SEEN="set role anon; select md5(string_agg(x,'|' order by x)) from (select 'r'||id||statement x from research_objects union all select 'm'||id||text from channel_updates) s"
F0=$(Q -c "$FP"); D0=$(Q -c "$DATA"); V0=$(Q -c "$SEEN")
P0=$(Q -c "select (fn_ti_activity_pulse2029(24)-'computed_at'-'from'-'to')::text")
echo "--- apply, while visitors keep reading"
(for i in 1 2 3 4 5 6 7 8; do Q -c "set role anon; select count(*) from (select research_pulse_2029(24)) x; select count(*) from research_objects where value=786" || echo READER_FAILED; done > "$T/readers" 2>&1) & R=$!
no 'the shared readers do not apply before the first file' run 03-shared-readers.sql
no 'nor the list before the shared readers' run 04-findings-list.sql
is "$(Q -c "$FP")" "$F0" 'a refused file leaves nothing behind'
timed 01-readers.apply.psql; timed 03-shared-readers.sql; timed 04-findings-list.sql; timed w/02-label.sql; timed w/03-desk.sql; wait $R
is "$(grep -c -E 'READER_FAILED|ERROR' "$T/readers" || true)" 0 'no reader failed while the files were applied'
is "$(Q -c "select (fn_ti_activity_pulse2029(24)-'computed_at'-'from'-'to'-'agents')::text")" "$P0" 'every existing pulse key is unchanged'
is "$(Q -c "$SEEN")" "$V0" 'a visitor reads exactly the same findings and messages as before'
is "$(Q -c "select count(*) from channel_updates where ext_msg_id like 'late%' and status='intake'")" 5 'the five late messages are called waiting'
is "$(cd "$D" && Q -f ACCEPTANCE.psql | grep -c '|t$')/$(grep -c "' as check\|^union all select" "$D/ACCEPTANCE.psql")" 14/14 'the acceptance file of the totals passes'
is "$(cd "$D" && Q -f ACCEPTANCE-04.psql | grep -c '|t$')" 8 'the acceptance file of the list passes'
is "$(Q -c "select string_agg(p.proname,',' order by p.proname) from pg_proc p where pronamespace='public'::regnamespace and prokind='f' and has_function_privilege('anon',p.oid,'execute') and p.proname ~ '^(research_findings|community_rhythm|fn_research_open|fn_research_finding|admin_material)'")" community_rhythm_v1,research_findings_list_v1,research_findings_v1 'a visitor received exactly three functions'
no 'a visitor may not open the command room' Q -c "set role anon; select admin_material_queue_v1()"
no 'nor may a member' Q -c "set t.uid='00000000-0000-0000-0000-0000000000be'; set role authenticated; select admin_material_queue_v1()"
echo "--- time, as a visitor (median and slowest, ms)"
Q <<'S'
create function pg_temp.t(q text, times int) returns text language plpgsql as $$ declare a timestamptz; x numeric[]:='{}'; begin for i in 1..times loop a:=clock_timestamp(); execute q; x:=x||round(extract(epoch from clock_timestamp()-a)::numeric*1000,1); end loop;
 return (select percentile_disc(0.5) within group (order by v)||' / '||max(v) from unnest(x) v); end $$;
select 'busiest number, list of 12:   '||pg_temp.t('select research_findings_list_v1(786,12)',9);
select 'busiest number, list of 40:   '||pg_temp.t('select research_findings_list_v1(786,40)',9);
select 'busiest number, totals:       '||pg_temp.t('select research_findings_v1(''number'',''786'')',9);
select 'a quiet number, list of 12:   '||pg_temp.t('select research_findings_list_v1(1237,12)',9);
select 'all findings, first read:     '||pg_temp.t('delete from analytics_cache where producer=''research_findings_v1''; select research_findings_v1()',5);
select 'all findings, stored answer:  '||pg_temp.t('select research_findings_v1()',9);
select 'one researcher, first read:   '||pg_temp.t('delete from analytics_cache where producer=''research_findings_v1''; select research_findings_v1(''researcher'',''c7'')',5);
select 'community rhythm, 90 days:    '||pg_temp.t('select community_rhythm_v1(current_date-90)',5);
set t.uid='00000000-0000-0000-0000-0000000000ad';
select 'command room, first page:     '||pg_temp.t('select admin_material_queue_v1()',7);
S
Q -c "delete from analytics_cache where producer='research_findings_v1'"
a=$(date +%s%N); for i in $(seq 1 12); do Q -c "set role anon; select (research_findings_v1()->>'findings')||' '||(research_findings_list_v1(786,12)->>'findings')" >> "$T/many" & done; wait $(jobs -p) 2>/dev/null || true
echo "     twelve visitors at once, nothing stored: $(( ($(date +%s%N)-a)/1000000 )) ms for all"
is "$(sort -u "$T/many" | wc -l)/$(wc -l < "$T/many")" 1/12 'twelve visitors at once receive one and the same answer'
is "$(Q -c "select count(*) from analytics_cache where producer='research_findings_v1'")" 1 'and it is stored once'
echo "--- undo, in reverse"
no 'the first file cannot be undone under the readers' run 01-readers.rollback.psql
timed w/03-desk.rollback.sql; timed w/02-label.rollback-last.sql; timed 04-findings-list.rollback.sql; timed 03-shared-readers.rollback.sql; timed 01-readers.rollback.psql
is "$(Q -c "$FP")" "$F0" 'functions, permissions, columns, indexes, rules and triggers are exactly what they were'
is "$(Q -c "$DATA")" "$D0" 'every finding, message, word, contribution, node, link and stored answer is exactly what it was'
is "$(Q -c "$SEEN")" "$V0" 'and a visitor reads the same'
timed 01-readers.apply.psql; timed 03-shared-readers.sql; timed 04-findings-list.sql
is "$(cd "$D" && Q -f ACCEPTANCE-04.psql | grep -c '|t$')" 8 'the package applies again after an undo'
echo "$n checks PASS (isolated PostgreSQL, live-size tables)"
