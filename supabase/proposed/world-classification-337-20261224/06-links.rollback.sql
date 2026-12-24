-- Removes exactly the links 06-links.sql added, by its receipt.
begin;
do $run$
declare v record; v_n int;
begin
  select id, candidate into v from public.decision_ledger where decision_type = 'material_restore' and subject_ref = 'links' and status = 'executed' order by created_at desc limit 1;
  if v.id is null then raise exception 'no receipt'; end if;
  delete from public.edges e using jsonb_array_elements_text(v.candidate->'ids') x where e.id = x::uuid and e.metadata->>'task' = 'world-classification-337';
  get diagnostics v_n = row_count;
  update public.decision_ledger set status = 'rejected', human_reason = 'rolled back', updated_at = now() where id = v.id;
  raise notice 'removed % links', v_n;
end $run$;
commit;
