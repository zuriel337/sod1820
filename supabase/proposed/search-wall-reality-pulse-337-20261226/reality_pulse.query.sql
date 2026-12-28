-- READ ONLY. Two answers that never mix (ZURIEL, 26.12.2026). Nothing here is a function and nothing is created. As a public reader it belongs to reality_stream_law and waits for ZURIEL.
-- $1 = the last day that is read.
--
-- 1. AWAKE: a number that was documented on three different days of an event in ninety, or on two in the last thirty, and in one of them at least the number is the centre.
--    Only the day of the event counts (occurred_at). The day of arrival, import or update is never a day. A gallery on one day is one documentation.
--    A day that is only a part of a written date, and the skip of a cipher, are not numbers of the record: the same rule as src/lib/research/recordNumbers2029.js of the World, which is the owner of the rule.
with pic as (
  select g.id, g.occurred_at d, coalesce(g.wp_gallery_id::text, g.gallery_id::text, g.id::text) gal, n.v, g.primary_value = n.v central, coalesce(n.v = any(x.anchor_numbers), false) anchor,
    coalesce(g.name, '') || E'\n' || coalesce(g.description, '') txt
  from public.gallery_images g left join public.galleries x on x.id = g.gallery_id
  cross join lateral (select distinct v::bigint v from unnest(coalesce(g.all_values, '{}') || g.primary_value) v where v is not null) n
  where g.published = 1 and g.min_tier = 0 and not coalesce(g.curator_hidden, false) and g.source = 'update' and coalesce(g.ocr_meta->>'date_derived', '') <> 'path'   -- a day taken from the upload folder is not the day of an event (reality_stream_law)
    and g.occurred_at > $1::date - 90 and g.occurred_at <= $1::date
), own as (
  select *, regexp_replace(txt, '(^|[^0-9])[0-9]{1,2}[./\\-][0-9]{1,2}[./\\-][0-9]{2,4}(?![0-9])', '\1 ', 'g') no_date,
    regexp_replace(txt, 'דילוג[^0-9]{0,10}[0-9]{1,3}(,[0-9]{3})+|דילוג[^0-9]{0,10}[0-9]{2,6}|/codes/\S+', ' ', 'g') no_skip from pic
), kept as (
  select * from own where v > 9 and v not between 1990 and 2040 and v not between 5770 and 5800
    and (central or replace(txt, ',', '') ~ ('(^|[^0-9])' || v || '([^0-9]|$)'))   -- the centre, or written in the record; a number that is only kept on the picture is a mention
    and (anchor or not (no_date <> txt and txt ~ ('(^|[^0-9])0?' || v || '[./\\-][0-9]{1,2}|[./\\-]0?' || v || '[./\\-]') and no_date !~ ('(^|[^0-9.,])0?' || v || '([^0-9]|$)')))
    and (central or not (no_skip <> txt and replace(txt, ',', '') ~ ('(^|[^0-9])' || v || '([^0-9]|$)') and replace(no_skip, ',', '') !~ ('(^|[^0-9])' || v || '([^0-9]|$)')))
)
select v, count(distinct d) days_90, count(distinct d) filter (where d > $1::date - 30) days_30, count(distinct d) filter (where central) central_days, string_agg(distinct to_char(d, 'MMDD') || case when central then 'c' else '' end, ' ') marks
from kept group by v
having (count(distinct d) >= 3 or count(distinct d) filter (where d > $1::date - 30) >= 2) and bool_or(central)
order by days_30 desc, days_90 desc;

-- 2. AWAKE IN RESEARCH: the same measure of days in findings, published ciphers and gematrias that the engine confirmed. It is shown apart from reality; a third layer joins the days of both, and one day is one day.
-- This query gives findings and ciphers. The confirmed gematrias of public messages are read by src/lib/palacePulse337 (text) and fn_method_value (engine), on their first day, without what is already a finding.
-- Nothing of a closed community is read, and a cipher whose number is only its skip gives no day.
-- A finding is counted on its first day, whoever repeats it (key of fn_research_finding_records_v1); several findings of one message about one number are one source;
-- an expression that was approved into the collection ('words') is a finding on the day it was approved, unless the same expression and value was a finding before;
-- a cipher is its corpus, term, skip and place, also when it was saved twice. Undated roots (rivers, topics, the tree) give depth and never a day.
with f as (
  select x.source, x.k, x.research, case x.source when 'research' then r.value when 'words' then case when split_part(x.k, '=', 2) ~ '^[0-9]{1,7}$' then split_part(x.k, '=', 2)::int end else case when c.gematria_claim->>'value' ~ '^[0-9]{1,7}$' then (c.gematria_claim->>'value')::int end end v,
    case x.source when 'research' then split_part(coalesce(r.source_ref, 'research:' || r.id), '#', 1) when 'words' then x.rid else 'contributions:' || c.id end src, coalesce(cu.created_at, x.at)::date d
  from public.fn_research_finding_records_v1(null) x
  left join public.research_objects r on x.source = 'research' and x.rid = 'research:' || r.id
  left join public.research_contributions c on x.source = 'contributions' and x.rid = 'contributions:' || c.id
  left join public.channel_updates cu on x.source = 'research' and split_part(r.source_ref, '#', 1) = 'channel_updates:' || cu.id::text
  where x.here and x.calc and x.source in ('research', 'contributions', 'words') and coalesce(cu.channel, '') not in ('blaze-888', 'ki-la-hamelucha-gematria', 'sfot-vheker')
), first_time as (
  select distinct on (v, k) v, k, src, d, bool_or(research) over (partition by v, k) research from f where v is not null order by v, k, d, src
), u as (
  select v, src unit, min(d) d, 'f' kind, bool_or(research) approved from first_time group by v, src
  union all
  select e.primary_number, concat_ws(':', 'cipher', e.corpus_id, e.term_norm, e.skip_distance::text, e.start_index::text), min(coalesce(e.library_published_at, e.created_at))::date, 'c', false
  from public.els_records e where e.status = 'published' and e.visibility = 'public' and e.primary_number is not null and e.primary_number <> abs(e.skip_distance) group by e.primary_number, e.corpus_id, e.term_norm, e.skip_distance, e.start_index
)
select v, count(distinct d) filter (where d > $1::date - 90) days_90, count(distinct d) filter (where d > $1::date - 30) days_30, count(distinct d) all_days, min(d) first_day
from u where d <= $1::date and v > 9 and v not between 1990 and 2040 and v not between 5770 and 5800
group by v having count(distinct d) filter (where d > $1::date - 90) >= 3 or count(distinct d) filter (where d > $1::date - 30) >= 2
order by (count(*) filter (where d > $1::date - 30) > 0) desc, days_90 desc;
