-- Rollback of apply.sql: the function returns to the exact text it had before.
begin;
create function pg_temp.once(p_src text, p_old text, p_new text) returns text language plpgsql as $f$ begin
  if (length(p_src) - length(replace(p_src, p_old, ''))) <> length(p_old) then raise exception 'anchor is not there exactly once: %', left(p_old, 80); end if;
  return replace(p_src, p_old, p_new);
end $f$;
do $apply$ declare s text := pg_get_functiondef('public.fn_ti_activity_pulse2029(integer)'::regprocedure); begin
  if md5(s) <> 'f275255389f884818d00b43e5d9fa9d0' then raise exception 'drift: fn_ti_activity_pulse2029 is not the text this file was written for'; end if;
  s := pg_temp.once(s, $t$case when count(*) filter (where surface='page' and event_type='view')>=10 and count(distinct coalesce(sod_id,session_id)) filter (where surface='page' and event_type='view')>=5 then count(*) filter (where surface='page' and event_type='view') end as page_views$t$,
    $t$count(*) filter (where surface='page' and event_type='view') as page_views$t$);
  s := pg_temp.once(s, $t$case when count(*) filter (where surface='calculator_2029')>=10 and count(distinct coalesce(sod_id,session_id)) filter (where surface='calculator_2029')>=5 then count(*) filter (where surface='calculator_2029') end as calculator$t$,
    $t$count(*) filter (where surface='calculator_2029') as calculator$t$);
  s := pg_temp.once(s, $t$case when count(*) filter (where surface='els' and event_type in ('search','cross_search'))>=10 and count(distinct coalesce(sod_id,session_id)) filter (where surface='els' and event_type in ('search','cross_search'))>=5 then count(*) filter (where surface='els' and event_type in ('search','cross_search')) end as els$t$,
    $t$count(*) filter (where surface='els' and event_type in ('search','cross_search')) as els$t$);
  s := pg_temp.once(s, $t$case when count(*) filter (where surface='activity_2029')>=10 and count(distinct coalesce(sod_id,session_id)) filter (where surface='activity_2029')>=5 then count(*) filter (where surface='activity_2029') end as actions$t$,
    $t$count(*) filter (where surface='activity_2029') as actions$t$);
  s := pg_temp.once(s, $t$case when count(*) filter (where surface='activity_2029' and event_type='compute')>=10 and count(distinct coalesce(sod_id,session_id)) filter (where surface='activity_2029' and event_type='compute')>=5 then count(*) filter (where surface='activity_2029' and event_type='compute') end as computes$t$,
    $t$count(*) filter (where surface='activity_2029' and event_type='compute') as computes$t$);
  s := pg_temp.once(s, $t$'events',(payload->'totals'->'human'->>'computes')::bigint$t$,
    $t$'events',coalesce((payload->'totals'->'human'->>'computes')::bigint,0)$t$);
  s := pg_temp.once(s, $t$totals: human and unknown separately, events not persons, each measure null below 10 events/5 visitors;$t$,
    $t$totals: human and unknown separately, events not persons;$t$);
  execute s;
end $apply$;
commit;
