#!/usr/bin/env bash
# Acceptance for page_views_v6 (29.11.2026) on a throwaway local PostgreSQL 16 — nothing touches Supabase.
# Loads the LIVE definitions (md5-verified fixtures) of fn_human_entrances, refresh_traffic_daily_range_v1, fn_ti_clean_classification and the
# /stats producer fn_ti_activity_pulse2029; other tables the producer reads exist empty.
#   Part 1  the REAL PROPOSAL.sql (cutover = next UTC midnight): guards, history preserved byte-for-byte, refusals, exact ROLLBACK.
#   Part 2  a TEST COPY where the single "cutover must be in the future" guard line is removed (asserted: exactly 1 line) and the cutover is
#           today 00:00 UTC, so the four examples written minutes ago fall after it and the real /stats producer can read them.
# usage: bash supabase/proposed/page-views-v6-20261129/ACCEPTANCE.sh
set -euo pipefail
DIR=$(cd "$(dirname "$0")" && pwd)
PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}
TMP=$(mktemp -d); chmod 755 "$TMP"
RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su postgres -s /bin/bash -c); fi
as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
chown postgres "$TMP" 2>/dev/null || true
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"
as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p 54399 -c listen_addresses= -c timezone=UTC' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
PSQL=("$PG_BIN/psql" -h "$TMP" -p 54399 -U postgres -d postgres -v ON_ERROR_STOP=1)
Q() { "${PSQL[@]}" -qtAX "$@"; }
F() { (cd "$DIR" && "${PSQL[@]}" -qX -f "$1" >/dev/null); }
pass=0; check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
refused() { if F "$1" 2>"$TMP/err"; then echo "FAIL $2 (was not refused)"; exit 1; fi; pass=$((pass+1)); echo "PASS $2 — $(grep -o 'ERROR:.*' "$TMP/err" | head -1)"; }
md5f() { Q -c "select md5(pg_get_functiondef('$1'::regprocedure))"; }

F fixtures/acceptance-schema.sql
F fixtures/fn_human_entrances.live-20261129.sql; F fixtures/refresh_traffic_daily_range_v1.live-20261129.sql
F fixtures/fn_ti_clean_classification.live-20261127.sql; F fixtures/fn_ti_surface2029.live-20261129.sql; F ../measurement-reliability-20261127/fixtures/fn_ti_activity_pulse2029.live-20261130.sql
Q -c "revoke all on function public.fn_human_entrances(date,date) from public, anon, authenticated, service_role;
      revoke all on function public.refresh_traffic_daily_range_v1(date,date) from public, anon, authenticated; grant execute on function public.refresh_traffic_daily_range_v1(date,date) to service_role;"
check "$(md5f 'public.fn_human_entrances(date,date)')" dc60e1bcf2c74be8279658d8561bc043 'fixture = live fn_human_entrances'
check "$(md5f 'public.refresh_traffic_daily_range_v1(date,date)')" b299c5feb8f8f39ecc96a9ae238b8cca 'fixture = live refresh_traffic_daily_range_v1'
check "$(md5f 'public.fn_ti_clean_classification(date,date)')" cf9bb5f396949bffb1c4dcfda3fbab71 'fixture = live fn_ti_clean_classification'
check "$(md5f 'public.fn_ti_activity_pulse2029(integer)')" 53302344ddf480fc8f122530e4e81704 'fixture = live /stats producer fn_ti_activity_pulse2029'
check "$(Q -c "select proacl::text from pg_proc where oid='public.fn_human_entrances(date,date)'::regprocedure")" '{postgres=X/postgres}' 'live ACL reproduced'

Q <<'SQL' >/dev/null
create schema t;  -- test helpers (not part of the proposal)
create function t.pv(s text, page text, label text, t timestamptz) returns void language sql as $$
  insert into public.events(session_id,sod_id,ts,surface,event_type,path,props) values (s,'v_'||s,t,'page','view',label,
    jsonb_build_object('_measurement_verified',2,'page_views_version',6,'measurement',jsonb_build_object('version',2,'page_path',page,'visitor_id','v_'||s))) $$;
