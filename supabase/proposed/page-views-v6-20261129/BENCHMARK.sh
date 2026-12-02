#!/usr/bin/env bash
# Local PostgreSQL only. Model ~450k total events and ~100k events in the 28-day window.
# The past-cutover copies are for synthetic test data only. ACCEPTANCE.sh tests the real time guards.
set -euo pipefail
DIR=$(cd "$(dirname "$0")" && pwd)
REL="$DIR/../measurement-reliability-20261127"
PG_BIN=${PG_BIN:-/usr/lib/postgresql/17/bin}
TMP=$(mktemp -d)
"$PG_BIN/initdb" -D "$TMP/data" -A trust -U postgres >/dev/null
"$PG_BIN/pg_ctl" -D "$TMP/data" -o "-k $TMP -p 54394 -c listen_addresses= -c timezone=UTC" -l "$TMP/postgres.log" -w start >/dev/null
trap '"$PG_BIN/pg_ctl" -D "$TMP/data" -m fast -w stop >/dev/null; rm -rf "$TMP"' EXIT
PSQL=("$PG_BIN/psql" -h "$TMP" -p 54394 -U postgres -d postgres -X -v ON_ERROR_STOP=1)
Q() { "${PSQL[@]}" -qtAX "$@"; }
F() { "${PSQL[@]}" -q -f "$1" >/dev/null; }
F "$DIR/fixtures/acceptance-schema.sql"
for name in fn_human_entrances refresh_traffic_daily_range_v1 fn_ti_surface2029; do F "$DIR/fixtures/$name.live-20261129.sql"; done
F "$REL/fixtures/fn_ti_clean_classification.live-20261127.sql"
for name in fn_ti_activity_pulse2029 analytics_cache_get_v1 analytics_cache_producer_version_v1; do F "$REL/fixtures/$name.live-20261130.sql"; done
Q -c 'revoke all on function public.fn_human_entrances(date,date) from public, anon, authenticated, service_role;
  revoke all on function public.refresh_traffic_daily_range_v1(date,date) from public, anon, authenticated; grant execute on function public.refresh_traffic_daily_range_v1(date,date) to service_role;'
FROM=$(Q -c "select current_date-27")
TO=$(Q -c "select current_date+1")
CUT="$FROM 00:00:00+00"
# Only the chronological guard is removed in these temporary copies. Every fingerprint guard still runs.
for spec in "$DIR/PROPOSAL.sql" "$REL/02-classifier-activity-proof.sql"; do
  grep -E -v 'if (c|v_cut::timestamptz) <=? now\(\)' "$spec" > "$TMP/$(basename "$spec")"
  test "$(wc -l < "$spec")" -eq "$(( $(wc -l < "$TMP/$(basename "$spec")") + 1 ))"
  "${PSQL[@]}" -q -v cutover="$CUT" -f "$TMP/$(basename "$spec")" >/dev/null
done
F "$REL/03-floors-by-visitor.sql"
F "$DIR/READING-FLOW-PRODUCER.sql"

"${PSQL[@]}" -q -v cutover="$CUT" <<'SQL'
-- Simulated recent and archive partitions. The source corpus is entirely synthetic.
alter table public.events rename to events_shape;
create table public.events (like public.events_shape including defaults) partition by range(ts);
drop table public.events_shape;
select format('create table public.events_archive_%s partition of public.events for values from (%L) to (%L)',
              g, :'cutover'::timestamptz - make_interval(days=>g*28),
              :'cutover'::timestamptz - make_interval(days=>(g-1)*28))
from generate_series(1,4) g \gexec
select format('create table public.events_recent partition of public.events for values from (%L) to (%L)',
              :'cutover'::timestamptz, :'cutover'::timestamptz + interval '28 days') \gexec
create table public.events_default partition of public.events default;
create index events_ts on public.events(ts);
create index events_sod_ts on public.events(sod_id, ts);
create index events_surface on public.events(surface);

insert into public.events(ts,sod_id,session_id,surface,event_type,path,props,is_bot)
select :'cutover'::timestamptz - (1+(g%112)) * interval '1 day' + (g%72000) * interval '1 second',
       'archive_visitor_' || (g/7), 'archive_' || (g/4), 'page', 'view', '/number/:value',
       jsonb_build_object('_measurement_verified',2,'measurement',jsonb_build_object('page_path','/number/1820')),
       g%31=0
from generate_series(1,350000) g;

with visits as (
  select i, :'cutover'::timestamptz + ((i*97)%2332800) * interval '1 second' as ts
  from generate_series(1,25000) i
)
insert into public.events(ts,sod_id,session_id,surface,event_type,path,props,is_bot)
select ts + (v.step-1) * interval '1 second', 'visitor_'|| (i%19000), 'visit_'||i, v.surface, v.event_type, v.page,
       jsonb_build_object('_measurement_verified',2,'page_views_version',6,'measurement',jsonb_build_object('page_path',v.page))
       || v.props, i%31=0
from visits cross join lateral (values
  (1,'page','view', case when i%4=0 then '/number/1820' else '/post/source' end,'{}'::jsonb),
  (2,case when i%10=0 or i%4=0 then 'activity_2029' else 'nav_2029' end,
     case when i%10=0 then 'compute' when i%4=0 then 'search' else 'post_link_intent' end, '/post/source',
     case when i%10=0 then '{"number":42}'::jsonb when i%4=0 then '{}'::jsonb
       else '{"from_surface":"post_latest","target_post_id":42}'::jsonb end),
  (3,'page','view','/post/target','{}'::jsonb),
  (4,'content','view','/post/target','{"kind":"post","item_id":42}'::jsonb)
) v(step,surface,event_type,page,props);

insert into public.search_log(value,created_at) select 31415,now()-interval '1 year' from generate_series(1,40);
insert into public.page_views(kind) select 'number' from generate_series(1,200);
analyze public.events;
select count(*) as total_events,
       count(*) filter(where ts >= :'cutover'::timestamptz) as events_in_window,
       current_setting('server_version') as server_version
from public.events;
SQL
measure() {
  local label=$1 sql=$2
  echo "$label"
  "${PSQL[@]}" -q -c "set statement_timeout='45s'" -c '\timing on' -c "$sql"
}
report="select md5(public.fn_ti_reading_flow_2029('$FROM','$TO','[]')::text) as result_md5"
pulse="select md5(public.fn_ti_activity_pulse2029(720)::text) as result_md5"
for repetition in 1 2 3; do
  # Cold refers to the application cache. All data and both cache rows are synthetic.
  Q -c "update public.analytics_cache set expires_at=now()-interval '1 second'" >/dev/null
  echo "Repetition $repetition"
  measure '28-day reading flow (cold)' "$report"
  measure '28-day reading flow (hot)' "$report"
  measure '720-hour /stats producer (cold)' "$pulse"
  measure '720-hour /stats producer (hot)' "$pulse"
done
Q -c "select producer,hit_count from public.analytics_cache order by producer"
test "$(Q -c "select count(*) from public.analytics_cache where hit_count>=1")" = 2
test "$(Q -c "select ((p#>'{history,top_values}')='[]'::jsonb and p#>>'{computed,mask}'='*****'
  and (p#>>'{history,number_views_total}')::int>=200 and (p#>>'{history,gematria_total}')::int>=40)
  from (select public.fn_ti_activity_pulse2029(720) p) x")" = t
test "$(Q -c "select count(*) from public.search_log where value=31415")" = 40
echo 'PASS private rankings masked, historical counts preserved, both existing cache paths reused'
