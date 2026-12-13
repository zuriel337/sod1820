-- REVIEW ONLY. No migration. Save pg_get_functiondef for each signature.
-- The three hashes pin the rollback point.
DO $d14$
declare
  i text := pg_get_functiondef('public.ingest_event(text,text,text,text,text,text,text,text,text,text,smallint,jsonb,jsonb,boolean)'::regprocedure);
  h text := pg_get_functiondef('public.admin_2029_analytics(integer,text)'::regprocedure);
  r text := pg_get_functiondef('public.admin_realtime_now(integer)'::regprocedure);
  -- Set the verified UTC cutover once at release and rehash before approval.
  coverage_start constant timestamptz := NULL;
  counts text := $counts$jsonb_build_object(
          'open', count(*) filter (where step='open'),
          'root_change', count(*) filter (where step='root_change'),
          'full_page_intent', count(*) filter (where step='full_page_intent'),
          'return_focus', count(*) filter (where step='return_focus'),
          'close', count(*) filter (where step='close'),
          'sessions', count(distinct session_id),
          'root_change_sessions', count(distinct session_id) filter (where step='root_change')
        )$counts$;
begin
  if encode(sha256(convert_to(i,'UTF8')),'hex') is distinct from 'a37c4cb1e3c5a0ea59bf771be7f645173ee8bfb403a3ecd5478fe9f0ef46f96f'
    or encode(sha256(convert_to(h,'UTF8')),'hex') is distinct from '2c13f619ac3940cb28af7cacb28d8d68bd3b1fe6458fe69eda1ab4c2af6b7e43'
    or encode(sha256(convert_to(r,'UTF8')),'hex') is distinct from '1dd5f0d1652886b4a5b5c8665d7689d9b3d619d03fede91ce3984d39976c4ba1'
    then raise exception 'D14 baseline changed'; end if;

  -- Check the event before the legacy fallback, including reserved keys.
  i := replace(i, $old${"events":["post_link_intent","number_link_open","panel_open","panel_close","search_submit","share_bar_open","media_play","gallery_open","study_action"],"fields":{"target_post_id":"int","target_post_token":"token","from_surface":"token","target_surface":"token","panel":"token","section":"token","outcome":"token","provider":"token","count":"int"}}$old$,
    $new${"events":["post_link_intent","number_link_open","panel_open","panel_close","search_submit","share_bar_open","media_play","gallery_open","study_action","number_research_step"],"fields":{"target_post_id":"int","target_post_token":"token","from_surface":"token","target_surface":"token","panel":"token","section":"token","outcome":"token","provider":"token","count":"int"},"steps":{"event":"number_research_step","path":"/number/:value","values":["open","root_change","full_page_intent","return_focus","close"]}}$new$);
  i := replace(i, $old$  if m is not null then$old$,
    $new$  if p_surface='nav_2029' and p_event_type='number_research_step' then
    if m is null or m->>'page_path' is distinct from '/number/:value'
      or p_path is distinct from '/number/:value'
      or p_props - 'measurement' is distinct from jsonb_build_object('action_version',1,'step',p_props->'step')
      or jsonb_typeof(p_props->'step') is distinct from 'string'
      or not ((v_spec->'nav_2029'->'steps'->'values') ? (p_props->>'step'))
    then raise exception 'invalid number research step'; end if;
  end if;
  if m is not null then$new$);
  -- Only this already checked event skips the broader family field loop.
  i := replace(i, $old$jsonb_each(v_props - 'action_version')$old$,
    $new$jsonb_each(case when p_surface='nav_2029' and p_event_type='number_research_step'
        then '{}'::jsonb else v_props - 'action_version' end)$new$);

  -- Reuse the two existing windows. No new event scan or classifier.
  h := replace(h, $old$'top_numbers',coalesce$old$,
    $new$'number_research', jsonb_build_object(
      'measured_from', @start@,
      'counts', case when v_from >= @start@ then
        (select @counts@ from (
          select session_id, props->>'step' as step from classified
          where surface='nav_2029' and event_type='number_research_step'
            and not is_bot and traffic_class <> 'bot'
        ) d14) else null end),
    'top_numbers',coalesce$new$);
  r := replace(r, $old$admin_realtime_now_v4:$old$, $new$admin_realtime_now_v5:$new$);
  r := replace(r, $old$e.path, c.clean_classification$old$,
    $new$e.path, c.clean_classification, e.session_id,
        case when e.surface='nav_2029' and e.event_type='number_research_step'
          then e.props->>'step' end as step$new$);
  r := replace(r, $old$'top_paths', coalesce$old$,
    $new$'number_research', jsonb_build_object(
      'measured_from', @start@,
      'counts', case when now() - (p_minutes || ' minutes')::interval >= @start@ then
        (select @counts@ from w where surface='nav_2029' and event_type='number_research_step')
        else null end),
    'top_paths', coalesce$new$);

  if strpos(i,'invalid number research step')=0 or strpos(i,'jsonb_each(case when')=0
    or strpos(i,'"steps":')=0 or strpos(h,'@counts@')=0 or strpos(r,'@counts@')=0
    or strpos(r,'end as step')=0 or strpos(r,'admin_realtime_now_v5:')=0
    then raise exception 'D14 patch incomplete'; end if;
  execute i;
  execute replace(replace(h,'@counts@',counts),'@start@',quote_nullable(coverage_start)||'::timestamptz');
  execute replace(replace(r,'@counts@',counts),'@start@',quote_nullable(coverage_start)||'::timestamptz');
end;
$d14$;
