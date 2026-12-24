#!/usr/bin/env bash
# Runs supabase/proposed/COMMUNITY_PACKAGE_337_ISOLATED_TEST.sql on an empty Postgres cluster that this script creates and stops.
# It never connects to any other server: the cluster listens on a private socket directory only. Synthetic data only.
set -euo pipefail
repo="$(cd "$(dirname "$0")/.." && pwd)"
bin="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
[ -x "$bin/initdb" ] || { echo "Postgres server binaries not found: set PG_BIN"; exit 2; }
work="$(mktemp -d)"; mkdir "$work/data" "$work/sock"
run() { if [ "$(id -u)" = 0 ]; then runuser -u postgres -- "$@"; else "$@"; fi; }
[ "$(id -u)" = 0 ] && chown -R postgres "$work"
trap 'run "$bin/pg_ctl" -D "$work/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$work"' EXIT
# The World reader that is live today, taken from the proposal that created it (both compared with the live functions on 23.12.2026).
awk '/^create function public.world_group_source_arrivals_v2\(/{on=1} on{print} on&&/^\$function\$;/{exit}' \
  "$repo/supabase/proposed/20261111234000_group_source_media_v1_PROPOSAL.sql" > "$work/world.sql"
# The mail reader that is live today: the function of its applied proposal, without the one-time data steps around it.
awk '/^create or replace function public.community_mail_arrivals_v1\(/{on=1} on{print} on&&/^grant execute/{exit}' \
  "$repo/supabase/proposed/20261219000100_community_mail_arrivals_v1_PROPOSAL.sql" > "$work/mail.sql"
[ -s "$work/world.sql" ] && [ -s "$work/mail.sql" ]; chmod -R a+rX "$work"
run "$bin/initdb" -D "$work/data" -U postgres -A trust --no-locale -E UTF8 >/dev/null
run "$bin/pg_ctl" -D "$work/data" -o "-c listen_addresses='' -k $work/sock" -l "$work/data/log" -w start >/dev/null
env -u PGHOST -u PGPASSWORD -u DATABASE_URL psql -X -h "$work/sock" -U postgres -d postgres -v live_world="$work/world.sql" -v live_mail="$work/mail.sql" -v repo="$repo" \
  -f "$repo/supabase/proposed/COMMUNITY_PACKAGE_337_ISOLATED_TEST.sql"
