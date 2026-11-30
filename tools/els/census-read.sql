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

-- קישור שמור נמדד לפי מזהה או כתובת מדויקת. מזהה בראיה או במטא־נתונים
-- נשאר נתיב קריאה, גם אם נוצרה קשת נפרדת בין שני צמתים אחרים.
with cipher_refs as (
  select id, id::text as ref from public.els_records
  union
  select id, slug from public.els_records where nullif(slug,'') is not null
), routes as (
  select 'nodes.metadata.els_record_id' as route, n.id::text as link_id, e.id as cipher_id
  from public.nodes n left join cipher_refs e on e.ref = n.metadata->>'els_record_id' where n.type = 'els'
  union all
  select 'edges.metadata.els_record', x.id::text, e.id
  from public.edges x left join cipher_refs e on e.ref = x.metadata->>'els_record' where x.relation_type = 'cipher_link'
  union all
  select 'relation_evidence.source', v.id::text, e.id
  from public.relation_evidence v left join public.els_records e on v.source = 'els_record:' || e.id::text where v.relation_type = 'cipher_link'
  union all
  select 'research_contributions.target_id', c.id::text, e.id
  from public.research_contributions c left join cipher_refs e on e.ref = c.target_id::text where c.target_type = 'els'
  union all
  select 'entity_links.target_id', l.id::text, e.id
  from public.entity_links l left join cipher_refs e on e.ref = l.target_id::text where l.target_type in ('els','cipher')
  union all
  select 'contribution_links.target_id', l.id::text, e.id
  from public.contribution_links l left join cipher_refs e on e.ref = l.target_id::text where l.target_type in ('els','cipher')
  union all
  select 'theme_links.ref_id', l.id::text, e.id
  from public.theme_links l left join cipher_refs e on e.ref = l.ref_id::text where l.kind in ('els','cipher')
  union all
  select 'posts.cipher_slug', p.id::text, e.id
  from public.posts p left join public.els_records e on e.slug = p.cipher_slug where nullif(p.cipher_slug,'') is not null
  union all
  select 'positions.variantOf', c.id::text, e.id
  from public.els_records c left join cipher_refs e on e.ref = c.positions->>'variantOf' where nullif(c.positions->>'variantOf','') is not null
  union all
  select 'positions.postUrl', c.id::text, case when p.id is not null then c.id end
  from public.els_records c left join public.posts p on p.link = c.positions->>'postUrl' where nullif(c.positions->>'postUrl','') is not null
), resolved as (
  select route, link_id, case when count(distinct cipher_id) = 1
    then (array_agg(cipher_id) filter (where cipher_id is not null))[1] end as cipher_id
  from routes group by route, link_id
)
select route, count(*) as recorded, count(cipher_id) as exact_links, count(distinct cipher_id) as ciphers
from resolved group by route order by route;

select a.type as from_type, g.relation_type, b.type as to_type, count(*) as links
from public.edges g join public.nodes a on a.id = g.from_node join public.nodes b on b.id = g.to_node
where g.relation_type = 'cipher_link' or a.type = 'els' or b.type = 'els'
group by 1,2,3 order by 1,2,3;

select count(*) filter (where owner_user_id is not null) as cipher_account_owners,
       count(*) filter (where primary_number is not null and cardinality(anchor_numbers) > 0) as ciphers_with_number_indexes,
       count(*) filter (where torah_book is not null) as recorded_books,
       count(*) filter (where torah_section is not null) as recorded_sections
from public.els_records;

-- ערך משותף להתכנסות הוא נקודת התחלה אפשרית למחקר.
select count(*) filter (where details ?| array['cipher','cipher_id','cipher_slug','els_record_id','els_record','cipher_link']) as explicit_cipher_fields,
       count(*) filter (where exists (
         select 1 from public.els_records e where c.value = e.primary_number or c.value = any(e.anchor_numbers)
       )) as convergences_sharing_a_number
from public.convergences c;

rollback;
