-- קריאת מפקד דרך החיבור המורשה. שומרי תוצאה מקומיים בלבד.
begin isolation level repeatable read read only;

select now() as measured_at, visibility, status, source, home_hidden, self_published,
       count(*) as records,
       count(*) filter (where owner_user_id is null) as without_account,
       count(*) filter (where owner_user_id is null and visitor_id is null) as without_identity,
       count(*) filter (where start_index is null) as without_start_index,
       count(*) filter (where corpus_id is null or term_norm is null) as without_corpus_identity,
       count(*) filter (where engine_detail is null) as without_engine_detail
from public.els_records
group by visibility,status,source,home_hidden,self_published;

-- פלט הרשומות קולט tools/els/census.mjs במערכי rows-N.json.
with snapshot as (
  select id,title,search_term,torah_book,torah_section,scope,direction,skip_distance,start_index,term_norm,corpus_id,
         visibility,status,source,created_at,self_published,home_hidden,slug,importance,
         owner_user_id is not null as has_owner, visitor_id is not null as has_visitor,
         nullif(image_url,'') is not null as has_image,
         positions - array['postUrl','postTitle','shapeUrl'] as positions,
         engine_detail
  from public.els_records
), signed as (
  select *,
         md5(jsonb_build_array(search_term,scope,direction,skip_distance,start_index,term_norm,corpus_id,
            positions,engine_detail)::text) as evidence_hash
  from snapshot
)
select coalesce(jsonb_agg(to_jsonb(signed) order by id), '[]'::jsonb) as records
from signed;

select 'visitor_events' as source,event_type,count(*) as events,min(created_at) as first_at,max(created_at) as last_at,
       count(*) filter (where nullif(slug,'') is not null) as has_term
from public.visitor_events where section='els' group by 2
union all
select 'events',event_type,count(*),min(ts),max(ts),count(*) filter (where nullif(props->>'slug','') is not null)
from public.events where surface='els' and event_type in ('search','cross_search') group by 2
union all
select 'search_log','els',count(*),min(created_at),max(created_at),count(*) filter (where nullif(term,'') is not null)
from public.search_log where source='els'
order by 1,2;

select event_type,props->>'operation' as operation,props->>'outcome' as outcome,
       count(*) as events,count(distinct props->>'operation_id') as operations
from public.events where surface='els' and event_type in ('operation_started','operation_finished')
group by 1,2,3 order by 1,2,3;

select capability,outcome,count(*) as requests from public.op_trace_roots
where concat_ws(' ',capability,surface) ~* '(^|[^a-z])(els|cipher|tzofen)([^a-z]|$)'
group by 1,2 order by 1,2;

rollback;
