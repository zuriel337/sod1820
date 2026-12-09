#!/bin/bash
# usage: run.sh <port> <dir> <old|new>   (psql against the throwaway database "t")
PORT=$1; DIR=$2; MODE=$3
Q() { psql -h "$DIR" -p "$PORT" -U postgres -d t -X -At -v ON_ERROR_STOP=1 -c "$1"; }
FAIL=0
chk() { # name expected actual
  if [ "$2" = "$3" ]; then echo "[$MODE] PASS  $1 (= $3)"; else echo "[$MODE] DIFF  $1: expected '$2', got '$3'"; FAIL=$((FAIL+1)); fi
}
COV='{"source_status":"AVAILABLE","missing_or_invalid_content_length_requests":0}'
HOT=$((120*1024*1024)); CRIT=$((600*1024*1024))
ST="public.fn_storage_egress_observed_24h()->'storage_egress_observed_24h_coverage'"

Q "select t_reset()" >/dev/null; Q "select t_hour_row(i, 1000000, '$COV') from generate_series(1,24) i" >/dev/null
chk "R1 24 stated-coverage hours stay COMPLETE" COMPLETE "$(Q "select $ST->>'status'")"
chk "R1 guard state OK" OK "$(Q "select public.fn_storage_egress_observed_24h()->'storage_egress_guard'->>'state'")"

Q "select t_reset()" >/dev/null; Q "select t_hour_row(i, 1000000, null) from generate_series(1,24) i" >/dev/null
chk "R2 24 hours without a coverage object are NOT complete" PARTIAL "$(Q "select $ST->>'status'")"
chk "R2 guard state is PARTIAL, not OK" PARTIAL "$(Q "select public.fn_storage_egress_observed_24h()->'storage_egress_guard'->>'state'")"
chk "R2 the 24h total field stays empty when not complete" "" "$(Q "select public.fn_storage_egress_observed_24h()->>'storage_egress_observed_24h_bytes'")"
chk "R2 observed bytes are still counted (no data dropped)" 24000000 "$(Q "select public.fn_storage_egress_observed_24h()->>'storage_egress_observed_24h_observed_bytes'")"
chk "R2 unverified hours are reported" 24 "$(Q "select $ST->>'unverified_hours'")"

Q "select t_reset()" >/dev/null
Q "select t_hour_row(1, 5000, '{\"source_status\":\"UNAVAILABLE\",\"missing_or_invalid_content_length_requests\":0}')" >/dev/null
Q "select t_hour_row(2, 7000, null)" >/dev/null
chk "R3 an explicit UNAVAILABLE source is excluded; the unstated one is counted" 1 "$(Q "select $ST->>'observed_hours'")"

# sensor_stale
Q "select t_reset()" >/dev/null; Q "select t_hour_row(9, 1000000, null)" >/dev/null
Q "select fn_health_watch()" >/dev/null; Q "select fn_health_watch()" >/dev/null
chk "A1 two calls -> one alert" 1 "$(Q "select t_alerts('sensor_stale')")"
Q "update work_log set created_at = now() - interval '7 hours'" >/dev/null; Q "select fn_health_watch()" >/dev/null
chk "A2 same last window 7h later -> still one alert (old rule: a second one every 6h)" 1 "$(Q "select t_alerts('sensor_stale')")"
Q "update work_log set created_at = now() - interval '25 hours'" >/dev/null; Q "select fn_health_watch()" >/dev/null
chk "A3 same last window 25h later -> one daily reminder" 2 "$(Q "select t_alerts('sensor_stale')")"
Q "select t_hour_row(5, 1000000, '$COV')" >/dev/null; Q "select fn_health_watch()" >/dev/null
chk "A4 the sensor came back and stopped again at another window -> alerts at once" 3 "$(Q "select t_alerts('sensor_stale')")"

# warn / critical
Q "select t_reset()" >/dev/null; Q "select t_hour_row(1, $HOT, '$COV')" >/dev/null
Q "select fn_health_watch()" >/dev/null; Q "select fn_health_watch()" >/dev/null
chk "W1 two calls on a hot hour -> one warn" 1 "$(Q "select t_alerts('warn')")"
Q "update work_log set created_at = now() - interval '2 hours'" >/dev/null; Q "select fn_health_watch()" >/dev/null
chk "W2 same condition 2h later -> no second warn (old rule: every hour)" 1 "$(Q "select t_alerts('warn')")"
Q "update work_log set created_at = now() - interval '7 hours'" >/dev/null; Q "select fn_health_watch()" >/dev/null
chk "W3 same condition 7h later -> one reminder" 2 "$(Q "select t_alerts('warn')")"

Q "select t_reset()" >/dev/null; Q "select t_hour_row(1, $HOT, '$COV')" >/dev/null; Q "select fn_health_watch()" >/dev/null
Q "update analytics_cache set payload = jsonb_set(payload,'{storage_get_bytes}', to_jsonb($CRIT::bigint))" >/dev/null; Q "select fn_health_watch()" >/dev/null
chk "C1 warn then critical on the same window -> the critical is NOT suppressed" 1 "$(Q "select t_alerts('critical')")"
Q "select fn_health_watch()" >/dev/null
chk "C2 critical repeated within the hour -> suppressed" 1 "$(Q "select t_alerts('critical')")"
Q "update work_log set created_at = now() - interval '90 minutes'" >/dev/null; Q "select fn_health_watch()" >/dev/null
chk "C3 critical still on after 90 min -> repeats (hourly)" 2 "$(Q "select t_alerts('critical')")"

Q "select t_reset()" >/dev/null; Q "select t_hour_row(1, 1000000, '$COV')" >/dev/null; Q "select fn_health_watch()" >/dev/null
chk "N1 a healthy fresh hour -> no alert at all" 0 "$(Q "select count(*) from work_log")"
echo "[$MODE] differences: $FAIL"
