-- READ ONLY comparison (no write). Current formula (site_visits + prefix heuristic) vs the unified formula (events, canonical), per window.
with bots as (select left(visitor,9) sig from site_visits where ts>=now()-interval '24 hours' and visitor is not null group by 1 having count(distinct visitor)>=2),
sv as (select * from site_visits where ts>=now()-interval '35 minutes' and visitor is not null),
cls as materialized (select session_id, clean_classification from public.fn_ti_clean_classification((now() at time zone 'Asia/Jerusalem')::date-1,(now() at time zone 'Asia/Jerusalem')::date)),
ev as materialized (select e.sod_id, e.ts, e.surface from events e left join cls c using (session_id)
  where e.ts>=now()-interval '35 minutes' and e.ts<=now() and e.sod_id is not null and not e.is_bot and coalesce(e.props->>'_measurement_verified','')='2'
    and e.surface not in ('performance','arrival') and coalesce(c.clean_classification,'unknown')<>'bot'),
m as (select m from (values (5),(10),(30)) v(m))
select m,
 (select count(distinct visitor) from sv where ts>=now()-(m||' minutes')::interval and left(visitor,9) not in (select sig from bots)) current_formula,
 (select count(distinct visitor) from sv where ts>=now()-(m||' minutes')::interval and not is_bot) site_visits_not_bot,
 (select count(distinct sod_id) from ev where ts>=now()-(m||' minutes')::interval) unified
from m;
