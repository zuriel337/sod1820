#!/usr/bin/env bash
# Isolated proof (29.11.2026, read-only for production): one post entrance that writes page/view AND content/view,
# against the LIVE definitions of fn_human_entrances (md5 dc60e1bc…, fixture in this folder) and fn_ti_clean_classification
# (md5 cf9bb5f3…, the fixture of #1589). Then the REAL #1589 step 02 is applied and the same rows are read again.
# Throwaway local PostgreSQL 16; nothing touches Supabase.  usage: bash run-isolated.sh   (needs the #1589 branch fetched)
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../../../.." && pwd)
B=${PKG_REF:-origin/claude/stats-measurement-package-20261127}
PG_BIN=${PG_BIN:-/usr/lib/postgresql/16/bin}
TMP=$(mktemp -d); chmod 755 "$TMP"
RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su postgres -s /bin/bash -c); fi
as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
chown postgres "$TMP" 2>/dev/null || true
as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"
as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p 54397 -c listen_addresses=' -l $TMP/log -w start >/dev/null"
trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
PSQL=("$PG_BIN/psql" -h "$TMP" -p 54397 -U postgres -d postgres -v ON_ERROR_STOP=1)
Q() { "${PSQL[@]}" -qtAX "$@"; }
F() { "${PSQL[@]}" -qX -f "$1" >/dev/null; }
pass=0; check() { if [ "$1" = "$2" ]; then pass=$((pass+1)); echo "PASS $3"; else echo "FAIL $3 (got '$1', want '$2')"; exit 1; fi; }
git -C "$ROOT" show "$B:supabase/proposed/measurement-reliability-20261127/fixtures/fn_ti_clean_classification.live-20261127.sql" > "$TMP/cls.sql"
git -C "$ROOT" show "$B:supabase/proposed/measurement-reliability-20261127/02-classifier-activity-proof.sql" > "$TMP/02.src.sql"
Q -c "create table public.events(event_id uuid default gen_random_uuid(), ts timestamptz default now(), sod_id text, person_id uuid, session_id text, surface text, event_type text,
        path text, ref_host text, via text, app_context text, device text, journey_id text, depth_reached smallint, utm jsonb, is_bot boolean default false, props jsonb, ingest_at timestamptz default now());
      create table public.persons(person_id uuid, account_user_id uuid);"
F "$HERE/fn_human_entrances.live-20261129.sql"; F "$TMP/cls.sql"
check "$(Q -c "select md5(pg_get_functiondef('public.fn_human_entrances(date,date)'::regprocedure))")" dc60e1bcf2c74be8279658d8561bc043 'fixture = live fn_human_entrances (md5)'
check "$(Q -c "select md5(pg_get_functiondef('public.fn_ti_clean_classification(date,date)'::regprocedure))")" cf9bb5f396949bffb1c4dcfda3fbab71 'fixture = live fn_ti_clean_classification (md5)'

# Events are written the way the live public build writes them (v2 envelope; post = page/view + content/view + entry_2029/orientation_shown).
Q <<'SQL'
create function pg_temp.entrance(s text, page text, src text, post boolean, t timestamptz) returns void language sql as $$
  insert into public.events(session_id,sod_id,ts,surface,event_type,path,props) values
   (s, 'v_'||s, t,                         'page','view', case when post then '/post/:item' else '/number/:value' end,
      jsonb_build_object('measurement', jsonb_build_object('version',2,'page_path',page,'visitor_id','v_'||s))),
   (s, 'v_'||s, t + interval '50 ms',      'arrival','source', null, jsonb_build_object('source',src));
  insert into public.events(session_id,sod_id,ts,surface,event_type,props)
   select s, 'v_'||s, t + interval '300 ms', x.surface, x.et, x.p from (values
     ('content','view', jsonb_build_object('kind','post','item_id',4242)),
     ('entry_2029','orientation_shown', '{}'::jsonb)) x(surface,et,p) where post $$;
create function pg_temp.eng(s text, t timestamptz, em int, sc int) returns void language sql as $$
  insert into public.events(session_id,sod_id,ts,surface,event_type,props) values (s,'v_'||s,t,'page','engagement',
    jsonb_build_object('engagement_version',1,'engaged_ms',em,'visible_ms',em+1000,'max_scroll_pct',sc,'idle_threshold_ms',20000,'flush_reason','pagehide')) $$;