create function t.ev(s text, surface text, et text, t timestamptz, p jsonb default '{}') returns void language sql as $$
  insert into public.events(session_id,sod_id,ts,surface,event_type,props) values (s,'v_'||s,t,surface,et,p || '{"_measurement_verified":2}'::jsonb) $$;
create function t.post(s text, item int, t timestamptz) returns void language sql as $$
  select t.pv(s,'/post/'||item,'/post/:item',t), t.ev(s,'content','view',t+interval '300 ms',jsonb_build_object('kind','post','item_id',item)),
         t.ev(s,'entry_2029','orientation_shown',t+interval '400 ms') $$;
create function t.arr(s text, src text, t timestamptz) returns void language sql as $$ select t.ev(s,'arrival','source',t+interval '50 ms',jsonb_build_object('source',src)) $$;
create function t.eng(s text, t timestamptz, em int, sc int, version int default 1) returns void language sql as $$
  select t.ev(s,'page','engagement',t,jsonb_build_object('engagement_version',version,'engaged_ms',em,'visible_ms',em+1000,'max_scroll_pct',sc,'idle_threshold_ms',20000,'flush_reason','pagehide')) $$;
-- HISTORY (two days ago, before any cutover): a post opened and closed, a 30-session post wave and a 30-session number wave in one hour
select t.post('H_post', 4242, date_trunc('day',now())-interval '2 days'+interval '9 hours'), t.arr('H_post','google', date_trunc('day',now())-interval '2 days'+interval '9 hours');
select t.post('HW'||g, 9999, date_trunc('day',now())-interval '2 days'+interval '3 hours'+(g||' s')::interval), t.arr('HW'||g,'google', date_trunc('day',now())-interval '2 days'+interval '3 hours') from generate_series(1,30) g;
select t.pv('HN'||g,'/number/99','/number/:value', date_trunc('day',now())-interval '2 days'+interval '4 hours'+(g||' s')::interval), t.arr('HN'||g,'google', date_trunc('day',now())-interval '2 days'+interval '4 hours') from generate_series(1,30) g;
SQL
R="current_date-3, current_date"
Q -c "select public.refresh_traffic_daily_range_v1($R)" >/dev/null
snap_td() { Q -c "select md5(string_agg(concat_ws('|',day,entrances,engaged,bounces,views,visitors,searches,bots,suspected),';' order by day)) from public.traffic_daily where day < current_date"; }
snap_fn() { Q -c "select md5(string_agg(concat_ws('|',session_id,day,first_ts,landing_path,source,device,country,visitor,is_logged_in,views,interactions,searches,engaged,bounce,suspected_bot,classification_reason),';' order by session_id)) from public.fn_human_entrances(current_date-3, current_date-1)"; }
TD0=$(snap_td); FN0=$(snap_fn)
echo "history before: $(Q -F ' ' -c "select day, entrances, engaged, bounces, views, suspected from public.traffic_daily order by day")"

