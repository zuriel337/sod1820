-- PROPOSAL ONLY - NOT APPLIED (337, 30.12.2026, v2). Needs ZURIEL's explicit approval for this exact file.
-- Owner: traffic_intelligence_law (events / ingest_event). Based on the LIVE definition read 30.12.2026 (md5 f0d4fdb38cc82ccb46cf123f1b1218a6).
-- Change (closed, additive, TWO anchors, each exactly once):
--  (1) one new event "private_switch" in the existing family calc_outcome_2029;
--  (2) a SERVER-SIDE guard for that event name only: inside a verified measurement envelope, on calc_outcome_2029, the stored props are exactly
--      {action_version:1, reason:"on"|"off"}. Any other field, value, type, missing envelope or other surface is refused with an exception.
-- Why (2): the family's generic field check accepts any short [A-Za-z0-9] token (digits such as a gematria value, a short Latin word) in "reason"
--      and any listed field, and the live function accepts ANY props when no measurement envelope is sent (old-client path). The guard makes the
--      server, not the client, the limit. Hebrew, spaces and longer text are already refused by the token rule. Verified on a scratch copy of the live definition.
-- The room that showed the switch is the event path, as for every other event.
-- RELEASE ORDER: this SQL first, then the client. Until it is applied the client's event is refused by ingest_event (dropped silently).
-- Rollback: ROLLBACK.sql (same guard, reverse replacements). Not touched: any other event, the open old-client path for other names (reported separately).
\set ON_ERROR_STOP on
begin;
  set local lock_timeout = '5s';
  do $$
  declare
    v_def text := pg_get_functiondef('public.ingest_event(text,text,text,text,text,text,text,text,text,text,smallint,jsonb,jsonb,boolean)'::regprocedure);
    v_old1 text := $q$"calc_outcome_2029":{"events":["ai_analysis_result","compute_failed","compute_empty","equals_preview_shown","equals_preview_all_opened"],$q$;
    v_new1 text := $q$"calc_outcome_2029":{"events":["ai_analysis_result","compute_failed","compute_empty","equals_preview_shown","equals_preview_all_opened","private_switch"],$q$;
    v_old2 text := $q$  if p_surface='nav_2029' and p_event_type='number_research_step' then
$q$;
    v_new2 text;
  begin
    v_new2 := $q$  if p_event_type='private_switch' then
    -- 337: exactly {action_version:1, reason:"on"|"off"} inside a verified measurement envelope; nothing else is stored for this event.
    if p_surface is distinct from 'calc_outcome_2029' or m is null
      or p_props - 'measurement' is distinct from jsonb_build_object('action_version',1,'reason',p_props->'reason')
      or p_props->'reason' not in ('"on"'::jsonb,'"off"'::jsonb) then raise exception 'invalid private switch'; end if;
  end if;
$q$ || v_old2;
    if position(v_new1 in v_def) > 0 then return; end if;  -- already applied
    if md5(v_def) <> 'f0d4fdb38cc82ccb46cf123f1b1218a6' then raise exception 'ingest_event changed since the 30.12.2026 read (md5 %); re-read before applying', md5(v_def); end if;
    if (length(v_def) - length(replace(v_def, v_old1, ''))) / length(v_old1) <> 1 then raise exception 'anchor calc_outcome_2029: not found exactly once'; end if;
    if (length(v_def) - length(replace(v_def, v_old2, ''))) / length(v_old2) <> 1 then raise exception 'anchor number_research_step: not found exactly once'; end if;
    execute replace(replace(v_def, v_old1, v_new1), v_old2, v_new2);
  end $$;
commit;
