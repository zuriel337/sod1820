CREATE OR REPLACE FUNCTION public.admin_research_set_publication_v1(p_id uuid, p_publish boolean, p_note text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_before text;
  v_after text;
  v_personal_scope text;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1
    FROM public.users
    WHERE id = auth.uid()
      AND role = 'admin'
  ) THEN
    RAISE EXCEPTION 'not authorized' USING ERRCODE = '42501';
  END IF;

  IF p_publish IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_publication_state');
  END IF;

  SELECT
    privacy_scope,
    meta #>> '{ext,personal_scope,scope}'
  INTO v_before, v_personal_scope
  FROM public.research_objects
  WHERE id = p_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'not_found', 'id', p_id);
  END IF;

  IF p_publish AND coalesce(v_personal_scope, '') = 'person_only' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'person_only', 'id', p_id);
  END IF;

  v_after := CASE WHEN p_publish THEN 'public' ELSE 'private' END;

  UPDATE public.research_objects
  SET privacy_scope = v_after
  WHERE id = p_id;

  RETURN jsonb_build_object(
    'ok', true,
    'id', p_id,
    'published', p_publish,
    'before', v_before,
    'after', v_after,
    'note', p_note
  );
END;
$function$