echo "=== Part 1: the real PROPOSAL.sql ==="
TOMORROW=$(Q -c "select to_char(date_trunc('day', now() at time zone 'UTC') + interval '1 day','YYYY-MM-DD')||' 00:00:00+00'")
sed -E "s/^\\\\set cutover .*/\\\\set cutover '$TOMORROW'/" "$DIR/PROPOSAL.sql" > "$DIR/.p_real.sql"
sed -E "s/^\\\\set cutover .*/\\\\set cutover '$(Q -c "select to_char(now() at time zone 'UTC' - interval '1 day','YYYY-MM-DD')") 00:00:00+00'/" "$DIR/PROPOSAL.sql" > "$DIR/.p_past.sql"
sed -E "s/^\\\\set cutover .*/\\\\set cutover '$(Q -c "select to_char(now() at time zone 'UTC' + interval '2 days','YYYY-MM-DD')") 05:00:00+00'/" "$DIR/PROPOSAL.sql" > "$DIR/.p_odd.sql"
trap 'rm -f "$DIR"/.p_*.sql; as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
refused .p_past.sql 'refuses a cutover in the past'
refused .p_odd.sql 'refuses a cutover that is not a UTC midnight'
F .p_real.sql
check "$(Q -c "select proacl::text from pg_proc where oid='public.fn_human_entrances(date,date)'::regprocedure")" '{postgres=X/postgres}' 'after apply: ACL {postgres=X/postgres} (default anon/authenticated/service_role grants revoked)'
check "$(Q -c "select pg_get_userbyid(proowner)||prosecdef from pg_proc where oid='public.fn_human_entrances(date,date)'::regprocedure")" 'postgrestrue' 'after apply: owner postgres, SECURITY DEFINER'
check "$(Q -c "select proacl::text from pg_proc where oid='public.refresh_traffic_daily_range_v1(date,date)'::regprocedure")" '{postgres=X/postgres,service_role=X/postgres}' 'refresh ACL unchanged'
check "$(Q -c "select string_agg(column_name,',' order by ordinal_position) from information_schema.columns where table_name='traffic_daily'")" 'day,entrances,engaged,bounces,views,visitors,searches,bots,updated_at,suspected,page_views,moved_page,activity' 'traffic_daily: three additive columns at the end'
check "$(Q -c "select count(*) from pg_proc where oid='public.fn_human_entrances(date,date)'::regprocedure and pg_get_function_result(oid) like 'TABLE(session_id text, day date, first_ts timestamp with time zone, landing_path text, source text, device text, country text, visitor text, is_logged_in boolean, views integer, interactions integer, searches integer, engaged boolean, bounce boolean, suspected_bot boolean, classification_reason text, %'")" 1 'fn_human_entrances: the 16 existing columns unchanged, in order; new ones appended'
Q -c "select public.refresh_traffic_daily_range_v1($R)" >/dev/null
check "$(snap_td)" "$TD0" 'history preserved: traffic_daily legacy columns of past days identical after apply + refresh'
check "$(snap_fn)" "$FN0" 'history preserved: fn_human_entrances 16 columns identical for past sessions'
check "$(Q -c "select count(*) from public.traffic_daily where page_views is not null or moved_page is not null or activity is not null")" 0 'past days: page_views/moved_page/activity are NULL (not measured), never 0'
check "$(Q -c "select string_agg(distinct definition_version,',') from public.fn_human_entrances(current_date-3, current_date)")" 'v13_legacy' 'every session before the cutover is computed by the v13 formula'
check "$(Q -c "select count(*) filter (where suspected_bot) from public.fn_human_entrances(current_date-3, current_date) where session_id like 'HW%'")" 0 'history: the post wave stays unflagged as recorded (no retroactive reclassification)'
refused .p_real.sql 'refuses a second application'
REAL_FN=$(md5f 'public.fn_human_entrances(date,date)'); echo "applied md5 fn_human_entrances=$REAL_FN refresh=$(md5f 'public.refresh_traffic_daily_range_v1(date,date)')"
F ROLLBACK.sql
check "$(md5f 'public.fn_human_entrances(date,date)')" dc60e1bcf2c74be8279658d8561bc043 'ROLLBACK: exact live fn_human_entrances'
check "$(md5f 'public.refresh_traffic_daily_range_v1(date,date)')" b299c5feb8f8f39ecc96a9ae238b8cca 'ROLLBACK: exact live refresh'
check "$(Q -c "select count(*) from information_schema.columns where table_name='traffic_daily' and column_name in ('page_views','moved_page','activity')")" 0 'ROLLBACK: additive columns removed'
Q -c "select public.refresh_traffic_daily_range_v1($R)" >/dev/null
check "$(snap_td)" "$TD0" 'ROLLBACK: history still identical'

