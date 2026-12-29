-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4). Goes after pulse-floor-per-measure-337-20261229.
-- ZURIEL 29.12.2026: one visitor must never make a trend. research_pulse_2029 says for every room and measure whether it rose or fell: in 720 hours the last 7 days against the
-- average week before them, in 168 hours the two halves the site already compares. It says so only when the direction stays the same after taking out any one visitor. Below 10 events or 5 visitors on either side, or with less than
-- about four weeks of measurement, the room is not named. A direction only: never a share, a count of visitors or the reason a room is missing.
-- Same function, same readers, same permissions. No table, no event, no job.
begin;
create function pg_temp.once(p_src text, p_old text, p_new text) returns text language plpgsql as $f$ begin
  if (length(p_src) - length(replace(p_src, p_old, ''))) <> length(p_old) then raise exception 'anchor is not there exactly once: %', left(p_old, 80); end if;
  return replace(p_src, p_old, p_new);
end $f$;
do $apply$ declare s text := pg_get_functiondef('public.fn_ti_activity_pulse2029(integer)'::regprocedure); begin
  if md5(s) <> 'f275255389f884818d00b43e5d9fa9d0' then raise exception 'drift: fn_ti_activity_pulse2029 is not the text this file was written for'; end if;
  s := pg_temp.once(s, $t$   ), words as (
     select props->>'word_id' as id,count(*) as events$t$, $t$   ), moved as (
     -- One row for each visitor in each room: the late part of the window (r) and the time before it (p). 720 hours: the last 7 days against the average week before; 168: the two halves.
     select case when surface='page' then public.fn_ti_surface2029(props->'measurement'->>'page_path') when surface='els' then 'els_searches' when event_type='compute' then 'computes' else event_type end as room,
       coalesce(sod_id,session_id) as vid,count(*) filter (where ts>=now()-make_interval(hours=>case h when 720 then 168 else 84 end)) as r,count(*) filter (where ts<now()-make_interval(hours=>case h when 720 then 168 else 84 end)) as p,min(ts) as first_at
     from eligible where h in (168,720) and ((surface='page' and event_type='view') or (surface='activity_2029' and event_type in ('compute','search','save')) or (surface='els' and event_type in ('search','cross_search')))
     group by 1,2
   ), rooms as (
     select m.*,sum(r) over w as rs,sum(p) over w/(case h when 720 then 552/168.0 else 1 end) as ps,count(*) filter (where r>0) over w as rv,count(*) filter (where p>0) over w as pv,sum(p) over w as pe,min(first_at) over w as since
     from moved m where room is not null window w as (partition by room)
   ), moves as (
     select room,case when max(rs)>=1.1*max(ps) and bool_and(rs-r>ps-p/(case h when 720 then 552/168.0 else 1 end)) then 'up'
       when max(rs)<=0.9*max(ps) and bool_and(rs-r<ps-p/(case h when 720 then 552/168.0 else 1 end)) then 'down'
       when max(rs)>0.9*max(ps) and max(rs)<1.1*max(ps) then 'flat' end as dir
     from rooms where rs>=10 and rv>=5 and pe>=10 and pv>=5 and (h=168 or since<now()-interval '27 days') group by room
   ), words as (
     select props->>'word_id' as id,count(*) as events$t$);
  s := pg_temp.once(s, $t$     'totals',coalesce((select jsonb_object_agg(t.cls,$t$,
    $t$     'moves',coalesce((select jsonb_object_agg(m.room,m.dir) from moves m where m.dir is not null),'{}'::jsonb),
     'totals',coalesce((select jsonb_object_agg(t.cls,$t$);
  execute s;
end $apply$;
commit;
