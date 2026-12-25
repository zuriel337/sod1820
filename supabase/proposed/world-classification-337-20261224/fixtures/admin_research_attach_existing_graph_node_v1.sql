CREATE OR REPLACE FUNCTION public.admin_research_attach_existing_graph_node_v1(p_id uuid, p_target_node_id uuid, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_admin boolean;
  v_actor text;
  v_row public.research_objects;
  v_target public.nodes;
  v_verification text;
  v_ledger_id uuid;
BEGIN
  SELECT (role = 'admin')
  INTO v_admin
  FROM public.users
  WHERE id = auth.uid();

  IF NOT coalesce(v_admin, false) THEN
    RAISE EXCEPTION 'admin only' USING ERRCODE = '42501';
  END IF;

  IF p_id IS NULL OR p_target_node_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'missing_identity');
  END IF;

  v_actor := auth.uid()::text;

  SELECT *
  INTO v_row
  FROM public.research_objects
  WHERE id = p_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'research_object_not_found');
  END IF;

  IF v_row.status <> 'canonical' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'canonical_required', 'status', v_row.status);
  END IF;

  IF v_row.privacy_scope <> 'public' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'public_source_required', 'privacy_scope', v_row.privacy_scope);
  END IF;

  IF v_row.meta #>> '{ext,extraction_integrity,fidelity_status}' = 'partial' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'partial_extraction_blocked');
  END IF;

  v_verification := v_row.engine_detail ->> 'verification_state';
  IF coalesce(v_verification, '') NOT IN ('match', 'match_numeric_only') THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'verified_connection_required',
      'verification_state', v_verification
    );
  END IF;

  SELECT *
  INTO v_target
  FROM public.nodes
  WHERE id = p_target_node_id
    AND is_active = true
    AND type IN ('number', 'book')
    AND public.fn_graph_space_is_public(metadata)
  FOR SHARE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'active_public_target_required');
  END IF;

  IF v_row.promoted_node_id IS NOT NULL
     AND v_row.promoted_node_id <> p_target_node_id THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'existing_tree_target_conflict',
      'existing_target_node_id', v_row.promoted_node_id,
      'requested_target_node_id', p_target_node_id
    );
  END IF;

  UPDATE public.research_objects
  SET
    promoted_node_id = p_target_node_id,
    meta = coalesce(meta, '{}'::jsonb) || jsonb_build_object(
      'governance',
      coalesce(meta -> 'governance', '{}'::jsonb) || jsonb_build_object(
        'tree_attachment',
        jsonb_build_object(
          'attached_by', v_actor,
          'attached_at', now(),
          'target_node_id', p_target_node_id,
          'target_node_type', v_target.type,
          'mode', 'existing_graph_identity_pointer',
          'contract', 'UNIVERSAL_RESEARCH_GRAPH_PROMOTION_CONTRACT_20260906',
          'human_gate_note', p_note
        )
      )
    )
  WHERE id = p_id;

  SELECT id
  INTO v_ledger_id
  FROM public.decision_ledger
  WHERE decision_type = 'research_graph_attach'
    AND subject_type = 'research_object'
    AND subject_ref = p_id::text
    AND human_decision = 'approve'
    AND status IN ('confirmed', 'applied', 'executed')
    AND candidate ->> 'target_node_id' = p_target_node_id::text
  ORDER BY created_at
  LIMIT 1;

  IF v_ledger_id IS NULL THEN
    INSERT INTO public.decision_ledger (
      decision_type, subject_type, subject_ref, candidate, domain,
      created_by_agent, agents_involved, human_decision, human_reason,
      decided_by, result_ref, provenance, status
    )
    VALUES (
      'research_graph_attach',
      'research_object',
      p_id::text,
      jsonb_build_object(
        'research_object_id', p_id,
        'target_node_id', p_target_node_id,
        'target_node_type', v_target.type,
        'verification_state', v_verification,
        'creates_node', false,
        'creates_edge', false
      ),
      'reality_graph',
      'GPT',
      ARRAY['GPT']::text[],
      'approve',
      p_note,
      v_actor,
      jsonb_build_object('research_object_id', p_id, 'promoted_node_id', p_target_node_id),
      jsonb_build_object(
        'triage_snapshot_date', '2026-10-22',
        'triage_base_commit', '640a385340733d84d4853e04e96cd38b3466e6ba',
        'selection', 'strength=חזק; recommendation=מתאים לעץ; contributor=צבי',
        'truth_score_created', false
      ),
      'executed'
    )
    RETURNING id INTO v_ledger_id;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'research_object_id', p_id,
    'status', v_row.status,
    'privacy_scope', v_row.privacy_scope,
    'verification_state', v_verification,
    'tree_attached', true,
    'target_node_id', p_target_node_id,
    'target_node_type', v_target.type,
    'decision_ledger_id', v_ledger_id,
    'created_node', false,
    'created_edge', false
  );
END;
$function$
