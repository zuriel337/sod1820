-- Closes again exactly the findings one restoration opened, by its receipt. Choose the same list. A finding that was changed since is closed as well: closing is always safe.
begin;
set local sod.restore_list = 'L1';
do $run$
declare v record; v_n int;
begin
  select id, candidate into v from public.decision_ledger where decision_type = 'material_restore' and subject_ref = current_setting('sod.restore_list') and status = 'executed' order by created_at desc limit 1;
  if v.id is null then raise exception 'no receipt for this list'; end if;
  update public.research_objects r set privacy_scope = 'private' from jsonb_array_elements_text(v.candidate->'ids') x where r.id = x::uuid and r.privacy_scope = 'public';
  get diagnostics v_n = row_count;
  update public.decision_ledger set status = 'rejected', human_reason = 'rolled back', updated_at = now() where id = v.id;
  raise notice 'closed % findings', v_n;
end $run$;
commit;
