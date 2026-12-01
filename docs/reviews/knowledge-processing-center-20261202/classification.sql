-- P0 reference query (READ ONLY). Classifies every source of one contributor into the five
-- mutually exclusive categories of doc 37 §12.10.5, by media kind. Basis for admin_knowledge_processing_v1.
-- Parameter: :contributor_id (uuid). Credit-only rows are included as label matches and reported separately.
with m as (
  select cu.id, cu.channel, cu.created_at, cu.image_url, cu.text, cu.contributor_id,
    case when cu.image_url is null then case when cu.text ~* 'https?://' then 'link' else 'text' end
         else coalesce(split_part(o.metadata->>'mimetype','/',1),
              case when cu.image_url ~* '\.(mp4|mov)|/video' then 'video'
                   when cu.image_url ~* '\.(ogg|oga|opus)|/audio' then 'audio' else 'image' end) end as kind
  from channel_updates cu
  left join storage.objects o on cu.image_url like 'storage-object:%' and o.id::text = substr(cu.image_url, 16)
  where cu.contributor_id = :'contributor_id'::uuid
     or cu.credit = (select display_name from contributors where id = :'contributor_id'::uuid)
),
r as (
  select m.id,
    array_agg(distinct coalesce(ro.meta->'ext'->'wa_channel_intake'->>'analysis_state', 'structured:'||ro.kind))
      filter (where ro.id is not null) as st,
    count(ro.id) as n_ro,
    count(ro.id) filter (where ro.engine_verified) as n_verified,
    count(ro.id) filter (where ro.engine_verified and ro.promoted_node_id is null) as n_verified_unpromoted
  from m
  left join research_objects ro on ro.source = 'channel_updates'
       and split_part(ro.source_ref, '#', 1) = 'channel_updates:'||m.id
  group by m.id
),
t as (
  select m.id, max(vt.status) as transcript_status
  from m join video_transcripts vt on vt.video_key like 'channel-audio:'||m.id||':%'
  group by m.id
),
c as (
  select m.*, r.st, r.n_ro, r.n_verified, r.n_verified_unpromoted, t.transcript_status,
    case
      when t.transcript_status = 'draft'
        or exists (select 1 from unnest(r.st) s where s ~ '(fail|needs|retry|held|pending)') then '3_partial'
      when t.transcript_status is not null
        or exists (select 1 from unnest(r.st) s where s ~ '^(extracted|structured:)') then '4_output'
      when exists (select 1 from unnest(r.st) s where s ~ 'reviewed') then '2_reviewed_source'
      when r.n_ro = 0 then '1_intake_only'
      else '5_insufficient_record'
    end as category
  from m join r using (id) left join t using (id)
)
select kind, count(*) as total,
  count(*) filter (where category = '1_intake_only') as intake_only,
  count(*) filter (where category = '2_reviewed_source') as reviewed_source,
  count(*) filter (where category = '3_partial') as partial,
  count(*) filter (where category = '4_output') as produced_output,
  count(*) filter (where category = '5_insufficient_record') as insufficient_record,
  sum(n_ro) as research_objects, sum(n_verified) as engine_verified,
  sum(n_verified_unpromoted) as verified_without_node,
  count(*) filter (where contributor_id is null) as credit_only
from c group by rollup (kind) order by kind nulls last;
