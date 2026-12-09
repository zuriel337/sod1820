create or replace function public.t_hour_row(p_back int, p_bytes bigint, p_cov jsonb, p_bot numeric default 0.1) returns void language plpgsql as $$
declare ws timestamptz := date_trunc('hour', now() at time zone 'UTC') at time zone 'UTC' - make_interval(hours => p_back);
begin
  insert into public.analytics_cache(cache_key, computed_at, producer, producer_version, payload)
  values ('infra_egress_hour:'||to_char(ws at time zone 'UTC','YYYY-MM-DD"T"HH24:00:00"Z"'), ws + interval '70 minutes', 'traffic_intelligence_law','v11',
    jsonb_strip_nulls(jsonb_build_object('basis','OBSERVED_STORAGE_LOGS','storage_get_bytes',p_bytes,
      'window_start', to_char(ws at time zone 'UTC','YYYY-MM-DD"T"HH24:00:00"Z"'),
      'window_end', to_char((ws+interval '1 hour') at time zone 'UTC','YYYY-MM-DD"T"HH24:00:00"Z"'),
      'coverage', p_cov, 'traffic_classes', jsonb_build_object('bot_share', p_bot))));
end $$;
create or replace function public.t_reset() returns void language sql as $$ truncate public.analytics_cache; truncate public.work_log; $$;
create or replace function public.t_alerts(p_status text) returns int language sql as $$ select count(*)::int from public.work_log where topic like '%Egress/Storage%' and status = p_status $$;