echo "=== Part 2: test copy, cutover today 00:00 UTC ==="
check "$(Q -c "select now() - date_trunc('day', now()) > interval '1 hour'")" t 'clock: more than an hour after UTC midnight (examples fall after the cutover)'
TODAY=$(Q -c "select to_char(date_trunc('day', now() at time zone 'UTC'),'YYYY-MM-DD')||' 00:00:00+00'")
sed -E "s/^\\\\set cutover .*/\\\\set cutover '$TODAY'/" "$DIR/PROPOSAL.sql" | grep -v "if c <= now() then raise exception 'cutover % must be in the future'" > "$DIR/.p_test.sql"
check "$(( $(wc -l < "$DIR/PROPOSAL.sql") - $(wc -l < "$DIR/.p_test.sql") ))" 1 'test copy differs from PROPOSAL.sql by exactly the one future-date guard line'
F .p_test.sql
Q <<'SQL' >/dev/null
-- E1 post opened and closed: one opening writes page/view + content/view (+ orientation); 3 s, no scroll
select t.post('E1_post_open_close', 4242, now()-interval '40 minutes'), t.arr('E1_post_open_close','google', now()-interval '40 minutes'),
       t.eng('E1_post_open_close', now()-interval '39 minutes', 3000, 0);
-- E2 one page with a calculation: /gematria, typing, two canonical computes, a result chosen; 12 s, no scroll
select t.pv('E2_one_page_compute','/gematria','/gematria', now()-interval '35 minutes'), t.arr('E2_one_page_compute','direct', now()-interval '35 minutes'),
       t.ev('E2_one_page_compute','calculator_2029','calculator_view', now()-interval '35 minutes'+interval '1 s');
select t.ev('E2_one_page_compute','activity_2029','typing', now()-interval '34 minutes'+(g||' s')::interval) from generate_series(1,5) g;
select t.ev('E2_one_page_compute','activity_2029','compute', now()-interval '33 minutes'+(g||' s')::interval) from generate_series(1,2) g;
select t.ev('E2_one_page_compute','calculator_2029','result_selected', now()-interval '32 minutes'), t.eng('E2_one_page_compute', now()-interval '31 minutes', 12000, 0);
-- E3 two pages, nothing else: /world then /number/7; 4 s each, no scroll
select t.pv('E3_two_pages','/world','/world', now()-interval '30 minutes'), t.arr('E3_two_pages','google', now()-interval '30 minutes'),
       t.eng('E3_two_pages', now()-interval '29 minutes 50 seconds', 4000, 0),
       t.pv('E3_two_pages','/number/7','/number/:value', now()-interval '29 minutes 40 seconds'), t.eng('E3_two_pages', now()-interval '29 minutes 30 seconds', 4000, 0);
-- E4 active researcher: six pages (two posts with content/view), 3 calculator searches, 1 ELS search + 2 ELS runs, 4 computes; 45 s, scroll 80%
select t.post('E4_active_researcher', 101, now()-interval '25 minutes'), t.arr('E4_active_researcher','google', now()-interval '25 minutes'),
       t.post('E4_active_researcher', 102, now()-interval '24 minutes'),
       t.pv('E4_active_researcher','/number/26','/number/:value', now()-interval '23 minutes'), t.pv('E4_active_researcher','/gematria','/gematria', now()-interval '22 minutes'),
       t.pv('E4_active_researcher','/els','/els', now()-interval '21 minutes'), t.pv('E4_active_researcher','/world','/world', now()-interval '20 minutes'),
       t.eng('E4_active_researcher', now()-interval '19 minutes', 45000, 80, 2);
select t.ev('E4_active_researcher','activity_2029','search', now()-interval '22 minutes'+(g||' s')::interval) from generate_series(1,3) g;
select t.ev('E4_active_researcher','activity_2029','compute', now()-interval '22 minutes'+(10+g||' s')::interval) from generate_series(1,4) g;
select t.ev('E4_active_researcher','els','search', now()-interval '21 minutes'+interval '5 s'),
       t.ev('E4_active_researcher','els','operation_started', now()-interval '21 minutes'+interval '6 s'), t.ev('E4_active_researcher','els','operation_started', now()-interval '21 minutes'+interval '30 s');
