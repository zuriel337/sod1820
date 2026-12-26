-- READ ONLY, the definition of the reality pulse with every event and source counted once. This is the query behind the snapshot of 26.12.2026 in the preview; it is not a function and creates nothing.
-- As a public reader it belongs to reality_stream_law and waits for ZURIEL. $1 = the last day that is read.
-- What is one: a gallery on one day (its pictures are one documentation) · a finding on its first day, whoever repeats it (key of fn_research_finding_records_v1) · several findings of one
-- message about one number are one source · a cipher is its corpus, term, skip and place, also when it was saved twice. Undated roots (rivers, topics, the tree) give depth and never a day.
with f as (
  select x.source, x.k, x.research, case x.source when 'research' then r.value else case when c.gematria_claim->>'value' ~ '^[0-9]{1,7}$' then (c.gematria_claim->>'value')::int end end v,
    case x.source when 'research' then split_part(coalesce(r.source_ref, 'research:' || r.id), '#', 1) else 'contributions:' || c.id end src, coalesce(cu.created_at, x.at)::date d
  from public.fn_research_finding_records_v1(null) x
  left join public.research_objects r on x.source = 'research' and x.rid = 'research:' || r.id
  left join public.research_contributions c on x.source = 'contributions' and x.rid = 'contributions:' || c.id
  left join public.channel_updates cu on x.source = 'research' and split_part(r.source_ref, '#', 1) = 'channel_updates:' || cu.id::text
  where x.here and x.calc and x.source in ('research', 'contributions')
), first_time as (
  select distinct on (v, k) v, k, src, d, bool_or(research) over (partition by v, k) research from f where v is not null order by v, k, d, src
), u as (
  select v, src unit, min(d) d, 'f' kind, bool_or(research) approved from first_time group by v, src
  union all
  select g.primary_value, 'gallery:' || coalesce(g.wp_gallery_id::text, g.gallery_id::text, g.id::text) || ':' || coalesce(g.occurred_at, g.stream_at::date), coalesce(g.occurred_at, g.stream_at::date), 'd', false
  from public.gallery_images g where g.published = 1 and g.min_tier = 0 and not coalesce(g.curator_hidden, false) and g.primary_value is not null and coalesce(g.occurred_at, g.stream_at::date) is not null group by 1, 2, 3
  union all
  select e.primary_number, concat_ws(':', 'cipher', e.corpus_id, e.term_norm, e.skip_distance::text, e.start_index::text), min(coalesce(e.library_published_at, e.created_at))::date, 'c', false
  from public.els_records e where e.status = 'published' and e.visibility = 'public' and e.primary_number is not null group by e.primary_number, e.corpus_id, e.term_norm, e.skip_distance, e.start_index
)
select v, count(distinct d) filter (where d > $1::date - 90) days_90, count(distinct d) filter (where d > $1::date - 30) days_30, count(distinct d) all_days, min(d) first_day
from u where d <= $1::date and v > 9 and v not between 1990 and 2040 and v not between 5770 and 5800
group by v having count(distinct d) filter (where d > $1::date - 90) >= 3 or count(distinct d) filter (where d > $1::date - 30) >= 2
order by (count(*) filter (where d > $1::date - 30) > 0) desc, days_90 desc;
