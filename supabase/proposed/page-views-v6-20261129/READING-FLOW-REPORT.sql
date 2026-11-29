-- Read-only analysis for the existing measurement package. Use complete UTC
-- dates after the authorized cutover. Report attributed matches, not causal lift.
-- Page/view proves arrival; content/view supplies the canonical numeric post ID.
\if :{?agent_sessions}
\else
\set agent_sessions '[]'
\endif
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
eligible_visits as materialized (
  select session_id
  from public.fn_human_entrances(:'from'::date, :'to'::date-1)
  where definition_version = 'page_views_v6_20261129'
),
classified_visits as materialized (
  select session_id, clean_classification
  from public.fn_ti_clean_classification(:'from'::date, :'to'::date-1)
),
cohort as materialized (
  select h.session_id, case when :'agent_sessions'::jsonb ? h.session_id then 'agent_test'
                           else c.clean_classification end clean_classification
  from eligible_visits h join classified_visits c using(session_id)
),
intents as (
  select e.*, c.clean_classification
  from events_in_window e join cohort c using(session_id)
  where (e.surface,e.event_type) = ('nav_2029','post_link_intent')
    and ((e.props->>'from_surface' = 'post_latest' and e.props->>'target_post_id' ~ '^[1-9][0-9]{0,11}$')
      or (e.props->>'from_surface' = 'post_body' and e.props->>'target_post_token' ~ '^[a-f0-9]{40}$'))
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
tokens as (
  select i.event_id, i.session_id, i.ts, i.page_path, true is_intent, i.clean_classification, i.props->>'from_surface' as source,
         coalesce('id:' || (i.props->>'target_post_id'), 'path:' || (i.props->>'target_post_token')) as target
  from intents i
  union all
  select a.event_id, a.session_id, a.ts, a.page_path, false, null, null, key.target
  from arrivals a
  cross join lateral (values ('id:' || a.post_id),
    ('path:' || left(encode(sha256(convert_to(a.page_path,'UTF8')),'hex'),40))) key(target)
),
numbered as (
  select t.*,
         count(*) filter (where is_intent) over (
           partition by session_id,target order by ts,is_intent,event_id rows unbounded preceding
         ) as intent_number
  from tokens t
),
candidate_arrivals as (
  select n.*,
         first_value(event_id) over click as intent_id,
         first_value(ts) over click as intent_ts,
         first_value(page_path) over click as intent_page,
         first_value(clean_classification) over click as intent_class,
         first_value(source) over click as intent_source
  from numbered n
  where intent_number > 0
  window click as (partition by session_id,target,intent_number order by ts,is_intent,event_id)
),
attributed_arrivals as (
  select distinct on (event_id) event_id arrival_id, intent_id, intent_class, intent_source
  from candidate_arrivals
  where not is_intent and page_path <> intent_page and ts > intent_ts and ts <= intent_ts+interval '2 minutes'
  order by event_id,intent_ts desc,intent_id
)
select clean_classification, source,
       count(distinct event_id) filter (where not arrived) intents,
       count(distinct event_id) filter (where arrived) attributed_arrivals
from (
  select clean_classification, props->>'from_surface' as source, event_id, false arrived from intents
  union all
  select intent_class, intent_source, intent_id, true from attributed_arrivals
) measures
group by 1,2
order by 1,2;
