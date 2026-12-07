-- ROLLBACK for 02-classifier-activity-proof.sql. Restores the exact live 27.11.2026 text (md5 cf9bb5f3...). NOT APPLIED.
\set ON_ERROR_STOP on
begin;
  do $$
  declare
    v_def text := pg_get_functiondef('public.fn_ti_clean_classification(date,date)'::regprocedure);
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
    v_cut text;
  begin
    if position('eng_has_activity_proof' in v_def) = 0 then return; end if;  -- already rolled back
    v_cut := (regexp_match(v_def, $re$s\.first_event_ts < '([^']+)'::timestamptz$re$))[1];
    if v_cut is null then raise exception 'classifier cutover missing; review before rollback'; end if;
    v_def := replace(v_def, replace(v_n3,'@@CUTOVER@@',quote_literal(v_cut)), v_o3);
    v_def := replace(v_def, v_n1, v_o1);
    v_def := replace(v_def, v_n2, v_o2);
    v_def := replace(v_def, v_n4, v_o4);
    v_def := replace(v_def, replace(v_n5,'@@CUTOVER@@',quote_literal(v_cut)), v_o5);
    v_def := replace(v_def, v_n6, v_o6);
    if md5(v_def) <> 'cf9bb5f396949bffb1c4dcfda3fbab71' then raise exception 'the rest of fn_ti_clean_classification changed after the proposal; rollback by hand'; end if;
    execute v_def;
  end $$;
commit;
