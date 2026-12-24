CREATE OR REPLACE FUNCTION public.fn_persist_discovery(p_value integer, p_terms text[], p_statement text, p_confidence integer DEFAULT NULL::integer, p_engine_detail jsonb DEFAULT '{}'::jsonb, p_evidence text DEFAULT NULL::text, p_source text DEFAULT 'discovery-engine'::text, p_source_ref text DEFAULT NULL::text, p_meta jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_key text; v_id uuid; v_ph text; v_m text; v_calc int; v_lock bigint;
  v_methods_used text[] := '{}'::text[];
  v_snapshot jsonb;
  v_engine_detail jsonb;
begin
  if p_value is null
     or coalesce(array_length(p_terms,1),0) < 2
     or btrim(coalesce(p_statement,'')) = ''
     or p_engine_detail is null or p_engine_detail = '{}'::jsonb then
    raise warning 'fn_persist_discovery: insufficient_discovery (value=%, terms=%)', p_value, p_terms;
    return jsonb_build_object('ok', false, 'error', 'insufficient_discovery');
  end if;

  for v_ph, v_m in
    select je.key, jsonb_array_elements_text(je.value) from jsonb_each(p_engine_detail) je
  loop
    v_calc := case v_m
      when 'רגיל'   then fn_ragil(v_ph)
      when 'מילוי'  then fn_miluy(v_ph)
      when 'מסתתר'  then fn_misratar(v_ph)
      when 'קדמי'   then kadmi_calc(v_ph)
      when 'גדול'   then fn_gadol(v_ph)
      when 'סידורי' then fn_siduri(v_ph)
      when 'אתבש'   then atbash_calc(v_ph)
      when 'אלבם'   then fn_albam(v_ph)
      when 'ריבוע'  then fn_ribua(v_ph)
      else null end;
    if v_calc is null or v_calc <> p_value then
      raise warning 'fn_persist_discovery: engine_verification_failed (%/% = % ≠ %)', v_ph, v_m, v_calc, p_value;
      return jsonb_build_object('ok', false, 'error', 'engine_verification_failed',
        'phrase', v_ph, 'method', v_m, 'got', v_calc, 'expected', p_value);
    end if;
    v_methods_used := array_append(v_methods_used, v_m);
  end loop;

  v_snapshot := public.fn_method_version_snapshot(v_methods_used);
  v_engine_detail := case when v_snapshot is not null
    then p_engine_detail || jsonb_build_object('method_version_snapshot', v_snapshot)
    else p_engine_detail end;

  select string_agg(t, '|' order by t) into v_key
    from (select distinct btrim(x) t from unnest(p_terms) x) s;
  v_lock := hashtextextended('rd:' || p_value::text || ':' || v_key, 0);
  perform pg_advisory_xact_lock(v_lock);

  select ro.id into v_id from public.research_objects ro
   where ro.kind = 'relation' and ro.value = p_value and ro.status <> 'rejected'
     and (select string_agg(t, '|' order by t)
            from (select distinct btrim(x) t from unnest(ro.terms) x) z) = v_key
   limit 1;
  if v_id is not null then
    return jsonb_build_object('ok', true, 'dedup', true, 'id', v_id, 'status', 'existing');
  end if;

  insert into public.research_objects
    (kind, status, value, terms, relates, statement, engine_verified, engine_detail,
     evidence, confidence, source, source_ref, contributor, meta, parent_id, promoted_node_id)
  values
    ('relation', 'candidate', p_value, p_terms, p_terms, p_statement, true, v_engine_detail,
     p_evidence, p_confidence,
     coalesce(nullif(btrim(p_source), ''), 'discovery-engine'), p_source_ref,
     'מערכת כי לה׳ המלוכה', coalesce(p_meta, '{}'::jsonb), null, null)
  on conflict (public.fn_research_source_uid(source_ref), public.fn_research_claim_uid(statement))
    where created_at >= timestamptz '2026-08-29 21:00:00+00'
    do nothing
  returning id into v_id;

  if v_id is null then
    select ro.id into v_id from public.research_objects ro
     where public.fn_research_source_uid(ro.source_ref) = public.fn_research_source_uid(p_source_ref)
       and public.fn_research_claim_uid(ro.statement)   = public.fn_research_claim_uid(p_statement)
     order by ro.created_at
     limit 1;
    return jsonb_build_object('ok', true, 'dedup', true, 'id', v_id, 'status', 'existing',
      'absorbed_by', 'research_objects_identity_uidx');
  end if;

  return jsonb_build_object('ok', true, 'dedup', false, 'id', v_id, 'status', 'candidate');
end; $function$
