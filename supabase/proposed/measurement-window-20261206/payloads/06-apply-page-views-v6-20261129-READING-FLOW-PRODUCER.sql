-- Proposal only. Apply after page_views_v6 and classifier 02. Keep the producer internal.
begin;
create function public.fn_ti_reading_flow_2029(p_from date, p_to date, p_agent_sessions jsonb)
returns jsonb
language plpgsql
set search_path = public, pg_temp
as $function$
declare
  producer constant text := 'fn_ti_reading_flow_2029';
  cache_version text;
  cache_key_value text;
  payload jsonb;
  agents text[];
  saved_nestloop text;
begin
  if p_from is null or p_to is null or p_to <= p_from or p_to-p_from > 28
     or p_to > (now() at time zone 'UTC')::date + 1 then
    raise exception 'invalid reading-flow window';
  end if;
  if jsonb_typeof(p_agent_sessions) is distinct from 'array' then
    raise exception 'invalid agent cohort';
  end if;
  if jsonb_array_length(p_agent_sessions) > 1000 then
    raise exception 'agent cohort exceeds limit';
  end if;
  select coalesce(array_agg(distinct value order by value), array[]::text[]) into agents
  from jsonb_array_elements_text(p_agent_sessions) as agent(value)
  where value ~ '^[A-Za-z0-9_-]{1,128}$';
  cache_version := public.analytics_cache_producer_version_v1(producer);
  if cache_version is null then raise exception 'reading-flow cache producer version missing'; end if;
  cache_key_value := 'reading_flow_2029:' || encode(sha256(convert_to(
    jsonb_build_array(p_from,p_to,agents,
      public.analytics_cache_producer_version_v1('fn_human_entrances'),
      public.analytics_cache_producer_version_v1('fn_ti_clean_classification'))::text,'UTF8')),'hex');
  payload := public.analytics_cache_get_v1(cache_key_value, producer);
  if payload is not null then return payload; end if;
  perform pg_advisory_xact_lock(hashtextextended(cache_key_value, 337));
  payload := public.analytics_cache_get_v1(cache_key_value, producer);
  if payload is not null then return payload; end if;

  -- The readers are set-returning functions with fixed row estimates. At QA
  -- volume, looping over their materialized results was quadratic. Scope the
  -- planner preference to this query, as the current statistics producer does.
  saved_nestloop := current_setting('enable_nestloop');
  perform set_config('enable_nestloop','off',true);
with events_in_window as materialized (
  select event_id, session_id, ts, surface, event_type, props,
         props->'measurement'->>'page_path' page_path
  from public.events
  where ts >= p_from at time zone 'UTC'
    and ts < p_to at time zone 'UTC'
    and not is_bot and session_id is not null
    and props->'_measurement_verified' = '2'::jsonb
    and (surface,event_type) in (('page','view'),('content','view'),('nav_2029','post_link_intent'))
),
eligible_visits as materialized (
  select session_id
  from public.fn_human_entrances(p_from, p_to-1)
  where definition_version = 'page_views_v6_20261129'
),
classified_visits as materialized (
  select session_id, clean_classification
  from public.fn_ti_clean_classification(p_from, p_to-1)
),
cohort as materialized (
  select h.session_id, case when h.session_id = any(agents) then 'agent_test'
                           else c.clean_classification end clean_classification
  from eligible_visits h join classified_visits c using(session_id)
),
intents as (
  select e.*, c.clean_classification
  from events_in_window e join cohort c using(session_id)
  where (e.surface,e.event_type) = ('nav_2029','post_link_intent')
    and ((e.props->>'from_surface' = 'post_latest' and e.props->>'target_post_id' ~ '^[1-9][0-9]{0,11}$')
      or (e.props->>'from_surface' = 'post_body' and e.props->>'target_post_token' ~ '^[a-f0-9]{40}$'))
    and e.ts < (p_to at time zone 'UTC')-interval '2 minutes'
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
select coalesce(jsonb_agg(to_jsonb(report) order by clean_classification, source), '[]'::jsonb) into payload
from (
select clean_classification, source,
       count(distinct event_id) filter (where not arrived) intents,
       count(distinct event_id) filter (where arrived) attributed_arrivals
from (
  select clean_classification, props->>'from_surface' as source, event_id, false arrived from intents
  union all
  select intent_class, intent_source, intent_id, true from attributed_arrivals
) measures
group by 1,2
) report;
  perform set_config('enable_nestloop',saved_nestloop,true);

  insert into public.analytics_cache(cache_key,payload,computed_at,cache_kind,producer,producer_version,
    input_identity,expires_at,billable_state,hit_count)
  values(cache_key_value,payload,now(),'memoized_result',producer,cache_version,cache_key_value,
    now()+interval '60 seconds','NOT_BILLABLE',0)
  on conflict (cache_key) do update set
    payload=excluded.payload, computed_at=excluded.computed_at, cache_kind=excluded.cache_kind,
    producer=excluded.producer, producer_version=excluded.producer_version, input_identity=excluded.input_identity,
    expires_at=excluded.expires_at, billable_state=excluded.billable_state, invalidated_at=null,
    invalidation_reason=null, hit_count=0, last_hit_at=null;
  return payload;
end;
$function$;
revoke all on function public.fn_ti_reading_flow_2029(date,date,jsonb) from public, anon, authenticated, service_role;
commit;

