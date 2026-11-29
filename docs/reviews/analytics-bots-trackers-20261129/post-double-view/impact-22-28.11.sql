-- Read-only, run on live Supabase 29.11.2026 (~10:20 UTC). Net entrances 22–28.11: legacy engaged/bounce vs page_views-only (v6).
with h as (select * from fn_human_entrances('2026-11-22','2026-11-28')),
pv as (select session_id, count(*) n from events where ts >= '2026-11-22' and ts < '2026-11-29' and surface='page' and event_type='view' group by 1),
eng as (select distinct session_id from events where ts >= '2026-11-22' and ts < '2026-11-29' and surface='page' and event_type='engagement'
        and (coalesce((props->>'max_scroll_pct')::numeric,0)>0 or coalesce((props->>'engaged_ms')::numeric,0)>20000))
select case when h.landing_path like '/post/%' then 'post' else 'other' end k,
 count(*) filter (where not suspected_bot) entr_now, count(*) filter (where not suspected_bot and engaged) engaged_now,
 count(*) filter (where not suspected_bot and bounce) bounce_now, count(*) filter (where not suspected_bot and coalesce(pv.n,0)=1 and interactions=0) bounce_v6,
 count(*) filter (where not suspected_bot and coalesce(pv.n,0)>=2) engaged_v6_pages,
 count(*) filter (where not suspected_bot and (coalesce(pv.n,0)>=2 or interactions>0 or eng.session_id is not null)) engaged_v6_with_activity
from h left join pv using(session_id) left join eng using(session_id) group by 1;
-- result: post 1560 | 1517 | 43 | 1457 | 83 | 197 ;  other 1990 | 559 | 1417 | 1477 | 488 | 903
