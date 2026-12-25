-- ROLLBACK PROPOSAL ONLY · NOT APPLIED. Needs ZURIEL's explicit approval (CLAUDE.md §0.4). Undoes 20261219000200_community_like_anchor_v1_PROPOSAL.sql.
-- Run on a throwaway local Postgres on 23.12.2026 (scripts/run-community-package-337-sql-test.sh); never on the live project.
-- Anchors created meanwhile are kept: retiring them removes likes and is a separate owner decision (the last lines of the proposal).
begin;
drop function if exists public.community_anchor_merge_v1(text, text);
drop function if exists public.community_like_anchor_v1(text, text);
drop index if exists public.research_contributions_like_anchor_uq;
-- The same exact-count replacement, in reverse; a mismatch aborts everything.
do $do$
declare d text; n int; spec record;
begin
  for spec in select * from (values
    ('admin_realtime_now',        $a$c.origin in ('openweb','community_2029') and c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null$a$,
                                  $b$c.origin in ('openweb','community_2029') and c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null and c.research_state <> 'like_anchor'$b$, 2),
    ('fn_ti_activity_pulse2029',  $a$where origin='community_2029' and status='approved' and created_at>=now()-make_interval(hours=>h)$a$,
                                  $b$where origin='community_2029' and research_state<>'like_anchor' and status='approved' and created_at>=now()-make_interval(hours=>h)$b$, 1),
    ('fn_ti_domain_actions2029',  $a$where origin='community_2029' and created_at >= t0 and created_at < t1$a$,
                                  $b$where origin='community_2029' and research_state<>'like_anchor' and created_at >= t0 and created_at < t1$b$, 2)
  ) as t(fname, new_text, old_text, expected)
  loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = spec.fname;
    n := (length(d) - length(replace(d, spec.old_text, ''))) / nullif(length(spec.old_text), 0);
    if n is distinct from spec.expected then raise exception 'anchor counter rollback: % expected % occurrences, found %', spec.fname, spec.expected, n; end if;
    execute replace(d, spec.old_text, spec.new_text);
  end loop;
end $do$;
commit;
