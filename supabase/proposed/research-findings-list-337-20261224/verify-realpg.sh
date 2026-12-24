#!/usr/bin/env bash
# Throwaway local PostgreSQL 16 only: no live address, no credentials, no production data.
# It reuses package 20A's own harness (fixtures with the exact live function texts, the schema stand-ins and the shared readers),
# stops it after research_findings_v1 is applied, then applies THIS package's reader and runs its acceptance.
# Usage: P20A_DIR=<checkout of supabase/proposed/research-activity-layers-337-20261224> bash verify-realpg.sh
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); P20A=${P20A_DIR:?set P20A_DIR to the 20A package directory}
W=$(mktemp -d); cp -R "$P20A/." "$W/"; cp "$HERE"/01-list-reader*.sql "$W/"; chmod -R a+rX "$W"
{ sed -n '1,/^run 03-shared-readers.sql/p' "$P20A/verify-realpg.sh"
  cat <<'X'
# ---------------- this package ----------------
Q <<'S'
alter table channel_updates add column if not exists channel text, add column if not exists created_at timestamptz default now(), add column if not exists image_url text, add column if not exists thumb_url text;
create table if not exists community_tree_hints(contribution_id uuid primary key, entered_at timestamptz default now(), entered_by uuid, numbers int[]);
S
L() { Q -c "select $2 from (select research_findings_list_v1($1) j) x"; }
is "$(Q -c "select to_regprocedure('research_findings_list_v1(integer,integer,text)') is null")" t 'before: no list reader'
run 01-list-reader.sql
if run 01-list-reader.sql 2>/dev/null; then is applied refused 'second apply'; else is refused refused 'a second apply stops at the gate'; fi
# 1. the list is the totals' own findings: the same number, for every probed number
for pn in 358 376 500 611 617; do
  is "$(L "$pn,40" "jsonb_array_length(j->'items')")" "$(Q -c "select (research_findings_v1('number','$pn')->>'findings')")" "the list of $pn holds exactly the findings of the total"
done
# 2. research approval is not a condition; a processed-and-approved finding is marked as such
is "$(L "358,40" "(select count(*) from jsonb_array_elements(j->'items') i where (i->>'research')::boolean)||'/'||jsonb_array_length(j->'items')")" '4/6' 'number 358: six findings listed, four of them approved by research'
# 3. nothing private, rejected, orphaned, person-only or encrypted is listed, and no unnamed researcher is named
is "$(L "358,40" "(select count(*) from jsonb_array_elements(j->'items') i where i->>'text' ~ '(^|[^א-ת])(פרטי|אישי|נדחה)([^א-ת]|$)' or i->>'text' like '%מקור שנמחק%' or i::text like '%hidden%')")" 0 'private, person-only, rejected, deleted-source and hidden-profile material never appears'
# 4. one finding of two rows (a waiting copy and an approved one) is one item that keeps its approval
is "$(L "376,40" "jsonb_array_length(j->'items')||' '||((j->'items'->0->>'research')::boolean)||' '||jsonb_array_length(j->'items'->0->'sources')")" '1 true 2' 'the same finding from two researchers and the library: one item, approved wins, both sources kept'
# 5. keyset paging: pages of two cover every finding once
Q <<'S'
do $x$ declare c text := null; n int := 0; seen text[] := '{}'; j jsonb; i jsonb; begin
 loop
  j := research_findings_list_v1(358, 2, c);
  for i in select * from jsonb_array_elements(j->'items') loop
    if (i->>'key') = any(seen) then raise exception 'repeated %', i->>'key'; end if; seen := seen || (i->>'key'); n := n + 1; end loop;
  exit when j->>'next' is null; c := j->>'next';
 end loop;
 if n <> 6 then raise exception 'paging covered % of 6', n; end if;
end $x$;
S
is ok ok 'paging by two covers all six findings once, without repeats'
is "$(L "358,40" "(j->>'next') is null")" t 'one full page has no next cursor'
is "$(Q -c "select count(*) from (values (research_findings_list_v1(0)),(research_findings_list_v1(null)),(research_findings_list_v1(358,2,'x')),(research_findings_list_v1(358,2,'2026-01-01|zz'))) v(j) where j is null")" 4 'a bad number or cursor answers null'
# 6. the manual hint is kept, and a hinted message that is evidence of a finding is flagged, so a client shows it once
Q -c "insert into community_tree_hints(contribution_id,numbers) select id,'{358}' from research_contributions where body='תרומה' and target_id='358'"
is "$(L "358,40" "(select count(*) from jsonb_array_elements(j->'items') i where (i->>'hinted')::boolean)")" 1 'the hinted contribution is flagged on the finding it is evidence of'
# 7. a candidate with an open source is listed as not yet approved; the same row with a closed source leaves
Q <<'S'
insert into channel_updates(id,status,channel,created_at) values ('00000000-0000-0000-0000-0000000000a1','live','torat-haremez',now());
insert into research_objects(kind,statement,value,source,source_ref,status,privacy_scope) values ('fact','ממתין לאישור',4242,'channel_updates','channel_updates:00000000-0000-0000-0000-0000000000a1#z','candidate','public');
S
is "$(L "4242,12" "jsonb_array_length(j->'items')||' '||(j->'items'->0->>'research')||' '||(j->'items'->0->'source'->>'kind')")" '1 false channel_updates' 'a candidate with an open source is public material, not private: listed, research=false'
# 20A rule (ZURIEL 24.12.2026): waiting for processing is a work state, not privacy: a private-status message of an opened group still counts
Q -c "update channel_updates set status='private' where id='00000000-0000-0000-0000-0000000000a1'"
is "$(L "4242,12" "jsonb_array_length(j->'items')")" 1 'a message waiting for processing in an opened group stays listed'
# a group whose opening was not decided does not count
Q -c "update channel_updates set channel='blaze-888' where id='00000000-0000-0000-0000-0000000000a1'"
is "$(L "4242,12" "jsonb_array_length(j->'items')")" 0 'when its source closes (a group not opened) it leaves'
# 8. the list says nothing about the tree except the place, and does not require one
is "$(L "358,40" "(select count(*) from jsonb_array_elements(j->'items') i where i->'tree' <> 'null'::jsonb)||'/'||jsonb_array_length(j->'items')")" '1/6' 'one of the six has a place in the tree; the other five are listed without it'
# 9. grants: public readers, no write
is "$(Q -c "select has_function_privilege('anon','research_findings_list_v1(integer,integer,text)','execute')::text||has_function_privilege('authenticated','research_findings_list_v1(integer,integer,text)','execute')::text||(select bool_or(a.grantee = 'PUBLIC') from information_schema.routine_privileges a where a.routine_name='research_findings_list_v1')::text")" truetruefalse 'anon and authenticated may read; no public grant'
is "$(Q -c "select provolatile::text from pg_proc where proname='research_findings_list_v1'")" s 'the reader is stable: it cannot write'
# 10. the existing totals are unchanged by this reader
is "$(Q -c "select (research_findings_v1('number','358')->>'findings')")" 6 'research_findings_v1 is untouched'
Q -f "$D/01-list-reader.rollback.sql" >/dev/null
is "$(Q -c "select to_regprocedure('research_findings_list_v1(integer,integer,text)') is null")" t 'rollback removes the reader and nothing else'
echo "ALL $n PASSED"
X
} > "$W/_run.sh"
bash "$W/_run.sh" 2>&1 | tail -40; rm -rf "$W"
