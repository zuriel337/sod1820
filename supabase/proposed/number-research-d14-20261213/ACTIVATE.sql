-- Stage 2 only. Run once, as a separate statement, AFTER live verification
-- of the approved deployment, worker and ingest. Never infer coverage from a hit.
DO $activate$
declare
  i text := pg_get_functiondef('public.ingest_event(text,text,text,text,text,text,text,text,text,text,smallint,jsonb,jsonb,boolean)'::regprocedure);
  h text := pg_get_functiondef('public.admin_2029_analytics(integer,text)'::regprocedure);
  r text := pg_get_functiondef('public.admin_realtime_now(integer)'::regprocedure);
  start_utc constant text := to_char(statement_timestamp() at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"');
  stamp constant text := quote_literal(start_utc)||'::timestamptz';
begin
  -- Full stage-1 fingerprints. Drift or a second call cannot reset the clock.
  if encode(sha256(convert_to(i,'UTF8')),'hex') is distinct from '970fa27d6675ac5ac0eeae5b427abc483133ea9018fd2f501811f092ea808531'
    or encode(sha256(convert_to(h,'UTF8')),'hex') is distinct from '75afcc85c4319343316c7e46ccd11f21f82c8e2cd61e4eb8e04d1a4f5091a90d'
    or encode(sha256(convert_to(r,'UTF8')),'hex') is distinct from 'ba684e5e6440d73a2e8eb24c65ab1edcf7d752e8841585d67fc0e1c2cd0e3365'
    then raise exception 'D14 expected inactive, prepared functions'; end if;

  -- Number addresses are redacted. Per-address and unrelated filters have
  -- no coverage even after activation, so never project a zero for them.
  h := replace(h,'case when v_from >= NULL::timestamptz then',
    $prefix$case when (p_path_prefix is null or rtrim(p_path_prefix,'/') in ('','/number') or p_path_prefix='/number/:value')
        and v_from >= NULL::timestamptz then$prefix$);
  r := replace(r,'admin_realtime_now_v5:', 'admin_realtime_now_v6:');
  if regexp_count(h, 'NULL::timestamptz') <> 2 or regexp_count(r, 'NULL::timestamptz') <> 2
    or strpos(h,'and v_from >= NULL::timestamptz then')=0 or strpos(r,'admin_realtime_now_v6:')=0
    then raise exception 'D14 coverage anchors changed'; end if;
  execute replace(h,'NULL::timestamptz',stamp);
  execute replace(r,'NULL::timestamptz',stamp);
  raise notice 'D14 measured_from UTC %', start_utc;
end;
$activate$;
