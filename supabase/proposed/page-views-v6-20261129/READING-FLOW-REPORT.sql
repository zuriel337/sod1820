-- Read-only analysis for the existing measurement package. Use complete UTC
-- dates after the authorized cutover. Report attributed matches, not causal lift.
-- Page/view proves arrival; content/view supplies the canonical numeric post ID.
with events_in_window as materialized (
  select event_id, session_id, ts, surface, event_type, props,
         props->'measurement'->>'page_path' page_path
  from public.events
  where ts >= :'from'::date at time zone 'UTC'
    and ts < :'to'::date at time zone 'UTC'
    and not is_bot and session_id is not null
    and props->'_measurement_verified' = '2'::jsonb
    and (surface,event_type) in (('page','view'),('content','view'),('nav_2029','post_link_intent'))
),
cohort as (
  select h.session_id, c.clean_classification
  from public.fn_human_entrances(:'from'::date, :'to'::date-1) h
  join public.fn_ti_clean_classification(:'from'::date, :'to'::date-1) c using(session_id)
  where h.definition_version = 'page_views_v6_20261129'
),
intents as (
  select e.*, c.clean_classification
  from events_in_window e join cohort c using(session_id)
  where (e.surface,e.event_type) = ('nav_2029','post_link_intent')
    and e.props->>'target_post_id' ~ '^[1-9][0-9]{0,11}$'
    and e.props->>'from_surface' in ('post_latest','post_body')
    and e.ts < (:'to'::date at time zone 'UTC')-interval '2 minutes'
),
arrivals as (
  select distinct on (p.event_id) p.event_id, p.session_id, p.ts, p.page_path, post.props->>'item_id' post_id
  from events_in_window p
  join events_in_window post using(session_id,page_path)
  where (p.surface,p.event_type) = ('page','view')
    and (post.surface,post.event_type) = ('content','view') and post.props->>'kind' = 'post'
    and post.ts between p.ts-interval '5 seconds' and p.ts+interval '5 seconds'
  order by p.event_id, abs(extract(epoch from post.ts-p.ts)), post.event_id
),
attributed_arrivals as (
  select distinct on (a.event_id) a.event_id arrival_id, i.event_id intent_id
  from arrivals a join intents i using(session_id)
  where a.post_id = i.props->>'target_post_id'
    and a.page_path <> i.page_path
    and a.ts > i.ts and a.ts <= i.ts+interval '2 minutes'
  order by a.event_id, i.ts desc, i.event_id
)
select i.clean_classification, i.props->>'from_surface' as source,
       count(distinct i.event_id) intents,
       count(distinct a.intent_id) attributed_arrivals
from intents i left join attributed_arrivals a on a.intent_id=i.event_id
group by 1,2
order by 1,2;
