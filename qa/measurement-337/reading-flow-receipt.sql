-- QA only. Open the SQL editor for project znxijmnxtwsiqojperhj.
-- Extend the existing receipt endpoint with a separately named argument.
begin;
set local lock_timeout = '5s';
do $guard$
begin
  if to_regprocedure('public.qa_337_page_view_receipt(uuid,uuid)') is null
    or not exists (
      select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = 'events' and c.relkind = 'r' and c.relrowsecurity
    ) then raise exception 'expected the isolated hosted QA measurement fixture';
  end if;
end;
$guard$;
create function public.qa_337_page_view_receipt(p_session uuid, p_visitor uuid, p_suite text)
returns jsonb
language sql stable security definer
set search_path = ''
as $receipt$
  select jsonb_build_object(
    'page', count(*) filter (where surface = 'page' and event_type = 'view' and props->'page_views_version' = '6'::jsonb),
    'content', count(*) filter (where surface = 'content' and event_type = 'view' and props->>'kind' = 'post'),
    'intent', count(*) filter (where surface = 'nav_2029' and event_type = 'post_link_intent'
      and (props->>'from_surface' = 'post_latest' and props->'target_post_id' = '337002'::jsonb
        or props->>'from_surface' = 'post_body' and props->>'target_post_token' = left(encode(sha256(convert_to('/post/qa-337-target','UTF8')), 'hex'), 40))),
    'strip', count(*) filter (where surface = 'entry_2029' and event_type in ('post_latest_impression','post_latest_next_post')
      and props->>'action_id' = 'latest_updates'),
    'playback', count(*) filter (where surface = 'video_2029' and event_type = 'playback_summary'
      and props->>'entry_surface' = 'footer' and props->'played_ms' = '1250'::jsonb),
    'story', count(*) filter (where surface = 'story_2029' and event_type in ('impression','viewer_open','close')
      and props->>'entry_surface' = 'now' and (event_type <> 'close' or props->'dwell_ms' = '1500'::jsonb)),
    'arrival', count(*) filter (where surface = 'arrival' and event_type = 'source' and props->>'source' = 'direct'),
    'engagement', count(*) filter (where surface = 'page' and event_type = 'engagement'
      and props->'engagement_version' = '2'::jsonb and props->'visible_ms' = '4000'::jsonb),
    'unique', count(distinct (surface, event_type, props)),
    'total', count(*)
  )
  from public.events
  where p_suite = 'reading_flow' and session_id = p_session::text and person_id is null and not is_bot
    and ts >= now() - interval '15 minutes' and props->'_measurement_verified' = '2'::jsonb
    and props->'measurement'->>'page_path' in ('/post/qa-337-source', '/post/qa-337-target')
    and props->'measurement'->>'visitor_id' = p_visitor::text
$receipt$;
revoke all on function public.qa_337_page_view_receipt(uuid,uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.qa_337_page_view_receipt(uuid,uuid,text) to anon;
notify pgrst, 'reload schema';
commit;
