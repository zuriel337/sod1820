-- Exact reversal of 01-apply.sql: both functions return to the live text they had before (md5 checked before and after). Refuses to run unless 01-apply.sql is what is currently live.
DO $rb$
DECLARE
  g text := pg_get_functiondef('public.community_trust_gate_v1(uuid,text,uuid,text,uuid,boolean)'::regprocedure);
  a text := pg_get_functiondef('public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text)'::regprocedure);
  g_new text := $new$
  -- Owner moderation: newly created accounts require manual account verification before automatic publication.
  -- 26.12.2026: not for a comment placed inside a site place (post, number, topic, book, journey); the community room keeps it.
  if not v_ver and not (coalesce(current_setting('community.place_comment', true), '') = '1'
      or (p_action = 'edit' and exists (select 1 from public.research_contributions pc where pc.id = p_contribution and pc.intent = 'תגובה'
            and pc.origin in ('community_2029', 'openweb') and pc.target_type in ('number', 'post', 'topic', 'book', 'journey')))) then
    select created_at into v_created from public.users where id = p_uid;$new$;
  g_old text := $old$
  -- Owner moderation: newly created accounts require manual account verification before automatic publication.
  if not v_ver then
    select created_at into v_created from public.users where id = p_uid;$old$;
  a_new text := $new$
      perform set_config('community.place_comment', case when v_intent = 'תגובה' and coalesce(nullif(p_origin, ''), 'beit_midrash') in ('community_2029', 'openweb')
        and (coalesce(p_target_type, '') in ('number', 'post', 'topic', 'book', 'journey')
          or exists (select 1 from public.research_contributions pr where pr.id = p_parent_id and pr.target_type in ('number', 'post', 'topic', 'book', 'journey')))
        then '1' else '' end, true);
      v_decision := public.community_trust_gate_v1(v_uid, p_body, p_parent_id, 'create', null, v_intent = 'תגובה');
      perform set_config('community.place_comment', '', true);$new$;
  a_old text := $old$
      v_decision := public.community_trust_gate_v1(v_uid, p_body, p_parent_id, 'create', null, v_intent = 'תגובה');$old$;
BEGIN
  IF md5(g) <> '55dda02f9c9bf9b6747feb23ff0c628f' OR md5(a) <> '1d4d38a422d9cae4052ed22993ee5007' THEN RAISE EXCEPTION 'the functions are not the version 01-apply.sql produced'; END IF;
  IF length(g) - length(replace(g, g_new, '')) <> length(g_new) OR length(a) - length(replace(a, a_new, '')) <> length(a_new) THEN RAISE EXCEPTION 'anchor mismatch'; END IF;
  EXECUTE replace(g, g_new, g_old);
  EXECUTE replace(a, a_new, a_old);
  IF md5(pg_get_functiondef('public.community_trust_gate_v1(uuid,text,uuid,text,uuid,boolean)'::regprocedure)) <> 'd6d3edafc1eda5efd0c97e13f46bb1d5'
     OR md5(pg_get_functiondef('public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text)'::regprocedure)) <> '8657d4a45fea813be9f993c7b1ce39c4' THEN RAISE EXCEPTION 'unexpected result'; END IF;
END $rb$;
