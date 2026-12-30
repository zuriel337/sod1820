-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4).
-- Every measure in research_pulse_2029.totals meets the floor by itself (10 events and 5 different visitors), not only the sum of all actions. Below it the measure is null.
-- Same function, same readers, same permissions. No table, no event, no job.
begin;
set local lock_timeout='3s';
set local statement_timeout='110s';
create function pg_temp.once(p_src text, p_old text, p_new text) returns text language plpgsql as $f$ begin
  if (length(p_src) - length(replace(p_src, p_old, ''))) <> length(p_old) then raise exception 'anchor is not there exactly once: %', left(p_old, 80); end if;
  return replace(p_src, p_old, p_new);
end $f$;
do $apply$ declare s text := pg_get_functiondef('public.fn_ti_activity_pulse2029(integer)'::regprocedure); begin
  if md5(s) <> 'ab5661dd24f09f5ea17a77a23d503229' then raise exception 'drift: fn_ti_activity_pulse2029 is not the text this file was written for'; end if;
  s := pg_temp.once(s, $t$count(*) filter (where surface='page' and event_type='view') as page_views$t$,
    $t$case when count(*) filter (where surface='page' and event_type='view')>=10 and count(distinct coalesce(sod_id,session_id)) filter (where surface='page' and event_type='view')>=5 then count(*) filter (where surface='page' and event_type='view') end as page_views$t$);
  s := pg_temp.once(s, $t$count(*) filter (where surface='calculator_2029') as calculator$t$,
    $t$case when count(*) filter (where surface='calculator_2029')>=10 and count(distinct coalesce(sod_id,session_id)) filter (where surface='calculator_2029')>=5 then count(*) filter (where surface='calculator_2029') end as calculator$t$);
  s := pg_temp.once(s, $t$count(*) filter (where surface='els' and event_type in ('search','cross_search')) as els$t$,
    $t$case when count(*) filter (where surface='els' and event_type in ('search','cross_search'))>=10 and count(distinct coalesce(sod_id,session_id)) filter (where surface='els' and event_type in ('search','cross_search'))>=5 then count(*) filter (where surface='els' and event_type in ('search','cross_search')) end as els$t$);
  s := pg_temp.once(s, $t$count(*) filter (where surface='activity_2029') as actions$t$,
    $t$case when count(*) filter (where surface='activity_2029')>=10 and count(distinct coalesce(sod_id,session_id)) filter (where surface='activity_2029')>=5 then count(*) filter (where surface='activity_2029') end as actions$t$);
  s := pg_temp.once(s, $t$count(*) filter (where surface='activity_2029' and event_type='compute') as computes$t$,
    $t$case when count(*) filter (where surface='activity_2029' and event_type='compute')>=10 and count(distinct coalesce(sod_id,session_id)) filter (where surface='activity_2029' and event_type='compute')>=5 then count(*) filter (where surface='activity_2029' and event_type='compute') end as computes$t$);
  s := pg_temp.once(s, $t$'events',coalesce((payload->'totals'->'human'->>'computes')::bigint,0)$t$,
    $t$'events',(payload->'totals'->'human'->>'computes')::bigint$t$);
  s := pg_temp.once(s, $t$totals: human and unknown separately, events not persons;$t$,
    $t$totals: human and unknown separately, events not persons, each measure null below 10 events/5 visitors;$t$);
  execute s;
  if md5(pg_get_functiondef('public.fn_ti_activity_pulse2029(integer)'::regprocedure)) <> 'f275255389f884818d00b43e5d9fa9d0' then raise exception 'the new text is not the one that was checked'; end if;
end $apply$;
-- The four existing answers are computed here once, by the same calls the four scheduled jobs make, before anyone sees the new text. Until the commit visitors keep
-- getting the old answer; after it the new one is already stored, so nobody waits for a computation. The trends row is written last: a reader updates its hit counter.
do $refresh$ declare h integer; begin
  perform set_config('sod.pulse_refresh','1',true);
  foreach h in array array[720,168,24,336] loop perform public.research_pulse_2029(h); end loop;
  if (select count(*) from public.analytics_cache where producer='fn_ti_activity_pulse2029' and cache_key in ('ti_activity_pulse2029:v3:24','ti_activity_pulse2029:v3:168','ti_activity_pulse2029:v3:720','ti_activity_pulse2029:trends:v1')
      and producer_version=public.analytics_cache_producer_version_v1('fn_ti_activity_pulse2029') and invalidated_at is null and computed_at=now()) <> 4 then
    raise exception 'not all four answers were computed (a scheduled job is running); nothing was changed, run again';
  end if;
  if exists(select 1 from public.analytics_cache c cross join lateral jsonb_each(c.payload->'totals') k cross join lateral jsonb_each_text(k.value) m
      where c.cache_key like 'ti_activity_pulse2029:v3:%' and c.producer='fn_ti_activity_pulse2029' and m.value::bigint<10) then
    raise exception 'a stored measure is below the floor; nothing was changed';
  end if;
end $refresh$;
commit;
