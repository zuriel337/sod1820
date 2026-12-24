-- PROPOSAL ONLY. NOT APPLIED. Needs ZURIEL's explicit approval for this exact file and SHA (CLAUDE.md 0.4). Task 337, 24.12.2026.
-- Depends on package 20A: file 01 (fn_research_open_findings_v1, THE one eligibility rule) and file 03 (research_findings_v1): same identity (fn_research_claim_uid), same eligibility, same states.
-- 24.12.2026 (ZURIEL: use 20A's canonical identity and the shared eligibility core; no competing identity): the research rows now come from
--   fn_research_open_findings_v1() and no eligibility condition is copied here. Approval is per evidence: bool_or over an identity never approves a pending evidence
--   in the client; the item carries each evidence's own state (the item carries research_n of records_n: a client says "approved" only when they are equal, "partial" otherwise).
-- research_findings_list_v1(p_number, p_limit, p_after): the LIST behind the totals of research_findings_v1('number', n).
--   One row per finding. A finding is one identity wherever it appears; a message that holds several findings is evidence of each, and a finding that
--   appears in several messages is one row that keeps every message as evidence (the message id is evidence, never the identity).
--   Shown: public, source open to a visitor (the rule of research_findings_v1), not person-only, not private. NOT required: research approval, a place in the tree.
--   Four separate states per row: calc (verified by the engine), research (approved or canonical), tree (a place in the one tree), published (shown as published).
--   A candidate with an open source is listed with research=false. "Not yet processed" is not "private": privacy is the scope and the source, never the state.
--   Name and link of a researcher only when the profile is public; otherwise no name (the free text of a row is never used as a name).
--   Reads only. Adds no table, store, counter or write path. community_tree_hints_by_number and the manual hints are untouched; a hinted message that is
--   evidence of a finding is flagged "hinted" so a client shows it once.
-- The eligibility block that used to be copied here is gone: the list and the count read the same function, so they cannot disagree.
begin;
do $gate$ begin
  if to_regprocedure('public.research_findings_v1(text,text)') is null then raise exception 'research_findings_v1 is missing: package 20A first'; end if;
  if to_regprocedure('public.fn_research_open_findings_v1()') is null then raise exception 'fn_research_open_findings_v1 is missing: package 20A file 01 first'; end if;
  if to_regprocedure('public.research_findings_list_v1(integer,integer,text)') is not null then raise exception 'research_findings_list_v1 already exists'; end if;
end $gate$;

create function public.research_findings_list_v1(p_number integer, p_limit integer default 12, p_after text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
#variable_conflict use_column
declare
  v_number int := p_number;
  v_limit int := least(greatest(coalesce(p_limit, 12), 1), 40);
  v_at timestamptz;
  v_kk text;
  v_out jsonb;
begin
  if v_number is null or v_number < 1 then return null; end if;
  if p_after is not null then
    if p_after !~ '^[0-9T:.+ -]{10,40}\|[0-9a-f]{32}$' then return null; end if;
    v_at := split_part(p_after, '|', 1)::timestamptz; v_kk := split_part(p_after, '|', 2);
  end if;

  with pubw as (
    select c.id, c.slug, c.display_name, c.wa_names from public.contributors c
     where c.active and c.merged_into is null and not coalesce(c.locked, false) and not coalesce(c.building, false)
       and coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
  ), names as (
    select p.id, lower(btrim(x)) as nm from pubw p, lateral unnest(array[p.display_name, 'contributor:' || p.slug] || coalesce(p.wa_names, '{}')) x where nullif(btrim(x), '') is not null
  ), uq as (
    select nm, (array_agg(id))[1] as cid from names group by nm having count(distinct id) = 1
  ), co as materialized (
    select r.id, r.created_at, coalesce(author.id, uq.cid) as cid, coalesce(r.body, r.title) as body,
           case when nullif(btrim(r.gematria_claim->>'phrase'), '') is not null and r.gematria_claim->>'value' ~ '^[0-9]+$'
             then (r.gematria_claim->>'phrase') || '=' || (r.gematria_claim->>'value') end as pair,
           coalesce(r.gematria_claim->>'claim', '') as claim, coalesce(r.gematria_claim->>'claim', '') || ' ' || coalesce(r.gematria_claim->>'value', '') as digits,
           'true' in (r.gematria_claim->>'verified', r.gematria_claim->>'engine_verified') as calc,
           r.status = 'approved' and r.research_state = 'validated' as research, r.graph_node_id as node
      from public.research_contributions r
      left join pubw author on author.id = r.author_contributor_id
      left join uq on r.author_contributor_id is null and r.author_user_id is null and uq.nm = lower(btrim(r.author_name))
     where r.deleted_at is null and r.thread_hidden_at is null and r.parent_id is null and r.status in ('approved', 'published')
       and r.intent in ('gematria', 'חידוש', 'תצפית', 'interpretation')
       and r.origin in ('whatsapp_group', 'beit_midrash', 'number', 'els', 'community', 'forum')
       and (r.gematria_claim->>'value' = v_number::text or (r.target_type = 'number' and r.target_id = v_number::text))
  ), parts as materialized (
    select co.id, seg.ord, public.fn_research_claim_uid(seg.t) as phrase, public.fn_research_claim_uid(seg.t || '=' || n.m[1]) as k
      from co cross join lateral (
        select x.ord, btrim(regexp_replace(regexp_replace(x.t, '[^א-ת ]', '', 'g'), ' +', ' ', 'g')) as t
          from unnest(regexp_split_to_array(co.claim, '[=×xX*+()\[\]{}<>,;./\\\n–—-]')) with ordinality x(t, ord)) seg
        cross join lateral regexp_matches(co.digits, '(\d+)', 'g') n(m)
     where char_length(replace(seg.t, ' ', '')) >= 2 and co.pair is null
  ), ro as materialized (
    select r.id, r.created_at, r.statement, r.kind, r.value, r.engine_verified, r.status, r.promoted_node_id, r.engine_detail,
           nullif(btrim(r.engine_detail->>'claimed_expression'), '') as expression,
           coalesce(r.meta #>> '{governance,published}', '') = 'true' as published,
           coalesce(owner.id, uq.cid) as cid,
           case when cu.id is not null then jsonb_build_object('kind', 'channel_updates', 'id', cu.id, 'channel', cu.channel, 'at', cu.created_at)
                when post.id is not null then jsonb_build_object('kind', 'posts', 'id', post.id, 'slug', post.slug, 'title', post.title)
                else jsonb_build_object('kind', 'gallery_images', 'id', image.id) end as src,
           case when cu.id is not null and (cu.image_url is not null or cu.thumb_url is not null) then jsonb_build_object('image', cu.image_url, 'thumb', cu.thumb_url)
                when image.id is not null then jsonb_build_object('image', image.image_url) end as media
      from public.fn_research_open_findings_v1() r   -- the ONE eligibility rule (package 20A); what is below only describes where a row came from
      left join public.channel_updates cu on split_part(coalesce(r.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
      left join public.posts post on split_part(coalesce(r.source_ref, ''), '#', 1) = 'posts:' || post.id::text
      left join public.gallery_images image on split_part(coalesce(r.source_ref, ''), '#', 1) = 'gallery_images:' || image.id::text
      left join pubw owner on owner.id = cu.contributor_id
      left join uq on cu.contributor_id is null and uq.nm = lower(btrim(r.contributor))
     where (cu.id is not null or post.id is not null or image.id is not null)
       and (r.value = v_number or public.fn_research_claim_uid(r.engine_detail->>'claimed_expression') in (select phrase from parts))
  ), gw as materialized (
    select g.id, g.phrase, g.created_at, g.node_id, uq.cid, substring(g.notes from '^קודם מממצא-וואטסאפ \(([0-9a-f-]{36})\)') as contribution
      from public.gematria_words g
      join uq on uq.nm = lower(btrim(regexp_replace(coalesce(g.source, ''), '^(contribution|wizard):', '')))
     where g.is_verified and g.is_published and not coalesce(g.is_encrypted, false) and lower(btrim(g.source)) <> 'sod1820'
       and (v_number = any(g.all_values) or public.fn_research_claim_uid(g.phrase) in (select phrase from parts))
  ), base as materialized (
    select 'research'::text as source, 'research:' || ro.id as rid, null::text as contribution, ro.created_at as at, ro.cid,
           coalesce(nullif(public.fn_research_claim_uid(case when ro.expression is not null and ro.value is not null
             then ro.expression || '=' || ro.value else ro.statement end), ''), 'row:' || ro.id) as k,
           ro.kind = 'relation' as relation, coalesce(ro.engine_verified, false) as calc, ro.status in ('approved', 'canonical') as research,
           ro.promoted_node_id as node, ro.published as promo, ro.value is not distinct from v_number as here,
           jsonb_build_object('text', left(coalesce(case when ro.expression is not null and ro.value is not null then ro.expression || ' = ' || ro.value end, ro.statement), 600),
             'value', ro.value, 'method', coalesce(ro.engine_detail->>'method', ro.engine_detail->>'claimed_method'), 'src', ro.src, 'media', ro.media, 'prio', 1) as rep
      from ro
    union all
    select 'words', 'words:' || gw.id, gw.contribution, gw.created_at, gw.cid, coalesce(nullif(public.fn_research_claim_uid(gw.phrase || '=' || mv.value), ''), 'row:' || gw.id),
           false, true, true, gw.node_id, true, mv.value = v_number,
           jsonb_build_object('text', gw.phrase || ' = ' || mv.value, 'value', mv.value, 'method', null, 'src', jsonb_build_object('kind', 'words', 'id', gw.id), 'media', null, 'prio', 2)
      from gw cross join lateral public.gematria_word_method_value_v1(gw.id, null) mv
  ), known as (
    select co.id, b.k from co join base b on b.contribution = co.id::text
    union
    select p.id, b.k from parts p join base b on b.k = p.k
     where not exists (select 1 from (select q.ord, bool_or(q.k in (select k from base)) as ok from parts q where q.id = p.id group by q.ord) o where not o.ok)
  ), records as (
    select source, rid, at, cid, k, relation, calc, research, node, promo, here, rep, null::uuid as co_id from base
    union all
    select 'ciphers', 'ciphers:' || c.id, c.created_at, uq.cid,
           case when c.corpus_id is not null and c.term_norm is not null and c.start_index is not null
             then concat_ws(':', 'cipher', c.corpus_id, c.term_norm, c.skip_distance, c.start_index) else 'cipher-row:' || c.id end,
           false, c.start_index is not null, false, null, true, true,
           jsonb_build_object('text', left(coalesce(c.term_norm, ''), 120), 'value', v_number, 'method', null, 'src', jsonb_build_object('kind', 'ciphers', 'id', c.id), 'media', null, 'prio', 4), null::uuid
      from public.els_records c left join uq on uq.nm = lower(btrim(c.author_name))
     where c.status = 'published' and c.visibility = 'public' and c.created_at <= now()
       and (c.primary_number = v_number or v_number = any(c.anchor_numbers))
    union all
    select 'contributions', 'contributions:' || co.id, co.created_at, co.cid,
           coalesce(known.k, nullif(public.fn_research_claim_uid(coalesce(co.pair, one.pair, co.body)), ''), 'row:' || co.id),
           false, co.calc, co.research, co.node, true, known.k is null,
           jsonb_build_object('text', left(coalesce(co.body, ''), 600), 'value', v_number, 'method', null, 'src', jsonb_build_object('kind', 'contribution', 'id', co.id), 'media', null, 'prio', 3), co.id
      from co left join known on known.id = co.id
      left join lateral (select case when count(*) = 1 then min(p.k) end as pair from parts p where p.id = co.id) one on true
  ), evid as (   -- every message the finding rests on: its own record, or the message it became a finding from
    select k, co_id as id from records where co_id is not null
    union
    select known.k, known.id from known
  ), findings as materialized (
    select k, md5(k) as kk, min(at) as at, array_agg(distinct source) as sources, array_agg(distinct cid) filter (where cid is not null) as cids,
           bool_or(calc) as calc, bool_or(research) as research, count(*) filter (where research) as research_n, count(*) filter (where source in ('research', 'words') or research) as records_n,   -- records_n counts only evidences that go through a research decision: a research object, a phrase, a contribution that was approved. A cipher or a contribution nobody put to a decision is shown as evidence but never makes a finding "partial" (package 20A, 24.12.2026)
 array_agg(distinct node) filter (where node is not null) as nodes, bool_or(promo) as promo, bool_or(here) as here,
           (array_agg(rep order by (rep->>'prio')::int, at desc))[1] as rep,
           (array_agg(rep->'media' order by (rep->>'prio')::int) filter (where jsonb_typeof(rep->'media') = 'object'))[1] as media
      from records group by k
  ), selected as materialized (
    select f.*, coalesce((select array_agg(e.id order by e.id) from evid e where e.k = f.k), '{}') as evidence
      from findings f where f.here and (v_at is null or (f.at, f.kk) < (v_at, v_kk))
     order by f.at desc, f.kk desc limit v_limit + 1
  ), page as (
    select s.*, row_number() over (order by s.at desc, s.kk desc) as rn from selected s
  )
  select jsonb_build_object(
    'version', 1, 'number', v_number,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'key', p.kk, 'text', p.rep->>'text', 'value', p.rep->'value', 'method', p.rep->'method', 'source', p.rep->'src', 'media', coalesce(p.media, 'null'::jsonb),
        'calc', p.calc, 'research', p.research, 'research_n', p.research_n, 'records_n', p.records_n, 'published', p.promo, 'tree', to_jsonb(p.nodes[1]), 'sources', to_jsonb(p.sources), 'at', p.at,
        'researchers', coalesce((select jsonb_agg(jsonb_build_object('slug', w.slug, 'name', w.display_name) order by w.slug) from pubw w where w.id = any(p.cids)), '[]'::jsonb),
        'evidence', to_jsonb(p.evidence),
        'hinted', exists (select 1 from public.community_tree_hints h where h.contribution_id = any(p.evidence))) order by p.rn) from page p where p.rn <= v_limit), '[]'::jsonb),
    'next', (select (p.at::text || '|' || p.kk) from page p where p.rn = v_limit and exists (select 1 from page q where q.rn = v_limit + 1)))
  into v_out;
  return v_out;
end
$function$;

revoke all on function public.research_findings_list_v1(integer, integer, text) from public;
grant execute on function public.research_findings_list_v1(integer, integer, text) to anon, authenticated;
commit;
