CREATE OR REPLACE FUNCTION public.channel_update_save_to_research(p_channel_update_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_is_admin boolean;
  v_row record;
  v_existing_id uuid;
  v_source_ref text;
  v_statement text;
  v_new_id uuid;
BEGIN
  SELECT EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'admin')
    INTO v_is_admin;
  IF NOT v_is_admin THEN
    RETURN jsonb_build_object('ok', false, 'error', 'admin_only');
  END IF;

  SELECT text, channel, credit, link_url, image_url
  INTO v_row
  FROM public.channel_updates
  WHERE id = p_channel_update_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found');
  END IF;

  IF coalesce(trim(v_row.text), '') = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'no_text',
      'reason', 'אין טקסט לשמור (רשומה ריקה/תמונה-בלבד ללא כיתוב) — שמור ידנית אחרי חילוץ/OCR אם רלוונטי');
  END IF;

  v_source_ref := 'channel_updates:' || p_channel_update_id::text;
  v_statement  := left(v_row.text, 2000);

  SELECT id INTO v_existing_id
  FROM public.research_objects
  WHERE source_ref = v_source_ref
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    RETURN jsonb_build_object('ok', true, 'routed', true, 'already_existed', true,
      'research_object_id', v_existing_id);
  END IF;

  INSERT INTO public.research_objects
    (kind, statement, source, source_ref, contributor, engine_verified, engine_detail, status, privacy_scope)
  VALUES (
    'observation',
    v_statement,
    'channel_updates',
    v_source_ref,
    v_row.credit,
    false,
    jsonb_build_object('channel', v_row.channel, 'link_url', v_row.link_url, 'image_url', v_row.image_url,
                        'saved_from', 'pipeline_a_channel_updates'),
    'candidate',
    'private'
  )
  ON CONFLICT (public.fn_research_source_uid(source_ref), public.fn_research_claim_uid(statement))
    WHERE created_at >= timestamptz '2026-08-29 21:00:00+00'
    DO NOTHING
  RETURNING id INTO v_new_id;

  -- MF-1: absorbed by the identity invariant -> hand back the pre-existing row.
  IF v_new_id IS NULL THEN
    SELECT id INTO v_existing_id
    FROM public.research_objects
    WHERE public.fn_research_source_uid(source_ref) = public.fn_research_source_uid(v_source_ref)
      AND public.fn_research_claim_uid(statement)   = public.fn_research_claim_uid(v_statement)
    ORDER BY created_at
    LIMIT 1;
    RETURN jsonb_build_object('ok', true, 'routed', true, 'already_existed', true,
      'research_object_id', v_existing_id, 'absorbed_by', 'research_objects_identity_uidx');
  END IF;

  RETURN jsonb_build_object('ok', true, 'routed', true, 'already_existed', false,
    'research_object_id', v_new_id);
END;
$function$
