-- "בקהילת הרמז תגובות שעוברות דרך האתר, דרך דפים, דרך פוסטים, דרך מספרים, יעבור בלי אישור. בקהילה הקיימת הכל נשאר אותו דבר" (ZURIEL, 26.12.2026, 337).
-- Two existing functions change, nothing else: public.community_trust_gate_v1 (the gate) and public.add_contribution (the one caller that knows the place).
--   1. add_contribution tells the gate, for the length of the call only, that the message is a COMMENT placed inside a site place (target type number, post, topic, book or journey,
--      or a reply under such a comment) in the same origins the place guard covers (community_2029, openweb). It sets a transaction-local setting right before the gate call and clears it right after.
--   2. the gate skips ONE rule for such a comment: new_account_owner_review (every comment of an account created after 7.12.2026 is held). It also reads the place of an edited comment from the stored row.
-- Unchanged: the community room (target home/community and its replies) keeps every rule, including that one. Research kinds (observation, novelty, source, link, gematria) still wait for a decision.
-- A link of an account that is not trusted yet, one text spread over places, a burst, low-diversity text, very long text, a fast start, rate limits, duplicates, suspension and review state are as they were.
-- No table, permission, trigger or data is touched. The guard refuses any other version of either function and checks the result.
DO $patch$
DECLARE
  g text := pg_get_functiondef('public.community_trust_gate_v1(uuid,text,uuid,text,uuid,boolean)'::regprocedure);
  a text := pg_get_functiondef('public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text)'::regprocedure);
  g_old text := $old$
  -- Owner moderation: newly created accounts require manual account verification before automatic publication.
  if not v_ver then
    select created_at into v_created from public.users where id = p_uid;$old$;
  g_new text := $new$
  -- Owner moderation: newly created accounts require manual account verification before automatic publication.
  -- 26.12.2026: not for a comment placed inside a site place (post, number, topic, book, journey); the community room keeps it.
  if not v_ver and not (coalesce(current_setting('community.place_comment', true), '') = '1'
      or (p_action = 'edit' and exists (select 1 from public.research_contributions pc where pc.id = p_contribution and pc.intent = 'תגובה'
            and pc.origin in ('community_2029', 'openweb') and pc.target_type in ('number', 'post', 'topic', 'book', 'journey')))) then
    select created_at into v_created from public.users where id = p_uid;$new$;
  a_old text := $old$
      v_decision := public.community_trust_gate_v1(v_uid, p_body, p_parent_id, 'create', null, v_intent = 'תגובה');$old$;
  a_new text := $new$
      perform set_config('community.place_comment', case when v_intent = 'תגובה' and coalesce(nullif(p_origin, ''), 'beit_midrash') in ('community_2029', 'openweb')
        and (coalesce(p_target_type, '') in ('number', 'post', 'topic', 'book', 'journey')
          or exists (select 1 from public.research_contributions pr where pr.id = p_parent_id and pr.target_type in ('number', 'post', 'topic', 'book', 'journey')))
        then '1' else '' end, true);
      v_decision := public.community_trust_gate_v1(v_uid, p_body, p_parent_id, 'create', null, v_intent = 'תגובה');
      perform set_config('community.place_comment', '', true);$new$;
BEGIN
  IF md5(g) <> 'd6d3edafc1eda5efd0c97e13f46bb1d5' THEN RAISE EXCEPTION 'community trust gate changed'; END IF;
  IF md5(a) <> '8657d4a45fea813be9f993c7b1ce39c4' THEN RAISE EXCEPTION 'add_contribution changed'; END IF;
  IF length(g) - length(replace(g, g_old, '')) <> length(g_old) OR length(a) - length(replace(a, a_old, '')) <> length(a_old) THEN RAISE EXCEPTION 'anchor mismatch'; END IF;
  EXECUTE replace(g, g_old, g_new);
  EXECUTE replace(a, a_old, a_new);
  IF md5(pg_get_functiondef('public.community_trust_gate_v1(uuid,text,uuid,text,uuid,boolean)'::regprocedure)) <> '55dda02f9c9bf9b6747feb23ff0c628f'
     OR md5(pg_get_functiondef('public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text)'::regprocedure)) <> '1d4d38a422d9cae4052ed22993ee5007' THEN RAISE EXCEPTION 'unexpected result'; END IF;
END $patch$;