-- today's post wave: 30 no-engagement google landings on one post in one hour (rule v4 threshold 25 unchanged)
select t.post('TW'||g, 7777, date_trunc('hour', now()-interval '1 hour')+(g||' s')::interval), t.arr('TW'||g,'google', date_trunc('hour', now()-interval '1 hour')) from generate_series(1,30) g;
SQL
Q -c "select public.refresh_traffic_daily_range_v1($R)" >/dev/null
check "$(snap_td)" "$TD0" 'cutover today: every day before it keeps its recorded traffic_daily values'
ex() { Q -c "select $2 from public.fn_human_entrances(current_date, current_date) h left join public.fn_ti_clean_classification(current_date, current_date) c using(session_id) where h.session_id='$1'"; }
echo "--- the four examples (from the cutover):  session | views (compat) | page_views | moved_page | activity | reason | engaged | bounce | suspected | clean class"
Q -F ' | ' -c "select h.session_id, h.views, h.page_views, h.moved_page, h.activity_evidence, coalesce(h.activity_reason,'-'), h.engaged, h.bounce, h.suspected_bot, c.clean_classification
  from public.fn_human_entrances(current_date, current_date) h left join public.fn_ti_clean_classification(current_date, current_date) c using(session_id) where h.session_id like 'E%' order by 1"
check "$(ex E1_post_open_close "concat_ws(',',h.views,h.page_views,h.moved_page,h.activity_evidence,h.engaged,h.bounce)")" '2,1,f,f,f,t' 'E1 post opened and closed: views 2 (compat), ONE page, no activity -> bounce'
check "$(ex E2_one_page_compute "concat_ws(',',h.views,h.page_views,h.moved_page,h.activity_evidence,h.activity_reason,h.engaged,h.bounce)")" '1,1,f,t,action,t,f' 'E2 one page with a calculation: one page, activity (action) -> engaged, not bounce'
check "$(ex E3_two_pages "concat_ws(',',h.page_views,h.moved_page,h.activity_evidence,h.engaged,h.bounce)")" '2,t,f,t,f' 'E3 two pages: moved_page yes, activity no -> engaged (option ב), shown apart'
check "$(ex E4_active_researcher "concat_ws(',',h.views,h.page_views,h.moved_page,h.activity_evidence,h.activity_reason,h.engaged)")" '8,6,t,t,action+reading,t' 'E4 active researcher: 6 pages (views 8 with the two content/view), action+reading'
check "$(ex E1_post_open_close c.clean_classification)" unknown 'classification stays separate: E1 unknown'
check "$(ex E2_one_page_compute c.clean_classification)" unknown 'classification stays separate: E2 active but unknown (compute is not human evidence in Clean v1)'
check "$(ex E3_two_pages c.clean_classification)" unknown 'classification stays separate: E3 unknown'
check "$(ex E4_active_researcher c.clean_classification)" human 'classification stays separate: E4 human (search)'
check "$(Q -c "select count(*) filter (where suspected_bot) from public.fn_human_entrances(current_date, current_date) where session_id like 'TW%'")" 30 'from the cutover the post wave is single-page, so rule v4 (threshold 25, unchanged) flags it'
check "$(Q -c "select string_agg(distinct definition_version,',') from public.fn_human_entrances(current_date, current_date)")" 'page_views_v6_20261129' 'every session from the cutover is computed by the new definition'
Q <<'SQL' >/dev/null
select t.pv('boundary_visit','/post/1','/post/:item',date_trunc('day',now())-interval '1 second');
select t.pv('boundary_visit','/post/2','/post/:item',date_trunc('day',now())+interval '1 second');
insert into public.events(session_id,ts,surface,event_type,props) values
  ('stale_visit',now(),'page','view','{}'),
  ('stale_v2_visit',now(),'page','view','{"_measurement_verified":2,"measurement":{"version":2,"page_path":"/","visitor_id":"v_stale2"}}'),
  ('first_page',now()-interval '4 seconds','content','view','{}');
