-- REVIEW ONLY, NOT APPLIED. Rollback of 01-approve-once.sql: the three functions return to their exact earlier texts and the helper is removed. No row is touched.
BEGIN;
CREATE OR REPLACE FUNCTION public.approve_contribution(p_id uuid, p_canonical boolean DEFAULT false, p_project boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  c public.research_contributions;
  v_author text; v_verified boolean; v_insight uuid; v_weight int; v_link text; v_state text; v_gnode uuid; v_onsite boolean;
begin
  if not exists (select 1 from public.users u where u.id = auth.uid() and u.role='admin') then
    raise exception 'not authorized'; end if;
  select * into c from public.research_contributions where id=p_id;
  if not found then raise exception 'not found'; end if;

  v_author   := coalesce(nullif(c.author_name,''),'חבר הקהילה');
  v_verified := coalesce((c.gematria_claim->>'verified')::boolean, false);
  v_state    := case when p_canonical then 'canonical' else 'validated' end;
  v_onsite   := c.author_user_id is not null and coalesce(c.origin,'') <> 'broadcast';  -- 🖥️ כותב-אתר

  if p_project then
    insert into public.insights
      (title, body, category, origin, is_active, method_tags, convergence_score, verified, panel_data, tags,
       related_numbers, related_phrases)
    values
      (coalesce(nullif(c.title,''), left(c.body,80)), c.body, 'חידושי הקהילה', 'צוריאל', true,
       array[coalesce(c.gematria_claim->>'method','')]::text[], 0, v_verified,
       jsonb_build_object('author', v_author, 'community', true, 'star','small', 'intent', c.intent),
       array['חידושי גולשים', v_author, c.intent],
       case when c.target_type='number' then array[c.target_id::int] else null end,
       case when c.gematria_claim ? 'phrase' then array[c.gematria_claim->>'phrase'] else null end)
    returning id into v_insight;
  end if;

  update public.research_contributions
    set status='approved', research_state=v_state, projected_insight_id=v_insight, updated_at=now()
    where id=p_id;

  v_weight := public.contribution_weight(c.intent, v_verified, p_project, v_onsite);
  insert into public.contribution_events (user_id, kind, ref, value, source, metadata)
  values (c.author_user_id, 'contribution_approved', p_id::text, v_weight, c.origin,
          jsonb_build_object('intent', c.intent, 'insight_id', v_insight, 'state', v_state, 'verified', v_verified, 'onsite', v_onsite));

  if c.author_user_id is not null then
    v_link := case when c.target_type='number' then '/number/'||c.target_id
                   when v_insight is not null then '/research?tool=midrash&tab=community&insight='||v_insight::text
                   else '/research?tool=midrash&tab=community' end;
    insert into public.user_notifications (user_id, email, kind, title, body, link)
    select c.author_user_id, lower(u.email), 'contribution_approved', 'התרומה שלך אושרה! ✨',
           format('התרומה «%s» עברה בדיקה ונכנסה למחקר הקהילתי. לחצו לצפייה.', coalesce(nullif(c.title,''), left(c.body,40))), v_link
    from public.users u where u.id=c.author_user_id;
  end if;

  v_gnode := public.project_contribution_to_graph(p_id);
  return jsonb_build_object('insight_id', v_insight, 'weight', v_weight, 'state', v_state,
                            'graph_node_id', v_gnode, 'onsite', v_onsite, 'author_user_id', c.author_user_id);
end; $function$;

CREATE OR REPLACE FUNCTION public.project_contribution_to_graph(p_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  c public.research_contributions;
  v_node uuid;
  v_target uuid;
  v_lt uuid;
  l record;
  v_rel text;
  v_source_space text;
  v_edge_space text;
BEGIN
  IF NOT public.rd_is_admin() THEN
    RAISE EXCEPTION 'admin only';
  END IF;

  SELECT * INTO c FROM public.research_contributions WHERE id=p_id;
  IF NOT FOUND THEN RETURN NULL; END IF;

  v_source_space := CASE WHEN c.status='approved' THEN 'core' ELSE 'private' END;
  v_node := c.graph_node_id;

  IF v_node IS NULL THEN
    INSERT INTO public.nodes(type,label,is_active,metadata)
    VALUES(
      'contribution',
      coalesce(nullif(c.title,''),left(c.body,60),'תרומה'),
      true,
      jsonb_build_object(
        'intent',c.intent,'origin',c.origin,'state',c.research_state,'author',c.author_name,
        'contribution_id',c.id,'space',v_source_space
      )
    ) RETURNING id INTO v_node;
    UPDATE public.research_contributions SET graph_node_id=v_node WHERE id=p_id;
  ELSE
    UPDATE public.nodes
       SET metadata=jsonb_set(coalesce(metadata,'{}'::jsonb),'{space}',to_jsonb(v_source_space),true)
     WHERE id=v_node;
  END IF;

  IF c.target_id IS NOT NULL THEN
    IF c.target_type='number' AND c.target_id ~ '^[0-9]+$' THEN
      v_target := public.get_or_create_entity_node('number',c.target_id,jsonb_build_object('value',c.target_id::bigint));
    ELSE
      v_target := public.get_or_create_entity_node(coalesce(c.target_type,'entity'),c.target_id,'{}'::jsonb);
    END IF;
    v_rel := CASE WHEN c.intent='תגובה' THEN 'related' ELSE 'contributes_to' END;
    v_edge_space := CASE
      WHEN v_source_space='core' AND coalesce((SELECT metadata->>'space' FROM public.nodes WHERE id=v_target),'core')='core' THEN 'core'
      ELSE 'private'
    END;
    PERFORM public.upsert_edge(v_node,v_target,v_rel,jsonb_build_object('via','contribution','space',v_edge_space));
    UPDATE public.edges
       SET metadata=jsonb_set(coalesce(metadata,'{}'::jsonb),'{space}',to_jsonb(v_edge_space),true)
     WHERE from_node=v_node AND to_node=v_target AND relation_type=v_rel;
  END IF;

  FOR l IN SELECT * FROM public.contribution_links WHERE from_contribution_id=p_id LOOP
    v_lt := NULL;
    IF l.target_type='number' AND l.target_id ~ '^[0-9]+$' THEN
      v_lt := public.get_or_create_entity_node('number',l.target_id,jsonb_build_object('value',l.target_id::bigint));
    ELSIF l.target_type='contribution' THEN
      IF l.target_id ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
         AND l.target_id::uuid <> p_id THEN
        SELECT graph_node_id INTO v_lt FROM public.research_contributions WHERE id=l.target_id::uuid;
        IF NOT FOUND THEN
          v_lt := NULL;
        ELSIF v_lt IS NULL THEN
          v_lt := public.project_contribution_to_graph(l.target_id::uuid);
        END IF;
      END IF;
    ELSE
      v_lt := public.get_or_create_entity_node(coalesce(l.target_type,'entity'),l.target_id,'{}'::jsonb);
    END IF;

    IF v_lt IS NOT NULL THEN
      v_rel := coalesce(nullif(l.relation_type,''),'related');
      v_edge_space := CASE
        WHEN v_source_space='core' AND coalesce((SELECT metadata->>'space' FROM public.nodes WHERE id=v_lt),'core')='core' THEN 'core'
        ELSE 'private'
      END;
      PERFORM public.upsert_edge(v_node,v_lt,v_rel,jsonb_build_object('via','found_connection','space',v_edge_space));
      UPDATE public.edges
         SET metadata=jsonb_set(coalesce(metadata,'{}'::jsonb),'{space}',to_jsonb(v_edge_space),true)
       WHERE from_node=v_node AND to_node=v_lt AND relation_type=v_rel;
    END IF;
  END LOOP;

  RETURN v_node;
END
$function$;

CREATE OR REPLACE FUNCTION public.moderate_contribution(p_id uuid, p_status text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not exists (select 1 from public.users u where u.id=auth.uid() and u.role='admin') then
    raise exception 'not authorized'; end if;
  if p_status not in ('hidden','rejected','pending','approved') then raise exception 'bad status'; end if;
  update public.research_contributions set status=p_status, updated_at=now() where id=p_id;
end; $function$;
DROP FUNCTION IF EXISTS public.contribution_place_node_v1(text, text);
do $gate$
begin
  if md5(pg_get_functiondef('public.approve_contribution(uuid,boolean,boolean)'::regprocedure)) <> '6e64c5efd6f4f822eb9e81d224867b0e' then raise exception 'APPROVE_ONCE rollback: public.approve_contribution(uuid,boolean,boolean) is not the reviewed text; nothing changed'; end if;
  if md5(pg_get_functiondef('public.project_contribution_to_graph(uuid)'::regprocedure)) <> '0519fa689cf6360f565f8b4b5d3c50e7' then raise exception 'APPROVE_ONCE rollback: public.project_contribution_to_graph(uuid) is not the reviewed text; nothing changed'; end if;
  if md5(pg_get_functiondef('public.moderate_contribution(uuid,text)'::regprocedure)) <> 'caf33145559f7bfcfb5f82bf6ca394a9' then raise exception 'APPROVE_ONCE rollback: public.moderate_contribution(uuid,text) is not the reviewed text; nothing changed'; end if;
end $gate$;
COMMIT;