-- the entrances (timestamps two hours ahead so they fall after the #1589 cutover applied below)
select pg_temp.entrance('P1_post_no_engagement', '/post/4242', 'google', true,  now()+interval '2 hours');
select pg_temp.entrance('P2_post_real_engagement','/post/4242','google', true,  now()+interval '2 hours 1 minute');
select pg_temp.eng('P2_post_real_engagement', now()+interval '2 hours 2 minutes', 34000, 72);
insert into public.events(session_id,sod_id,ts,surface,event_type,props) values ('P2_post_real_engagement','v_P2_post_real_engagement', now()+interval '2 hours 3 minutes','calculator','search','{}');
select pg_temp.entrance('P3_post_auto_credit', '/post/4242', 'google', true, now()+interval '2 hours 4 minutes');
select pg_temp.eng('P3_post_auto_credit', now()+interval '2 hours 5 minutes', 15000, 0);
select pg_temp.entrance('N1_number_no_engagement','/number/7','google', false, now()+interval '2 hours 6 minutes');
-- a wave: 30 identical no-engagement google landings on ONE post and 30 on ONE number page, all in the same hour (rule v4 threshold 25)
select pg_temp.entrance('WP'||g, '/post/9999',  'google', true,  date_trunc('hour', now()+interval '3 hours') + (g||' seconds')::interval) from generate_series(1,30) g;
select pg_temp.entrance('WN'||g, '/number/99',  'google', false, date_trunc('hour', now()+interval '3 hours') + (g||' seconds')::interval) from generate_series(1,30) g;
SQL
D="(current_date-1)::date, (current_date+2)::date"
show() { echo "--- $1"; Q -F ' | ' -c "select h.session_id, h.views, h.engaged, h.bounce, h.suspected_bot, coalesce(c.clean_classification,'-') clean,
   (select count(*) from public.events e where e.session_id=h.session_id and e.surface='page' and e.event_type='view') page_views_v6,
   (select count(*) from public.events e where e.session_id=h.session_id and e.surface='page' and e.event_type='view')=1
     and h.interactions=0 as bounce_v6
  from public.fn_human_entrances($D) h left join public.fn_ti_clean_classification($D) c using(session_id)
  where h.session_id in ('P1_post_no_engagement','P2_post_real_engagement','P3_post_auto_credit','N1_number_no_engagement','WP1','WN1') order by 1"; }
row() { Q -c "select $2 from public.fn_human_entrances($D) h left join public.fn_ti_clean_classification($D) c using(session_id) where h.session_id='$1'"; }
show "BEFORE #1589 (live v13 definitions): session | views | engaged | bounce | suspected | clean | page_views (v6) | bounce (v6)"
check "$(row P1_post_no_engagement 'h.views||h.engaged::text||h.bounce::text')" '2truefalse' 'P1 post, no engagement: views=2, ENGAGED, not bounce (content/view counted as a view)'
check "$(row P2_post_real_engagement 'h.views||h.engaged::text||h.bounce::text')" '2truefalse' 'P2 post, real engagement: the same legacy outcome as P1 (indistinguishable)'
check "$(row N1_number_no_engagement 'h.views||h.engaged::text||h.bounce::text')" '1falsetrue' 'N1 number page, no engagement: views=1, bounce (no second view event)'
check "$(row P1_post_no_engagement 'c.clean_classification')" 'unknown' 'P1 clean class: unknown (clean layer is not fooled)'
check "$(row P2_post_real_engagement 'c.clean_classification')" 'human' 'P2 clean class: human'
check "$(row P3_post_auto_credit 'c.clean_classification')" 'human' 'P3 automatic 15 s credit, no scroll: human today'
check "$(Q -c "select count(*) filter (where suspected_bot) from public.fn_human_entrances($D) where session_id like 'WP%'")" 0 'post wave (30/hour/path): rule v4 does NOT fire (views=2 because of content/view)'
check "$(Q -c "select count(*) filter (where suspected_bot) from public.fn_human_entrances($D) where session_id like 'WN%'")" 30 'number wave (30/hour/path): rule v4 fires'
check "$(Q -c "select count(*) filter (where engaged) from public.fn_human_entrances($D) where session_id like 'WP%'")" 30 'post wave: all 30 counted ENGAGED in traffic_daily terms'
check "$(Q -c "select count(*) filter (where (select count(*) from public.events e where e.session_id=h.session_id and e.surface='page' and e.event_type='view')=1 and h.interactions=0) from public.fn_human_entrances($D) h where h.session_id like 'WP%'")" 30 'post wave by the v6 definition (page_views only): all 30 are bounces'

# ---- apply the REAL #1589 step 02 (cutover one minute ahead, as its own realpg test does) ----
CUT=$(Q -c "select to_char((now()+interval '1 minute') at time zone 'UTC','YYYY-MM-DD HH24:MI:SS')||'+00'")
sed -E "s/^\\\\set cutover .*/\\\\set cutover '$CUT'/" "$TMP/02.src.sql" > "$TMP/02.sql"; F "$TMP/02.sql"
check "$(Q -c "select md5(pg_get_functiondef('public.fn_human_entrances(date,date)'::regprocedure))")" dc60e1bcf2c74be8279658d8561bc043 '#1589 step 02 does not touch fn_human_entrances'
show "AFTER #1589 step 02"
check "$(row P1_post_no_engagement 'h.views||h.engaged::text||h.bounce::text')" '2truefalse' 'after 02: P1 still views=2, ENGAGED (legacy unchanged)'
check "$(row P3_post_auto_credit 'c.clean_classification')" 'unknown' 'after 02: P3 automatic credit only -> unknown (the part #1589 does fix)'
check "$(row P2_post_real_engagement 'c.clean_classification')" 'human' 'after 02: P2 still human'
check "$(Q -c "select count(*) filter (where suspected_bot) from public.fn_human_entrances($D) where session_id like 'WP%'")" 0 'after 02: post wave still escapes rule v4'
echo "ALL $pass PASS"
