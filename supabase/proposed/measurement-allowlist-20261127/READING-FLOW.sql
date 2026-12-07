-- Proposed only. Requires separate approval and exact reviewed hash.
-- Apply after the existing engagement-v2 and S4/S5 allowlist steps.
\set ON_ERROR_STOP on
begin;
set local lock_timeout = '5s';
do $patch$
declare
  definition text := pg_get_functiondef('public.ingest_event(text,text,text,text,text,text,text,text,text,text,smallint,jsonb,jsonb,boolean)'::regprocedure);
  old_nav text := $q$"nav_2029":{"events":["number_link_open","panel_open","panel_close","search_submit","share_bar_open","media_play","gallery_open","study_action"],"fields":{"from_surface":"token","target_surface":"token","panel":"token","section":"token","outcome":"token","provider":"token","count":"int"}}$q$;
  new_nav text := $q$"nav_2029":{"events":["post_link_intent","number_link_open","panel_open","panel_close","search_submit","share_bar_open","media_play","gallery_open","study_action"],"fields":{"target_post_id":"int","target_post_token":"token","from_surface":"token","target_surface":"token","panel":"token","section":"token","outcome":"token","provider":"token","count":"int"}}$q$;
  old_video text := $q$"video_2029":{"events":["play_requested","player_ready","embed_refused","watch_opened"],"fields":{"provider":"token","code":"int","wait_s":"int"}}$q$;
  new_video text := $q$"video_2029":{"events":["play_requested","player_ready","embed_refused","watch_opened","playback_summary"],"fields":{"provider":"token","code":"int","wait_s":"int","played_ms":"int","entry_surface":"token"}}$q$;
  old_page text := $q$if v_props <> '{}'::jsonb then raise exception 'invalid page view'; end if;$q$;
  new_page text := $q$if v_props not in ('{}'::jsonb, '{"page_views_version":6}'::jsonb) then raise exception 'invalid page view'; end if;$q$;
  base_hash constant text := '6efcfc48731fdb0957e6a0b35031c4e8';
  updated text;
begin
  updated := replace(replace(replace(definition, old_nav, new_nav), old_video, new_video), old_page, new_page);
  if definition = updated
     or md5(definition) <> base_hash or position(new_nav in updated) = 0 or position(new_video in updated) = 0 or position(new_page in updated) = 0 then
    raise exception 'ingest_event drift in reading-flow measure; review exact definition before continuing';
  end if;
  execute updated;
end $patch$;
commit;
