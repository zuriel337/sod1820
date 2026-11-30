-- PROPOSAL ONLY - NOT APPLIED (S1, 27.11.2026). Needs ZURIEL's explicit approval for this exact file AND the contract amendment (CONTRACT_V14.md).
-- Owner: traffic_intelligence_law (fn_ti_clean_classification). Based on the LIVE definition read 27.11.2026 (md5 cf9bb5f396949bffb1c4dcfda3fbab71).
-- PROSPECTIVE ONLY. After the shared cutover, dwell evidence uses only verified v2 engagement; v1 time is never added to v2.
-- Historical windows keep their legacy rule. A truncated window cannot promote a visit that began before the cutover.
-- INTENSITY IS NOT EVIDENCE OF AUTOMATION: nothing in this function (or this proposal) uses volume, speed or number of sessions to mark a bot.
-- Provenance: clean_evidence gains 'engagement_activity_proof'. clean_classifier_version is unchanged.
-- Set the cutover at approval (it must not be in the past):
\if :{?cutover}
\else
\set cutover 'pending-approval'
\endif
\set ON_ERROR_STOP on
begin;
  set local lock_timeout = '5s';
  select set_config('sod.cutover', :'cutover', true);
  do $$
  declare
    v_def text := pg_get_functiondef('public.fn_ti_clean_classification(date,date)'::regprocedure);
    v_cut text := current_setting('sod.cutover');
    v_o1 text := $q$filter (where event_type='engagement'),0) as engaged_ms_total$q$;
    v_n1 text := $q$filter (where event_type='engagement'),0) as engaged_ms_total,
      coalesce(sum((props->>'engaged_ms')::numeric) filter (
        where surface='page' and event_type='engagement'
          and props->'engagement_version' = '2'::jsonb
          and props->'_measurement_verified' = '2'::jsonb
      ),0) as verified_engaged_ms,
      min(ts) as first_event_ts,
      min(ts) filter (where surface='page' and event_type='view') as first_page_ts$q$;
    v_o2 text := $q$s.session_id, s.raw_is_bot, s.engaged_ms_total,$q$;
    v_n2 text := $q$s.session_id, s.raw_is_bot, s.engaged_ms_total,
      (s.verified_engaged_ms > 0) as eng_has_activity_proof,$q$;
    v_o3 text := $q$(s.engaged_ms_total>=15000) as ev_dwell15,$q$;
    v_n3 text := $q$(case
      when s.first_event_ts < @@CUTOVER@@::timestamptz then s.engaged_ms_total>=15000
      when s.first_page_ts is null then false
      when prior.session_id is not null then false
      else s.verified_engaged_ms>=15000
      end) as ev_dwell15,$q$;
    v_o4 text := $q$'dwell_ms', s.engaged_ms_total,$q$;
    v_n4 text := $q$'dwell_ms', s.engaged_ms_total,
      'engagement_activity_proof', s.eng_has_activity_proof,$q$;
    v_o5 text := $q$  joined as ($q$;
    v_n5 text := $q$  prior_sessions as materialized (
    select distinct e.session_id
    from public.events e
    where e.ts < @@CUTOVER@@::timestamptz and e.session_id is not null
      and exists (select 1 from sess s where s.first_event_ts >= @@CUTOVER@@::timestamptz and s.first_page_ts is not null)
  ),
  joined as ($q$;
    v_o6 text := $q$    left join legacy l using(session_id)$q$;
    v_n6 text := $q$    left join legacy l using(session_id)
    left join prior_sessions prior using(session_id)$q$;
  begin
    if v_cut::timestamptz < now() then raise exception 'the cutover % is in the past: the rule is prospective only', v_cut; end if;
    if position('eng_has_activity_proof' in v_def) > 0 then return; end if;  -- already applied
    if md5(v_def) <> 'cf9bb5f396949bffb1c4dcfda3fbab71' then raise exception 'fn_ti_clean_classification changed since the 27.11.2026 read (md5 %); re-read before applying', md5(v_def); end if;
    if (length(v_def) - length(replace(v_def, v_o1, ''))) / length(v_o1) <> 1 then raise exception 'anchor 1: not found exactly once'; end if;
    if (length(v_def) - length(replace(v_def, v_o2, ''))) / length(v_o2) <> 1 then raise exception 'anchor 2: not found exactly once'; end if;
    if (length(v_def) - length(replace(v_def, v_o3, ''))) / length(v_o3) <> 1 then raise exception 'anchor 3: not found exactly once'; end if;
    if (length(v_def) - length(replace(v_def, v_o4, ''))) / length(v_o4) <> 1 then raise exception 'anchor 4: not found exactly once'; end if;
    if (length(v_def) - length(replace(v_def, v_o5, ''))) / length(v_o5) <> 1 then raise exception 'anchor 5: not found exactly once'; end if;
    if (length(v_def) - length(replace(v_def, v_o6, ''))) / length(v_o6) <> 1 then raise exception 'anchor 6: not found exactly once'; end if;
    execute replace(replace(replace(replace(replace(replace(v_def, v_o1, v_n1), v_o2, v_n2), v_o3, replace(v_n3, '@@CUTOVER@@', quote_literal(v_cut))), v_o4, v_n4), v_o5, replace(v_n5, '@@CUTOVER@@', quote_literal(v_cut))), v_o6, v_n6);
  end $$;
commit;
