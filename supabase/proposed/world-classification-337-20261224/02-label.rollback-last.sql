-- Undoes ONLY the last run of 02-label.sql (the repeat for the rows that arrived later). The first run of 24.12.2026, 15:35 UTC, stays as approved.
-- 02-label.rollback.sql undoes every run. A row changed since by a person is left as it is and reported.
begin;
set local lock_timeout = '5s';
do $run$
declare r record; v_n int;
begin
  select id, candidate into r from public.decision_ledger where decision_type = 'material_label' and subject_ref = 'world-classification-337' and status = 'executed' order by created_at desc limit 1;
  if r.id is null or not exists (select 1 from public.decision_ledger d where d.decision_type = 'material_label' and d.subject_ref = 'world-classification-337' and d.status = 'executed' and d.id <> r.id) then
    raise exception 'there is no repeated run to undo';
  end if;
  update public.research_objects o set private_reason = null from jsonb_array_elements_text(r.candidate->'findings') x where o.id = x::uuid and o.private_reason is not null;
  update public.channel_updates cu set private_reason = null, status = x->>'was' from jsonb_array_elements(r.candidate->'messages') x
   where cu.id = (x->>'id')::uuid and (cu.status in ('intake', 'merged') or cu.status = 'private' and cu.private_reason is not null);
  get diagnostics v_n = row_count;
  update public.channel_updates cu set group_source_intake_public = (x->>'marker')::boolean from jsonb_array_elements(r.candidate->'messages') x
   where cu.id = (x->>'id')::uuid and cu.status = x->>'was' and cu.group_source_intake_public is distinct from (x->>'marker')::boolean;
  update public.decision_ledger set status = 'rejected', human_reason = 'rolled back', updated_at = now() where id = r.id;
  raise notice 'messages returned: % of %', v_n, jsonb_array_length(r.candidate->'messages');
end $run$;
commit;
