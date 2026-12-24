-- Returns every row named by 02-label.sql to its former word, newest receipt first. A row changed since by a person is left as it is and reported.
begin;
set local lock_timeout = '5s';
do $run$
declare r record; v_n int; v_t int;
begin
  for r in select id, candidate from public.decision_ledger where decision_type = 'material_label' and subject_ref = 'world-classification-337' and status = 'executed' order by created_at desc loop
    update public.research_objects o set private_reason = null from jsonb_array_elements_text(r.candidate->'findings') x where o.id = x::uuid and o.private_reason is not null;
    update public.channel_updates cu set private_reason = null, status = x->>'was' from jsonb_array_elements(r.candidate->'messages') x
     where cu.id = (x->>'id')::uuid and (cu.status in ('intake', 'merged') or cu.status = 'private' and cu.private_reason is not null);
    get diagnostics v_n = row_count;
    -- the guard closes the marker on the way back to 'private'; the receipt holds what it was
    update public.channel_updates cu set group_source_intake_public = (x->>'marker')::boolean from jsonb_array_elements(r.candidate->'messages') x
     where cu.id = (x->>'id')::uuid and cu.status = x->>'was' and cu.group_source_intake_public is distinct from (x->>'marker')::boolean;
    v_t := jsonb_array_length(r.candidate->'messages');
    update public.decision_ledger set status = 'rejected', human_reason = 'rolled back', updated_at = now() where id = r.id;
    raise notice 'messages returned: % of %', v_n, v_t;
  end loop;
end $run$;
commit;
