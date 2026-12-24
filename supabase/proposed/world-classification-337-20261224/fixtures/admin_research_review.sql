CREATE OR REPLACE FUNCTION public.admin_research_review(p_id uuid, p_decision text, p_verification_state text DEFAULT NULL::text, p_ack_extraction_incomplete boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_admin   boolean;
  r         public.research_objects;
  v_actor   text;
  v_detail  jsonb;
  v_vstate  text;
  v_prev    text;
  v_fid     text;
begin
  select (role='admin') into v_admin from public.users where id = auth.uid();
  if not coalesce(v_admin,false) then raise exception 'admin only'; end if;
  v_actor := auth.uid()::text;

  if p_decision not in ('approve','reject','canonicalize') then
    return jsonb_build_object('ok',false,'error','invalid_decision',
      'allowed', jsonb_build_array('approve','reject','canonicalize'));
  end if;

  if p_verification_state is not null
     and p_verification_state not in ('match','mismatch','method_unknown','not_tested') then
    return jsonb_build_object('ok',false,'error','invalid_verification_state',
      'allowed', jsonb_build_array('match','mismatch','method_unknown','not_tested'));
  end if;

  select * into r from public.research_objects where id = p_id for update;
  if not found then return jsonb_build_object('ok',false,'error','not found'); end if;

  if p_decision = 'reject' then
    if r.status not in ('candidate','approved') then
      return jsonb_build_object('ok',false,'error','invalid_transition',
        'from', r.status, 'to', 'rejected', 'allowed_from', jsonb_build_array('candidate','approved'));
    end if;
    update public.research_objects
       set status = 'rejected',
           meta = coalesce(meta,'{}'::jsonb) || jsonb_build_object(
                    'governance',
                    coalesce(meta->'governance','{}'::jsonb) || jsonb_build_object(
                      'rejected_by', v_actor, 'rejected_at', now(), 'rejected_from', r.status))
     where id = p_id;
    return jsonb_build_object('ok',true,'status','rejected','from',r.status);
  end if;

  if p_decision = 'approve' then
    if r.status <> 'candidate' then
      return jsonb_build_object('ok',false,'error','already_reviewed',
        'status', r.status, 'promoted_node_id', r.promoted_node_id);
    end if;
    update public.research_objects
       set status = 'approved',
           meta = coalesce(meta,'{}'::jsonb) || jsonb_build_object(
                    'governance',
                    coalesce(meta->'governance','{}'::jsonb) || jsonb_build_object(
                      'approved_by', v_actor, 'approved_at', now()))
     where id = p_id;
    return jsonb_build_object(
      'ok', true, 'status', 'approved', 'kind', r.kind,
      'graph_promoted', false, 'promoted_node_id', r.promoted_node_id,
      'note', 'approved != canonical (HG-2) — canonical promotion is a separate explicit Human-Gate act: p_decision=canonicalize'
    );
  end if;

  if r.status <> 'approved' then
    return jsonb_build_object('ok',false,'error','invalid_transition',
      'from', r.status, 'to', 'canonical', 'required_prior_state','approved');
  end if;

  v_fid := r.meta -> 'ext' -> 'extraction_integrity' ->> 'fidelity_status';
  if v_fid = 'partial' and coalesce(p_ack_extraction_incomplete, false) is not true then
    return jsonb_build_object(
      'ok', false, 'error', 'extraction_incomplete',
      'fidelity_status', v_fid,
      'extraction_integrity', r.meta -> 'ext' -> 'extraction_integrity',
      'status', r.status,
      'note', 'research_intake_foundation_contract §7.3 — ENGINE_VERIFIED arithmetic is not sufficient evidence that extraction succeeded. A materially claim-bearing element (semantic operand origin and/or source media reference) is missing or unresolved. Resolve it, or pass p_ack_extraction_incomplete=true to canonicalize deliberately; the acknowledgement is recorded as provenance. Nothing was changed by this call.'
    );
  end if;

  v_detail := coalesce(r.engine_detail, '{}'::jsonb);
  v_prev   := v_detail->>'verification_state';
  v_vstate := coalesce(p_verification_state, v_prev);

  if v_vstate is null then
    v_vstate := 'not_tested';
    v_detail := v_detail || jsonb_build_object(
      'verification_state', v_vstate,
      'verification_declared', jsonb_build_object(
        'declared_at', now(), 'declared_by', v_actor, 'at_transition', 'canonicalize',
        'reason', 'no_claim_vs_engine_test_on_record',
        'engine_verified_snapshot', r.engine_verified));
  elsif p_verification_state is not null and p_verification_state is distinct from v_prev then
    v_detail := v_detail || jsonb_build_object(
      'verification_state', v_vstate,
      'verification_declared', jsonb_build_object(
        'declared_at', now(), 'declared_by', v_actor, 'at_transition', 'canonicalize',
        'reason', 'human_gate_declared',
        'previous_verification_state', v_prev,
        'engine_verified_snapshot', r.engine_verified));
  end if;

  update public.research_objects
     set status = 'canonical',
         engine_detail = v_detail,
         meta = coalesce(meta,'{}'::jsonb) || jsonb_build_object(
                  'governance',
                  coalesce(meta->'governance','{}'::jsonb) || jsonb_build_object(
                    'canonicalized_by', v_actor, 'canonicalized_at', now(),
                    'canonicalized_from', 'approved',
                    'verification_state_at_canonicalization', v_vstate,
                    'extraction_fidelity_at_canonicalization', v_fid)
                  || case when v_fid = 'partial' and coalesce(p_ack_extraction_incomplete,false)
                       then jsonb_build_object('extraction_incomplete_ack',
                              jsonb_build_object('acknowledged_by', v_actor, 'acknowledged_at', now(),
                                                 'contract', 'research_intake_foundation_contract §7.3'))
                       else '{}'::jsonb end)
   where id = p_id;

  return jsonb_build_object(
    'ok', true, 'status', 'canonical', 'kind', r.kind,
    'privacy_scope', r.privacy_scope,
    'verification_state', v_vstate,
    'extraction_fidelity', v_fid,
    'extraction_incomplete_acknowledged', (v_fid = 'partial' and coalesce(p_ack_extraction_incomplete,false)),
    'graph_promoted', false,
    'graph_note', 'graph materialization is a separate, not-yet-built, explicit Human-Gate action (decision_ledger 40cb64c7) — canonicalize no longer creates nodes/edges',
    'insight_node', null, 'number_node', null,
    'promoted_node_id', r.promoted_node_id,
    'edge_id', null, 'decision_ledger_id', null,
    'published', false,
    'note', 'canonical != published (INVARIANT P1) — privacy_scope was not changed by this call'
  );
end;
$function$
