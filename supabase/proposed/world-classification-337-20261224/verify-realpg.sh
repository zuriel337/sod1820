#!/usr/bin/env bash
# Runs the real files 01 to 05 and their rollbacks on a throwaway local PostgreSQL. No live address, no credentials, no production data: every row is invented.
# Real here (fixtures/, exact live texts of 24.12.2026): the review, publication, attach, save-to-research, group reader, media gate, marker guard,
# standing approval and revision functions.
set -euo pipefail
SRC=$(cd "$(dirname "$0")" && pwd); D=$(mktemp -d); cp -R "$SRC/." "$D/"; chmod -R a+rX "$D"; FN=$D/fixtures
PG=${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)}; T=$(mktemp -d); chmod 755 "$T"; [ "$(id -u)" != 0 ] || chown postgres "$T"
as() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$1"; else bash -c "$1"; fi; }
as "$PG/initdb -D $T/data -A trust -U postgres >/dev/null"; as "$PG/pg_ctl -D $T/data -o '-k $T -p 54412 -c listen_addresses=' -l $T/log -w start >/dev/null"
trap 'as "$PG/pg_ctl -D $T/data -m immediate stop >/dev/null" || true; rm -rf "$T" "$D"' EXIT
Q() { "$PG/psql" -h "$T" -p 54412 -U postgres -v ON_ERROR_STOP=1 -qtAX "$@"; }
export PGOPTIONS="-c sod.hidden_contributor=00000000-0000-0000-0000-0000000000c9"
n=0; is() { if [ "$1" = "$2" ]; then n=$((n+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
no() { if "${@:2}" >/dev/null 2>&1; then echo "FAIL $1 (it was accepted)"; exit 1; else n=$((n+1)); echo "PASS $1"; fi; }
run() { (cd "$D" && Q -f "$1" >/dev/null 2>"$T/err") || { grep -v NOTICE "$T/err" >&2; return 1; }; }
Q <<'S'
create role anon; create role authenticated; create role service_role; create schema auth; create schema storage; set check_function_bodies=off;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('t.uid',true),'')::uuid $$;
grant usage on schema auth to anon, authenticated;
create table users(id uuid,role text); insert into users values ('00000000-0000-0000-0000-0000000000ad','admin'),('00000000-0000-0000-0000-0000000000be','user');
create function rd_is_admin() returns boolean language sql stable security definer as $$ select exists(select 1 from public.users u where u.id=auth.uid() and u.role='admin') $$;
create table channel_updates(id uuid primary key default gen_random_uuid(),text text,image_url text,source text,is_urgent boolean,status text default 'live',priority int,expires_at timestamptz,created_at timestamptz default now(),credit text,channel text,link_url text,ext_msg_id text,thumb_url text,page_only boolean default false,speaker text,seo_title text,topics text[],enrichment_status text,enrichment_source text,enriched_at timestamptz,contributor_id uuid,group_source_intake_public boolean);
create table research_objects(id uuid primary key default gen_random_uuid(),created_at timestamptz not null default now(),kind text not null,statement text not null,terms text[] default '{}',value int,relates text[] default '{}',source text,source_ref text,contributor text,confidence int,engine_verified boolean,engine_detail jsonb,evidence text,status text not null default 'candidate',promoted_node_id uuid,parent_id uuid,meta jsonb default '{}',owner_person_id uuid,privacy_scope text not null default 'private' check (privacy_scope in ('private','family_shared','public_candidate','public')));
create table research_object_revisions(id bigserial,research_object_id uuid,research_object_source_uid text,research_object_claim_uid text,change_kind text,changed_fields text[],before_snapshot jsonb,statement_before text,successor_id uuid,actor uuid,actor_fallback text,occurred_at timestamptz);
create table contributors(id uuid primary key,slug text,display_name text,wa_names text[],active boolean default true,dossier_settings jsonb default '{"general_feed_enabled":"true"}');
create table channel_update_group_proof(update_id uuid,source_id int,channel text,ext_msg_id text,group_chat_id text,identity_contributor_id uuid,identity_basis text,text_only boolean,held_at timestamptz,media_kind text);
create table channel_ingest_sources(id int,channel text,enabled boolean,intake_mode text,chat_id text);
create table group_source_public_media(update_id uuid,media_kind text,object_path text); create table storage.objects(bucket_id text,name text);
create table nodes(id uuid primary key default gen_random_uuid(),type text,label text,is_active boolean default true,metadata jsonb default '{}');
create function fn_graph_space_is_public(m jsonb) returns boolean language sql immutable as $$ select coalesce(m->>'space','public')='public' $$;
create table decision_ledger(id uuid primary key default gen_random_uuid(),decision_type text not null,subject_type text,subject_ref text,candidate jsonb,domain text,created_by_agent text,agents_involved text[],human_decision text check (human_decision in ('approve','reject','merge','modify')),human_reason text,decided_by text,result_ref jsonb,provenance jsonb,status text not null check (status in ('confirmed','rejected','applied','executed')),created_at timestamptz default clock_timestamp(),updated_at timestamptz default now());
create table topic_cards(slug text,title text,status text); insert into topic_cards values ('mashiach','משיח','approved'),('old','ישן','merged');
create table research_items(user_id uuid,bucket text,entity_type text,entity_ref text);
create table els_records(id uuid default gen_random_uuid(),title text,search_term text,primary_number int,image_url text,status text,visibility text,self_published boolean,start_index int,author_name text,created_at timestamptz default now());
create table gallery_images(id uuid default gen_random_uuid(),name text,ocr_text text,primary_value int,published smallint,curation_status text,curator_hidden boolean,created_at timestamptz default now());
alter table channel_updates enable row level security; create policy cu_public_read on channel_updates for select using (status = 'live' and (expires_at is null or expires_at > now())); grant select on channel_updates to anon;
alter table research_objects enable row level security; create policy ro_public_read on research_objects for select using (privacy_scope='public' and coalesce(meta #>> '{ext,personal_scope,scope}','')<>'person_only'); grant select on research_objects to anon;
S
for f in fn_research_source_uid fn_research_claim_uid fn_snapshot_research_object_revision fn_zvi_standing_approve_research_object guard_group_source_status_hold_v1 group_source_media_publishable_v1 world_group_source_arrivals_v2 admin_research_review admin_research_set_publication_v1 admin_research_attach_existing_graph_node_v1 channel_update_save_to_research; do { echo "set check_function_bodies=off;"; cat "$FN/$f.sql"; echo ";"; } | Q; done
Q <<'S'
create unique index research_objects_identity_uidx on research_objects (fn_research_source_uid(source_ref), fn_research_claim_uid(statement)) where created_at >= '2026-08-29 21:00:00+00'::timestamptz;
create trigger trg_00 before insert or update of status, source_ref on research_objects for each row execute function fn_zvi_standing_approve_research_object();
create trigger trg_u before update on research_objects for each row execute function fn_snapshot_research_object_revision();
create trigger trg_d before delete on research_objects for each row execute function fn_snapshot_research_object_revision();
create trigger trg_g before update of status on channel_updates for each row execute function guard_group_source_status_hold_v1();
grant execute on function world_group_source_arrivals_v2(integer,timestamptz) to anon;
insert into contributors(id,slug,display_name) values ('c66f0464-0928-490e-be9b-66d8a87e7fc8','tzvi-opoc','חוקר צ'),('00000000-0000-0000-0000-0000000000c2','shimon-haimov','חוקר ש'),('00000000-0000-0000-0000-0000000000c9','asked-to-hide','נסתר חוקר');
insert into channel_ingest_sources values (1,'torat-haremez',true,null,'1@g.us'),(2,'blaze-888',true,null,'2@g.us');
insert into channel_updates(id,text,source,status,channel,contributor_id,group_source_intake_public,ext_msg_id,credit,created_at,expires_at) values
 ('00000000-0000-0000-0000-000000000001','הודעה פתוחה','auto','live','torat-haremez','c66f0464-0928-490e-be9b-66d8a87e7fc8',null,'m1','חוקר צ',now()-interval '9 days',null),
 ('00000000-0000-0000-0000-000000000002','ממתינה וגלויה לקהל 358','auto','private','torat-haremez','c66f0464-0928-490e-be9b-66d8a87e7fc8',true,'m2','חוקר צ',now()-interval '8 days',null),
 ('00000000-0000-0000-0000-000000000003','ממתינה ואינה גלויה','auto','private','torat-haremez',null,false,'m3','אורח',now()-interval '7 days',null),
 ('00000000-0000-0000-0000-000000000004','קבוצה שטרם הוחלט עליה','auto','private','blaze-888',null,false,'m4','אורח',now()-interval '6 days',null),
 ('00000000-0000-0000-0000-000000000005','של מי שביקש להסתיר','auto','private','torat-haremez',null,false,'m5','נסתר חוקר',now()-interval '5 days',null),
 ('00000000-0000-0000-0000-000000000006','זמנה בחלונית עבר','auto','live','gilui-yomi',null,false,'m6','אורח',now()-interval '4 days',now()-interval '1 day'),
 ('00000000-0000-0000-0000-000000000007','מודעת אתר ישנה','admin','live','main',null,false,null,'האתר',now()-interval '4 days',now()-interval '1 day'),
 ('00000000-0000-0000-0000-000000000008','כבויה בכוונה','admin','off','main',null,false,null,'האתר',now()-interval '4 days',null);
insert into channel_update_group_proof select id,case channel when 'blaze-888' then 2 else 1 end,channel,ext_msg_id,case channel when 'blaze-888' then '2@g.us' else '1@g.us' end,contributor_id,'verified_phone_unique',true,null,null from channel_updates where ext_msg_id is not null;
insert into research_objects(id,kind,statement,value,source,source_ref,contributor,status,privacy_scope,meta,owner_person_id,engine_verified,engine_detail,created_at) values
 ('10000000-0000-0000-0000-000000000001','fact','א = 1',1,'channel_updates','channel_updates:00000000-0000-0000-0000-000000000001#a','חוקר צ','approved','private','{}',null,true,'{"verification_state":"match"}','2026-12-01'),
 ('10000000-0000-0000-0000-000000000002','fact','ב = 2',2,'channel_updates','channel_updates:00000000-0000-0000-0000-000000000002#a','חוקר צ','approved','private','{}',null,true,'{"verification_state":"match"}','2026-12-01'),
 ('10000000-0000-0000-0000-000000000003','observation','של מוסתר',null,'channel_updates','channel_updates:00000000-0000-0000-0000-000000000005#a','נסתר חוקר','candidate','private','{}',null,null,null,'2026-12-01'),
 ('10000000-0000-0000-0000-000000000004','observation','אישי',null,'discovery-engine','entity-combo:1',null,'candidate','private','{"ext":{"personal_scope":{"scope":"person_only"}}}',gen_random_uuid(),null,null,'2026-12-01'),
 ('10000000-0000-0000-0000-000000000005','observation','משיחה פרטית',null,'wa-raziel','999000111@c.us',null,'candidate','public_candidate','{}',null,null,null,'2026-12-01'),
 ('10000000-0000-0000-0000-000000000006','observation','של אדם מזוהה',null,'x','note:1',null,'candidate','private','{}',gen_random_uuid(),null,null,'2026-12-01'),
 ('10000000-0000-0000-0000-000000000007','observation','ציבורי ותיק',7,'channel_updates','channel_updates:00000000-0000-0000-0000-000000000006#a','אורח','candidate','public','{}',null,null,null,'2026-12-01');
insert into nodes(id,type,label) values ('20000000-0000-0000-0000-000000000001','number','1');
insert into els_records(title,status,visibility,self_published) values ('צופן מוסתר מהספרייה','hidden','public',true),('צופן ציבורי','published','public',false);
insert into gallery_images(name,published) values ('תמונה ישנה',2),('תמונה פתוחה',1);
S
A="set t.uid='00000000-0000-0000-0000-0000000000ad';"; U="set t.uid='00000000-0000-0000-0000-0000000000be';"
seen() { Q -c "select coalesce(string_agg(id::text,',' order by id),'') from (select id from channel_updates union all select id from world_group_source_arrivals_v2(40,null) union all select id from research_objects) x" ; }
public_view() { Q -c "set role anon; select md5(coalesce(string_agg(x,',' order by x),''))||' '||count(*) from (select 'm'||id||text||coalesce(to_jsonb(c)->>'private_reason','') x from channel_updates c union all select 'g'||id||body from world_group_source_arrivals_v2(40,null) union all select 'r'||id||statement from research_objects) x"; }
state() { Q -c "select md5(string_agg(x,',' order by x)) from (select id||status||coalesce(group_source_intake_public::text,'-') x from channel_updates union all select id||status||privacy_scope||meta::text||coalesce(engine_detail::text,'')||coalesce(promoted_node_id::text,'') from research_objects) x"; }
V0=$(public_view); S0=$(state); FP="select md5(string_agg(md5(pg_get_functiondef(oid)),',' order by proname)) from pg_proc where pronamespace='public'::regnamespace and prokind='f'"; F0=$(Q -c "$FP")
is "${V0#* }" 3 'before: a visitor sees one open message, one waiting group message and one public finding'
# --- 01
run 01-states.sql
is "$(public_view)" "$V0" '01 opens and closes nothing: a visitor sees exactly the same rows'
is "$(state)" "$S0" '01 changes no row'
no '01 a second time is refused' run 01-states.sql
no 'a finding with a reason cannot be public, whoever writes' Q -c "update research_objects set privacy_scope='public',private_reason='personal' where id='10000000-0000-0000-0000-000000000001'"
no 'a message with a reason cannot be live' Q -c "update channel_updates set private_reason='hide_request' where id='00000000-0000-0000-0000-000000000001'"
no 'a reason outside the closed list is refused' Q -c "update research_objects set private_reason='טרם אומת' where id='10000000-0000-0000-0000-000000000001'"
is "$(Q -c "$A select admin_research_set_publication_v1('10000000-0000-0000-0000-000000000005',true)->>'error'")" private_reason 'the existing publication button refuses a private chat'
# --- 02
no '02 stops when the researcher to keep hidden is not named' env PGOPTIONS= "$PG/psql" -h "$T" -p 54412 -U postgres -v ON_ERROR_STOP=1 -qf "$D/02-label.sql"
run 02-label.sql
is "$(public_view)" "$V0" '02 opens and closes nothing: the group message that waited is still seen, the others still are not'
is "$(Q -c "select string_agg(right(id::text,1)||':'||status||coalesce('/'||private_reason,''),' ' order by id) from channel_updates")" '1:live 2:intake 3:intake 4:intake 5:private/hide_request 6:live 7:live 8:off' 'waiting is called waiting; only the hide request stays private; off and live are untouched'
is "$(Q -c "select string_agg(right(id::text,1)||':'||coalesce(private_reason,'-'),' ' order by id) from research_objects")" '1:- 2:- 3:hide_request 4:personal 5:private_conversation 6:- 7:-' 'each private finding has its reason; a finding that merely waits has none'
is "$(Q -c "update channel_updates set status='hidden' where id='00000000-0000-0000-0000-000000000002'; select group_source_intake_public from channel_updates where id='00000000-0000-0000-0000-000000000002'")" f 'hiding a waiting message still closes it at once'
Q -c "update channel_updates set status='intake' where id='00000000-0000-0000-0000-000000000002'; update channel_updates set group_source_intake_public=true where id='00000000-0000-0000-0000-000000000002'"
run 02-label.sql
is "$(public_view)" "$V0" '02 can run again for the rows that arrived later'
run 02-label.rollback-last.sql   # an empty repeat is undone without touching the first run
is "$(public_view)" "$V0" 'undoing the repeat keeps what a visitor sees'
S2=$(state); Q -c "insert into channel_updates(id,text,source,status,channel,group_source_intake_public,ext_msg_id,credit,created_at) values ('00000000-0000-0000-0000-000000000009','הגיעה אחר כך','auto','private','torat-haremez',true,'m9','אורח',now())"
run 02-label.sql; is "$(Q -c "select status from channel_updates where ext_msg_id='m9'")" intake 'the repeat names a message that arrived between'
run 02-label.rollback-last.sql; is "$(Q -c "select status from channel_updates where ext_msg_id='m9'")|$(Q -c "delete from channel_updates where ext_msg_id='m9'")$(state)" "private|$S2" 'and undoing the repeat returns only that message; the first run stays'
no 'the first run cannot be undone by the file of the repeat' run 02-label.rollback-last.sql
no '01 cannot be undone while rows carry the new words' run 01-states.rollback.sql
run 02-label.rollback.sql
is "$(state)|$(Q -c "select count(private_reason) from research_objects")" "$S0|0" '02 rollback returns every row, marker included'
run 01-states.rollback.sql
is "$(Q -c "$FP")" "$F0" '01 rollback restores the exact text of every function'
run 01-states.sql; run 02-label.sql
# --- 03
run 03-desk.sql
no 'a visitor may not call the queue' Q -c "set role anon; select admin_material_queue_v1()"
no 'a member may not read the queue' Q -c "$U set role authenticated; select admin_material_queue_v1()"
no 'a member may not decide' Q -c "$U set role authenticated; select admin_material_bulk_v1('open',array['10000000-0000-0000-0000-000000000001']::uuid[])"
K() { Q -c "$A select $2 from (select admin_material_queue_v1('$1',40) j) x"; }
is "$(K '{}' "j->'counts'->'type'")" '{"image": 1, "cipher": 1, "finding": 7, "message": 6}' 'one list: messages, findings, a hidden cipher and a closed image; site announcements are not research'
is "$(K '{"type":"message","state":"waiting"}' "(select string_agg(right(i->>'id',1),'' order by i->>'id') from jsonb_array_elements(j->'items') i)")" 34 'unprocessed messages are in the list, the undecided group among them'
is "$(K '{"type":"message","access":"open"}' "(select string_agg(right(i->>'id',1),'' order by i->>'id') from jsonb_array_elements(j->'items') i)")" "$(Q -c "set role anon; select string_agg(right(id::text,1),'' order by id) from (select id from channel_updates where channel<>'main' union select id from world_group_source_arrivals_v2(40,null)) x")" 'what the desk calls open is exactly what a visitor can read'
is "$(K '{"undecided":"true"}' "(select string_agg(right(i->>'id',1),'') from jsonb_array_elements(j->'items') i)")" 4 'the groups that wait for a decision have a view of their own'
is "$(K '{"access":"private"}' "(select string_agg(i->>'reason',',' order by i->>'reason') from jsonb_array_elements(j->'items') i)")" 'hide_request,hide_request,personal,private_conversation' 'only true privacy is called private, with its reason'
is "$(K '{"access":"private","type":"finding"}' "bool_or(j::text ~ '999000111')")" f 'the address of a private chat is not returned'
is "$(K '{"number":"358"}' "j->>'total'")/$(K '{"number":"35"}' "j->>'total'")" 1/0 'a number is found inside a message, as a whole number'
is "$(Q -c "$A select string_agg(right(i->>'id',2),',') from (select admin_material_queue_v1('{\"type\":\"finding\"}',3) a) x, lateral (select admin_material_queue_v1('{\"type\":\"finding\"}',10,a->>'next') b) y, lateral jsonb_array_elements(a->'items'||(b->'items')) i")" "$(Q -c "select string_agg(right(id::text,2),',' order by created_at desc,id desc) from research_objects")" 'pages continue without a gap or a repeat'
is "$(Q -c "$A select jsonb_array_length(admin_material_queue_v1('{\"type\":\"finding\",\"ids_only\":\"true\"}',500)->'ids')")" 7 'choosing all that match returns the ids'
B() { Q -c "$A select admin_material_bulk_v1('$1',array[$2]::uuid[],'${3:-{\}}'$( [ -z "${4:-}" ] || echo ",'$4'"))"; }
do_() { local c; c=$(B "$1" "$2" "${3:-{\}}" | python3 -c 'import json,sys;print(json.load(sys.stdin)["code"])'); B "$1" "$2" "${3:-{\}}" "$c"; }
g() { python3 -c 'import json,sys;d=json.load(sys.stdin);print(*[json.dumps(d.get(k),sort_keys=True) for k in sys.argv[1:]])' "$@"; }
R="'10000000-0000-0000-0000-00000000000"; M="'00000000-0000-0000-0000-00000000000"
S1=$(state); ALL="${R}1',${R}2',${R}3',${R}4',${R}5',${R}6',${R}7',${M}3'"
is "$(B open "$ALL" | g applied done refused)" 'false 2 {"action_is_for_findings": 1, "already_open": 1, "belongs_to_a_person": 2, "private_reason": 2}' 'preview: two would open; personal, chat, hidden, owned and message rows are refused, each with its reason'
is "$(state)|$(Q -c "select count(*) from decision_ledger where decision_type='material_bulk'")" "$S1|0" 'a preview changes nothing and writes nothing'
is "$(B open "${R}1'" '{}' wrong | g ok error)" 'false "selection_changed_since_preview"' 'a decision without its preview code is refused'
O=$(do_ open "$ALL" '{"note":"בדיקה"}'); is "$(echo "$O" | g applied done)" 'true 2' 'the decision does what the preview showed'
is "$(Q -c "select string_agg(right(id::text,1),'' order by id) from research_objects where privacy_scope='public'")" 127 'exactly the two rows opened'
is "$(B open "$(Q -c "select string_agg(quote_literal(gen_random_uuid()),',') from generate_series(1,501)")" | g error)" '"between_1_and_500_rows"' 'more than five hundred rows are refused'
is "$(do_ canonicalize "${R}1',${R}2'" | g done)/$(do_ place "${R}1',${R}2'" | g done refused)" '2/1 {"number_not_in_tree": 1}' 'a number that exists in the tree receives its finding; a missing one is refused'
is "$(do_ topic "${R}1',${R}7'" '{"topic":"mashiach"}' | g done)/$(B topic "${R}1'" '{"topic":"old"}' | g error)" '2/"unknown_topic"' 'findings are joined to an approved topic only'
is "$(K '{"topic":"mashiach"}' "j->>'total'")" 2 'and are found by it'
P=$(do_ process "${M}3',${M}4',${M}5'"); is "$(echo "$P" | g done refused)" '2 {"private_reason": 1}' 'waiting messages become findings to review; a withheld one is refused'
is "$(Q -c "select string_agg(distinct status||'/'||privacy_scope,',') from research_objects where kind='observation' and source='channel_updates' and created_at>'2026-12-02'")" 'candidate/private' 'processing opens nothing, the undecided group included'
is "$(B open "$(Q -c "select quote_literal(id) from research_objects where source_ref like 'channel_updates:00000000-0000-0000-0000-000000000004%'")" | g done refused)" '0 {"group_not_decided": 1}' 'a finding of a group whose opening was not decided cannot be opened from the desk'
UNDO=$(echo "$P" | g receipt); is "$(do_ undo "${M}3'" "{\"receipt\":$UNDO}" | g done)/$(Q -c "select count(*) from research_objects")" 2/7 'processing is undone by its receipt'
W=$(do_ withhold "${M}2'" '{"reason":"hide_request"}'); is "$(Q -c "select status||private_reason||group_source_intake_public from channel_updates where id=${M}2'")/$(Q -c "select privacy_scope||private_reason from research_objects where id=${R}2'")" 'privatehide_requestfalse/privatehide_request' 'withholding a message closes it and what was found in it'
is "$(do_ undo "${M}2'" "{\"receipt\":$(echo "$W" | g receipt)}" | g done)/$(Q -c "select status||coalesce(private_reason,'')||group_source_intake_public from channel_updates where id=${M}2'")/$(Q -c "select privacy_scope||status||coalesce(private_reason,'') from research_objects where id=${R}2'")" '2/intaketrue/publiccanonical' 'and is undone completely'
is "$(do_ undo "${R}1'" "{\"receipt\":$(echo "$O" | g receipt)}" | g done refused)" '0 {"changed_later": 2}' 'an old decision is not undone over a newer one'
is "$(B undo "${R}1'" "{\"receipt\":$(echo "$W" | g receipt)}" | g error)" '"unknown_receipt"' 'a decision is undone once'
is "$(do_ approve "${R}7',${R}1'" | g done refused)" '1 {"already_reviewed": 1}' 'one refused row does not stop the others'
is "$(B withhold "${R}7'" | g error)" '"reason_required"' 'withholding always asks for a reason'
no 'the desk is not added twice' run 03-desk.sql
run 03-desk.rollback.sql; is "$(Q -c "select count(*) from pg_proc where proname like 'admin_material%'")" 0 '03 rollback removes both functions'
# --- 04
Q -c "delete from research_objects where id in (${R}1',${R}2'); insert into research_objects(id,kind,statement,value,source_ref,contributor,status,privacy_scope,created_at) values (${R}1','fact','א = 1',1,'channel_updates:00000000-0000-0000-0000-000000000001#a','חוקר צ','approved','private','2026-12-01'),(${R}2','fact','ב = 2',2,'channel_updates:00000000-0000-0000-0000-000000000002#a','חוקר צ','approved','private','2026-12-01')"
no 'a list that is not the approved one opens nothing' run 04-restore.sql
is "$(Q -c "select count(*) from research_objects where privacy_scope='public'")" 1 'and really nothing'
H=$(Q -c "select md5(${R}1')"); sed "s/'L1', 674, '[0-9a-f]*'/'L1', 1, '$H'/" "$D/04-restore.sql" > "$D/04-x.sql"
run 04-x.sql; is "$(Q -c "select string_agg(right(id::text,1),'' order by id) from research_objects where privacy_scope='public'")" 17 'the exact list opens, and only it: the waiting message is another list'
is "$(Q -c "select status from research_objects where id=${R}1'")" approved 'opening approves and verifies nothing'
no 'the same list cannot open twice' run 04-x.sql
run 04-restore.rollback.sql; is "$(Q -c "select string_agg(right(id::text,1),'' order by id) from research_objects where privacy_scope='public'")" 7 'its rollback closes exactly it'
# --- 05
C() { Q -c "set role anon; select string_agg(right(id::text,1),'' order by id) from channel_updates"; }
is "$(C)" 1 'before: a message whose time ended is closed'
run 05-history.sql; is "$(C)" 16 'after: the research message is readable as history; the old site announcement, off and waiting rows are not'
run 05-history.rollback.sql; is "$(C)" 1 'its rollback restores the rule'
# --- 06
Q <<'S'
create table edges(id uuid primary key default gen_random_uuid(),from_node uuid,to_node uuid,relation_type text not null,weight float default 1,metadata jsonb default '{}',created_at timestamptz default now());
alter table topic_cards add node_id uuid, add numbers int[]; delete from topic_cards;
insert into nodes(id,type,label) values ('20000000-0000-0000-0000-000000000002','number','2'),('20000000-0000-0000-0000-000000000003','number','3'),('30000000-0000-0000-0000-000000000001','topic','one'),('30000000-0000-0000-0000-000000000002','topic','many'),('30000000-0000-0000-0000-000000000003','topic','draft');
insert into topic_cards values ('one','א','approved','30000000-0000-0000-0000-000000000001','{1}'),('many','ב','approved','30000000-0000-0000-0000-000000000002','{2,3}'),('draft','ג','approved','30000000-0000-0000-0000-000000000003','{1}');
create view topic_cards_public as select * from topic_cards where slug<>'draft';
insert into edges(from_node,to_node,relation_type) values ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002','contains');
S
no 'links that are not the approved list are not added' run 06-links.sql
H=$(Q -c "select md5('30000000-0000-0000-0000-000000000001>20000000-0000-0000-0000-000000000001,30000000-0000-0000-0000-000000000002>20000000-0000-0000-0000-000000000003')")
sed "s/v_n <> 66 or v_h <> '[0-9a-f]*'/v_n <> 2 or v_h <> '$H'/" "$D/06-links.sql" > "$D/06-x.sql"; run 06-x.sql
is "$(Q -c "select string_agg(right(from_node::text,1)||relation_type||right(to_node::text,1),' ' order by from_node,to_node) from edges")" '1converges_on1 2contains2 2contains3' 'only the missing links are added, each with the kind the tree already uses; a draft card gets none'
run 06-links.rollback.sql; is "$(Q -c "select count(*) from edges")" 1 'its rollback removes exactly them'
run 02-label.rollback.sql; run 01-states.rollback.sql; is "$(Q -c "$FP")" "$F0" 'everything undone: every function has its exact live text'
echo "$n checks PASS (isolated PostgreSQL)"
