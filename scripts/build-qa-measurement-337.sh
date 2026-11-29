#!/usr/bin/env bash
# Generate one transaction for the QA SQL editor. No network or DB side effects.
set -euo pipefail
cd "$(dirname "$0")/.."
head=17be24b76ba8bb44b7122ac26b05edf8f48da8d3
cat qa/measurement-337/schema-base.sql qa/measurement-337/ingest-event-base.sql
for path in   supabase/proposed/measurement-reliability-20261127/01-ingest-event-engagement-v2.sql   supabase/proposed/measurement-allowlist-20261127/PROPOSAL.sql   supabase/proposed/measurement-allowlist-20261127/READING-FLOW.sql; do
  git show "$head:$path" | sed -E '/^(begin;|commit;|\\set ON_ERROR_STOP on)$/d'
done
cat <<'SQL'
revoke all on function public.ingest_event(text,text,text,text,text,text,text,text,text,text,smallint,jsonb,jsonb,boolean)
  from public, anon, authenticated, service_role;
grant execute on function public.ingest_event(text,text,text,text,text,text,text,text,text,text,smallint,jsonb,jsonb,boolean) to anon;
notify pgrst, 'reload schema';
commit;
SQL