select t.pv('first_page','/post/3','/post/:item',now()-interval '2 seconds');
select t.eng('first_page',now()-interval '1 second',35000,80);
SQL
check "$(ex boundary_visit 'h.definition_version')" v13_legacy 'crossing the cutover remains legacy even from a truncated date query'
check "$(ex stale_visit 'h.definition_version')" v13_legacy 'unverified clients stay outside the new cohort'
check "$(ex stale_v2_visit 'h.definition_version')" v13_legacy 'an old client with a valid v2 envelope but no v6 page marker stays outside the cohort'
check "$(ex first_page "concat_ws(',',h.landing_path,h.page_views,h.activity_evidence)")" '/post/3,1,f' 'first page ignores earlier content/view and excludes stale dwell'
Q -c "delete from public.events where session_id in ('boundary_visit','stale_visit','stale_v2_visit','first_page')" >/dev/null
echo "--- traffic_daily today (net of suspected): entrances | engaged | bounces | views(compat) | page_views | moved_page | activity | suspected"
Q -F ' | ' -c "select entrances, engaged, bounces, views, page_views, moved_page, activity, suspected from public.traffic_daily where day=current_date"
check "$(Q -c "select concat_ws(',',entrances,engaged,bounces,views,page_views,moved_page,activity,suspected) from public.traffic_daily where day=current_date")" '4,3,1,13,10,2,2,30' 'traffic_daily today: 4 entrances, engaged 3 = moved 2 / activity 2 (E4 in both), bounce 1, pages 10 vs views 13'
echo "--- /stats (the real fn_ti_activity_pulse2029, 24 h): totals by class"
P=$(Q -c "select (public.fn_ti_activity_pulse2029(24))->'totals'")
echo "$P"
check "$(Q -c "select coalesce('$P'::jsonb#>>'{human,page_views}','withheld')||'/'||('$P'::jsonb#>>'{unknown,page_views}')")" 'withheld/34' '/stats page views: unknown 34 (E1 1 + E2 1 + E3 2 + wave 30; a post is ONE page); human class withheld (1 session < privacy floor 5)'
check "$(Q -c "select concat_ws(',','$P'::jsonb#>>'{unknown,computes}','$P'::jsonb#>>'{unknown,calculator}','$P'::jsonb#>>'{unknown,actions}')")" '2,2,7' '/stats unknown: computes 2 (E2), calculator 2 (E2 view + result), actions 7 (E2 typing 5 + compute 2)'
echo "=== Part 3: together with #1589 step 02 at the same test cutover ==="
if [ -f "$DIR/../measurement-reliability-20261127/02-classifier-activity-proof.sql" ]; then
  CUT2=$TODAY
  cat "$DIR/../measurement-reliability-20261127/02-classifier-activity-proof.sql" | sed -E "s/^\\\\set cutover .*/\\\\set cutover '$CUT2'/" | grep -v "if v_cut::timestamptz < now()" > "$DIR/.p_1589_02.sql"
  FH=$(md5f 'public.fn_human_entrances(date,date)'); FR=$(md5f 'public.refresh_traffic_daily_range_v1(date,date)')
  F .p_1589_02.sql
  check "$(md5f 'public.fn_human_entrances(date,date)')$(md5f 'public.refresh_traffic_daily_range_v1(date,date)')" "$FH$FR" '#1589 02 applies on top of this package and leaves fn_human_entrances and the refresh unchanged'
  check "$(ex E1_post_open_close c.clean_classification)$(ex E4_active_researcher c.clean_classification)" unknownhuman 'with #1589 02: classification still reads the new fn_human_entrances (E1 unknown, E4 human)'
  check "$(ex E2_one_page_compute "concat_ws(',',h.page_views,h.activity_evidence,h.engaged)")" '1,t,t' 'with #1589 02: activity measure unchanged (E2)'
else echo "FAIL Part 3: missing #1589 proposal"; exit 1; fi
echo "=== Last legacy day: release window is included exactly once ==="
check "$(snap_td)" "$TD0" 'the existing pre-cutover summaries remain unchanged'
Q <<'SQL' >/dev/null
insert into public.traffic_daily(day,entrances,engaged,bounces,views,visitors,searches,bots,suspected,updated_at)
values(current_date-1,1,0,1,1,1,0,0,0,date_trunc('day',now())-interval '45 minutes');
select t.pv('final_existing','/post/1','/post/:item',date_trunc('day',now())-interval '45 minutes 1 second');
select t.pv('final_release_start','/post/1','/post/:item',date_trunc('day',now())-interval '45 minutes');
select t.post('final_during_release',42,date_trunc('day',now())-interval '30 minutes');
select t.pv('final_crossing','/post/1','/post/:item',date_trunc('day',now())-interval '1 microsecond');
select t.pv('final_crossing','/post/2','/post/:item',date_trunc('day',now()));
select t.pv('first_new_day','/post/1','/post/:item',date_trunc('day',now()));
insert into public.events(session_id,ts,surface,event_type,is_bot)
values('final_bot',date_trunc('day',now())-interval '20 minutes','page','view',true);
SQL
check "$(ex first_new_day 'h.definition_version')" page_views_v6_20261129 'a fresh session starting exactly at cutover is v6'
check "$(ex final_crossing 'h.definition_version')" v13_legacy 'a session that crosses midnight remains outside v6'
Q -c "select public.refresh_traffic_daily_range_v1($R)" >/dev/null
check "$(Q -c "select concat_ws(',',entrances,engaged,bounces,views,visitors,searches,bots,suspected)
  from public.traffic_daily where day=current_date-1")" '4,1,3,5,4,0,1,0' 'last legacy day includes the entire 45-minute interval and excludes post-cutover views'
check "$(Q -c "select updated_at>=date_trunc('day',now()) and page_views is null and moved_page is null and activity is null
  from public.traffic_daily where day=current_date-1")" t 'the finalized row remains legacy with no v6 totals'
TD_FINAL=$(snap_td)
FINAL_ROW=$(Q -c "select to_jsonb(d) from public.traffic_daily d where day=current_date-1")
Q -c "select public.refresh_traffic_daily_range_v1($R)" >/dev/null
check "$(Q -c "select to_jsonb(d) from public.traffic_daily d where day=current_date-1")" "$FINAL_ROW" 'another refresh leaves the complete row and its timestamp frozen'
check "$(Q -c "select md5(string_agg(concat_ws('|',day,entrances,engaged,bounces,views,visitors,searches,bots,suspected),';' order by day))
  from public.traffic_daily where day < current_date-1")" "$TD0" 'older legacy rows retain their original totals'

Q <<'SQL' >/dev/null
select t.pv('retention_1','/post/a','/post/:item',now()-interval '15 minutes');
select t.pv('retention_1','/post/b','/post/:item',now()-interval '14 minutes');
select t.ev('retention_1','content','view',now()-interval '14 minutes', '{"kind":"post","item_id":42,"measurement":{"page_path":"/post/b"}}');
select t.ev('retention_1','nav_2029','post_link_intent',now()-interval '15 minutes', '{"from_surface":"post_latest","target_post_id":42,"measurement":{"page_path":"/post/a"}}');
select t.ev('retention_1','nav_2029','post_link_intent',now()-interval '14 minutes 30 seconds', '{"from_surface":"post_latest","target_post_id":42,"measurement":{"page_path":"/post/a"}}');
select t.ev('retention_1','nav_2029','post_link_intent',now()-interval '14 minutes', '{"from_surface":"post_latest","target_post_id":50,"measurement":{"page_path":"/post/a"}}');
select t.ev('retention_1','content','view',now()-interval '13 minutes', '{"kind":"post","item_id":50,"measurement":{"page_path":"/post/c"}}');
SQL
F ../sitewide-statistics-20261120/analytics_cache_producer_version_v1.fixture.sql
F ../sitewide-statistics-20261120/analytics_cache_get_v1.fixture.sql
F READING-FLOW-PRODUCER.sql
check "$(Q -c "select has_function_privilege('anon','public.fn_ti_reading_flow_2029(date,date,jsonb)','EXECUTE')")" f 'report stays internal'
day=$(Q -c "select current_date")
next_day=$(Q -c "select current_date+1")
check "$(Q -F '|' -v from="$day" -v to="$next_day" -f "$DIR/READING-FLOW-REPORT.sql")" 'unknown|post_latest|3|1' 'one verified arrival among three intents; repeated intent and content-only destination do not inflate arrivals'
Q <<'SQL' >/dev/null
select t.ev('retention_1','nav_2029','post_link_intent',now()-interval '14 minutes 20 seconds',
  jsonb_build_object('from_surface','post_body','target_post_token',left(encode(sha256(convert_to('/post/b','UTF8')),'hex'),40),
    'measurement',jsonb_build_object('page_path','/post/a')));
SQL
check "$(Q -F '|' -v from="$day" -v to="$next_day" -v agent_sessions='["retention_1"]' -f "$DIR/READING-FLOW-REPORT.sql")" "$(printf 'agent_test|post_body|1|1\nagent_test|post_latest|3|0')" 'body link lands through the canonical route token; named synthetic session is kept separate'
Q <<'SQL' >/dev/null
select t.pv('volume_'||g,'/post/volume','/post/:item',now()-interval '20 minutes') from generate_series(1,5000) g;
select t.pv('volume_'||g,'/post/next','/post/:item',now()-interval '19 minutes') from generate_series(1,5000) g;
select t.ev('volume_'||g,'content','view',now()-interval '19 minutes','{"kind":"post","item_id":42,"measurement":{"page_path":"/post/next"}}') from generate_series(1,5000) g;
select t.ev('volume_'||g,'nav_2029','post_link_intent',now()-interval '20 minutes',
  '{"from_surface":"post_latest","target_post_id":42,"measurement":{"page_path":"/post/volume"}}') from generate_series(1,5000) g;
SQL
Q -c "analyze public.events" >/dev/null
Q -c "update public.analytics_cache set expires_at=now()-interval '1 second' where producer='fn_ti_reading_flow_2029'" >/dev/null
started=$(date +%s%3N)
volume=$(Q -F '|' -v from="$day" -v to="$next_day" -f "$DIR/READING-FLOW-REPORT.sql")
elapsed=$(( $(date +%s%3N) - started ))
check "$(printf '%s\n' "$volume" | grep -F 'unknown|post_latest|5003|5000')" 'unknown|post_latest|5003|5000' '5,000 synthetic visits / 20,000 events, no automated classification from volume'
echo "20,000-event query elapsed: ${elapsed} ms (isolated PostgreSQL; not a live load test)"
started=$(date +%s%3N)
warm=$(Q -F '|' -v from="$day" -v to="$next_day" -f "$DIR/READING-FLOW-REPORT.sql")
check "$warm" "$volume" 'warm report returns exactly the cold result'
check "$(Q -c "select max(hit_count) from public.analytics_cache where producer='fn_ti_reading_flow_2029'")" 1 'warm reopening uses the existing cache'
echo "Warm report elapsed: $(( $(date +%s%3N) - started )) ms"

snap_new() { Q -c "select md5(string_agg(concat_ws('|',day,page_views,moved_page,activity),';' order by day)) from public.traffic_daily where page_views is not null"; }
set_snapshot=$(snap_new)
test -n "$set_snapshot"
F READING-FLOW-PRODUCER.rollback.sql
F ../measurement-reliability-20261127/02-classifier-activity-proof.rollback.sql
F ROLLBACK.sql
check "$(snap_new)" "$set_snapshot" 'rollback after cutover preserves every measured v6 summary'
Q -c "select public.refresh_traffic_daily_range_v1(current_date,current_date)" >/dev/null
check "$(snap_new)" "$set_snapshot" 'restored legacy refresh leaves preserved v6 summaries frozen'
check "$(snap_td)" "$TD_FINAL" 'pre-cutover daily history, including the completed final day, survives rollback'
echo "ALL $pass PASS"
