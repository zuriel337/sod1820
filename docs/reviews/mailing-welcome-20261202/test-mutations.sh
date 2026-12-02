#!/usr/bin/env bash
# test-mutations.sh: proves test-account-welcome-realpg.sh is not vacuous. Each mutation breaks ONE rule in a temporary copy of W1 and the
# whole isolated test must then FAIL. The real files are never modified. Isolated local PostgreSQL only (it runs the main test, which never touches Supabase).
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
TMPD=$(mktemp -d); trap 'rm -rf "$TMPD"' EXIT
n=0; caught=0
mutate() {  # name, python-expression old, new
  local name=$1 old=$2 new=$3
  n=$((n+1))
  python3 -I - "$HERE/W1-account-welcome-ledger.sql" "$TMPD/m$n.sql" "$old" "$new" <<'PY'
import sys
src,dst,old,new=sys.argv[1:5]
s=open(src,encoding='utf-8').read()
assert s.count(old)==1,(s.count(old),old)
open(dst,'w',encoding='utf-8').write(s.replace(old,new))
PY
  if W1_FILE="$TMPD/m$n.sql" "$HERE/test-account-welcome-realpg.sh" >"$TMPD/out$n.txt" 2>&1; then
    echo "NOT CAUGHT  mutation $n: $name"
  else
    caught=$((caught+1)); echo "CAUGHT      mutation $n: $name  -> $(grep -m1 '^FAIL' "$TMPD/out$n.txt" | cut -c1-150)"
  fi
}
mutate "one-live-greeting-per-address index made NON-unique (same index count, behaviour differs)" "create unique index if not exists account_welcome_ledger_addr_once_uidx on public.account_welcome_ledger (email_norm) where status in ('claimed', 'sent', 'retry', 'unknown');" "create index if not exists account_welcome_ledger_addr_once_uidx on public.account_welcome_ledger (email_norm) where status in ('claimed', 'sent', 'retry', 'unknown');"
mutate "allow a 4th attempt (>= 3 becomes >= 4)" "elsif l.attempts >= 3 then" "elsif l.attempts >= 4 then"
mutate "stale claims become retryable instead of unknown (30 minutes -> 30 years)" "l.claimed_at < now() - interval '30 minutes'" "l.claimed_at < now() - interval '30 years'"
mutate "ignore the old marketing welcome (legacy_welcome_sent never matches)" "and ev.created_at >= a.created_at - interval '1 minute')                                         then 'legacy_welcome_sent'" "and false)                                         then 'legacy_welcome_sent'"
mutate "greet unverified addresses (not_verified check removed)" "when a.email_confirmed_at is null                                                                                then 'not_verified'" "when false                                                                                then 'not_verified'"
mutate "write the address into email_events" "insert into public.email_events (email, campaign, event) values (null, 'account_welcome', 'sent')" "insert into public.email_events (email, campaign, event) values (l.email_norm, 'account_welcome', 'sent')"
mutate "client roles may execute the claim (grant to anon)" "grant execute on function public.account_welcome_claim_v1(integer)                           to service_role;" "grant execute on function public.account_welcome_claim_v1(integer)                           to service_role, anon;"
mutate "ledger not erased with the account (cascade removed)" "user_id             uuid        primary key references public.users (id) on delete cascade," "user_id             uuid        primary key,"
mutate "a bounce while waiting does not stop the retry" "and exists (select 1 from public.email_events ev where lower(ev.email) = l.email_norm and ev.event in ('bounced', 'complained'));" "and false;"
echo "mutations caught: $caught of $n"
[ "$caught" = "$n" ]
