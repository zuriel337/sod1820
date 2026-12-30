-- ROLLBACK FOR THE PROPOSAL v2 - NOT APPLIED (337, 30.12.2026). Needs ZURIEL's explicit approval for this exact file.
-- Owner: traffic_intelligence_law (events / ingest_event). Reverses both replacements of PROPOSAL.sql.
\set ON_ERROR_STOP on
begin;
  set local lock_timeout = '5s';
  do $$
  declare
    v_def text := pg_get_functiondef('public.ingest_event(text,text,text,text,text,text,text,text,text,text,smallint,jsonb,jsonb,boolean)'::regprocedure);
    v_new1 text := $q$"calc_outcome_2029":{"events":["ai_analysis_result","compute_failed","compute_empty","equals_preview_shown","equals_preview_all_opened"],$q$;
    v_old1 text := $q$"calc_outcome_2029":{"events":["ai_analysis_result","compute_failed","compute_empty","equals_preview_shown","equals_preview_all_opened","private_switch"],$q$;
    v_anchor text := $q$  if p_surface='nav_2029' and p_event_type='number_research_step' then
$q$;
    v_old2 text := $q$  if p_event_type='private_switch' then
    -- 337: exactly {action_version:1, reason:"on"|"off"} inside a verified measurement envelope; nothing else is stored for this event.
    if p_surface is distinct from 'calc_outcome_2029' or m is null
      or p_props - 'measurement' is distinct from jsonb_build_object('action_version',1,'reason',p_props->'reason')
      or p_props->'reason' not in ('"on"'::jsonb,'"off"'::jsonb) then raise exception 'invalid private switch'; end if;
  end if;
$q$ || $q$  if p_surface='nav_2029' and p_event_type='number_research_step' then
$q$;
  begin
    if position(v_old1 in v_def) = 0 then return; end if;  -- not applied
    if (length(v_def) - length(replace(v_def, v_old1, ''))) / length(v_old1) <> 1 then raise exception 'anchor calc_outcome_2029: not found exactly once'; end if;
    if (length(v_def) - length(replace(v_def, v_old2, ''))) / length(v_old2) <> 1 then raise exception 'guard block: not found exactly once'; end if;
    execute replace(replace(v_def, v_old1, v_new1), v_old2, v_anchor);
  end $$;
commit;
