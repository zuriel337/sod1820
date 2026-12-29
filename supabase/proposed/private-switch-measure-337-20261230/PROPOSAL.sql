-- PROPOSAL ONLY - NOT APPLIED (337, 30.12.2026). Needs ZURIEL's explicit approval for this exact file.
-- Owner: traffic_intelligence_law (events / ingest_event). Based on the LIVE definition read 29.12.2026 (md5 f0d4fdb38cc82ccb46cf123f1b1218a6).
-- Change (closed, additive, ONE anchor): one new event "private_switch" in the existing family calc_outcome_2029. Fields stay as they are
-- (surface, method, reason tokens; count int). The client sends reason = "on" or "off" and nothing else: no word, no number, no identity.
-- The room that showed the switch is the event path, as for every other event.
-- RELEASE ORDER: this SQL first, then the client. Until it is applied the client's event is refused by ingest_event (dropped silently).
-- Rollback: ROLLBACK.sql (same guard, reverse replacement).
\set ON_ERROR_STOP on
begin;
  set local lock_timeout = '5s';
  do $$
  declare
    v_def text := pg_get_functiondef('public.ingest_event(text,text,text,text,text,text,text,text,text,text,smallint,jsonb,jsonb,boolean)'::regprocedure);
    v_old text := $q$"calc_outcome_2029":{"events":["ai_analysis_result","compute_failed","compute_empty","equals_preview_shown","equals_preview_all_opened"],$q$;
    v_new text := $q$"calc_outcome_2029":{"events":["ai_analysis_result","compute_failed","compute_empty","equals_preview_shown","equals_preview_all_opened","private_switch"],$q$;
  begin
    if position(v_new in v_def) > 0 then return; end if;  -- already applied
    if md5(v_def) <> 'f0d4fdb38cc82ccb46cf123f1b1218a6' then raise exception 'ingest_event changed since the 29.12.2026 read (md5 %); re-read before applying', md5(v_def); end if;
    if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 1 then raise exception 'anchor calc_outcome_2029: not found exactly once'; end if;
    execute replace(v_def, v_old, v_new);
  end $$;
commit;
