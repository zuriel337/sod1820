-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4).
-- research_pulse_2029 hits the 8 s limit for a visitor whenever its 60-second answer has expired and the database is busy. Same function, same numbers, same floors:
-- three scheduled jobs recompute, and visitors read the stored answer. No new table, function or permission.
begin;
create function pg_temp.once(p_src text, p_old text, p_new text) returns text language plpgsql as $f$ begin
  if (length(p_src) - length(replace(p_src, p_old, ''))) <> length(p_old) then raise exception 'anchor is not there exactly once: %', left(p_old, 80); end if;
  return replace(p_src, p_old, p_new);
end $f$;
do $apply$ declare s text := pg_get_functiondef('public.fn_ti_activity_pulse2029(integer)'::regprocedure); begin
  if md5(s) <> '299fa87a1a318ae38404e284f9cfbef2' then raise exception 'drift: fn_ti_activity_pulse2029 is not the text this file was written for'; end if;
  execute pg_temp.once(s, $t$ payload := public.analytics_cache_get_v1(k,'fn_ti_activity_pulse2029');
$t$, $t$ payload := public.analytics_cache_get_v1(k,'fn_ti_activity_pulse2029');
 -- ZURIEL 337, 25.12.2026: a visitor does not wait for a recomputation (8 s statement_timeout). The scheduled job recomputes; until then the last stored
 -- answer is served, with its own computed_at, and only while it is young. Older than that, or with no stored answer, it is computed here as before.
 if payload is null and coalesce(current_setting('sod.pulse_refresh',true),'')<>'1' then
   select c.payload into payload from public.analytics_cache c
   where c.cache_key=k and c.cache_kind='memoized_result' and c.producer='fn_ti_activity_pulse2029' and c.invalidated_at is null
     and c.producer_version=public.analytics_cache_producer_version_v1('fn_ti_activity_pulse2029')
     and c.computed_at>now()-case when h=720 then interval '3 hours' else interval '30 minutes' end;
 end if;
$t$);
end $apply$;
select cron.schedule('ti-pulse-refresh-24','3-59/10 * * * *',$c$select set_config('sod.pulse_refresh','1',false); select public.research_pulse_2029(24);$c$);
select cron.schedule('ti-pulse-refresh-168','8-59/10 * * * *',$c$select set_config('sod.pulse_refresh','1',false); select public.research_pulse_2029(168);$c$);
select cron.schedule('ti-pulse-refresh-720','45 * * * *',$c$select set_config('sod.pulse_refresh','1',false); select public.research_pulse_2029(720);$c$);
commit;
