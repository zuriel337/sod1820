#!/usr/bin/env bash
# usage: load.sh <dbname>   — creates a throwaway DB shaped like the live objects and loads the verbatim live definitions.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
db="$1"
psql -v ON_ERROR_STOP=1 -q -d "$db" -f "$here/shape.sql"
psql -v ON_ERROR_STOP=1 -q -d "$db" -f "$here/originals.sql"
# RLS-equivalent read policy of the live table: approved, or own
psql -v ON_ERROR_STOP=1 -q -d "$db" <<'SQL'
alter table public.research_contributions enable row level security;
create policy rc_public_read on public.research_contributions for select using (status = 'approved' or author_user_id = auth.uid());
grant select on public.research_contributions to anon, authenticated;
create trigger trg_rc_notify after insert or update of status on public.research_contributions for each row execute function public.notify_on_contribution();
revoke execute on function public.community_edit_message(uuid,text), public.community_guest_unreviewed(uuid[]), public.community_guest_review(uuid,text), public.community_can_moderate_guests() from public;
grant execute on function public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text), public.community_edit_message(uuid,text), public.community_can_moderate_guests() to authenticated;
grant execute on function public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text) to anon;
grant execute on function public.community_guest_unreviewed(uuid[]), public.community_guest_review(uuid,text) to authenticated;
SQL
