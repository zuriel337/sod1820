-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4).
-- Package 20A, file 3: two public readers shared by the community, the Home, the world, the number pages and the researcher pages.
-- NEW PERMISSION: both are executable by anon and authenticated. They return aggregates only, plus the name and link of researchers whose
-- profile is already public. No table, event, measurement, schedule or write path is added; the memo row is the existing analytics_cache.
--
-- research_findings_v1(p_scope, p_ref): the ONE count of researchers' findings from every source.
--   One finding = one identity. The same expression with the same value, or the same statement (fn_research_claim_uid, the live intake
--   identity), found in several sources is counted once and keeps every source and every researcher who brought it. A contribution whose
--   expressions became findings of their own (promoted to the corpus) is evidence of those findings, not one more finding.
--   Every cut (researcher today; source, period or topic when approved) is a filter on that one list in "selected". There is no second counter.
--   Five separate questions, the community gateway's own ids: intake, calc, research, tree, promo. Each is counted from its own recorded evidence;
--   none implies another and they are never added together. Missing evidence is not evidence.
--   Private, person-only, hidden, encrypted, unapproved-expression and deleted material never enters, in any scope.
-- community_rhythm_v1(p_after): approved public messages after a day, by weekday and hour, by day and by thread. Counts only.
begin;
do $gate$ begin
  if to_regprocedure('public.research_findings_v1(text,text)') is not null or to_regprocedure('public.community_rhythm_v1(date)') is not null then
    raise exception 'shared readers already exist';
  end if;
  if md5(pg_get_functiondef('public.fn_research_claim_uid(text)'::regprocedure)) <> '6ecbb5058921550fa9b1adcdac1305f7'
     or md5(pg_get_functiondef('public.gematria_word_method_value_v1(uuid,text)'::regprocedure)) <> 'c57dd5e86d118efcd4eed50b2b5ad2d3'
     or md5(pg_get_functiondef('public.gematria_public_word_eligible(uuid)'::regprocedure)) <> '37daef8c3d317d509cdfd1afad87d12f' then
    raise exception 'drift: an identity, value or eligibility owner changed since 24.12.2026';
  end if;
end $gate$;

create function public.research_findings_v1(p_scope text default 'all', p_ref text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
#variable_conflict use_column
declare
  v_number int;
  v_cid uuid;
  v_key text;
  v_sig text;
  v_out jsonb;
  v_day date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if p_scope = 'number' then
    if p_ref is null or p_ref !~ '^[1-9][0-9]{0,9}$' or p_ref::bigint > 2147483647 then return null; end if;
    v_number := p_ref::int;
  elsif p_scope = 'researcher' then
    select c.id into v_cid from public.contributors c
     where c.slug = p_ref and c.active and c.merged_into is null and not coalesce(c.locked, false) and not coalesce(c.building, false)
       and coalesce(c.dossier_settings->>'visibility', 'public') = 'public';
    if v_cid is null then return null; end if;   -- an unknown and a private profile answer the same
  elsif p_scope is distinct from 'all' or p_ref is not null then
    return null;
  end if;

  -- The memo (existing analytics_cache, 10 minutes) serves 'all' and 'researcher'. A number reads few rows and is not stored. The signature is the
  -- list of public profiles: a profile that turns private or changes its name stops the stored answer at once.
  if v_number is null then
    v_key := 'research_findings_v1:' || p_scope || ':' || coalesce(v_cid::text, '');
    select md5(coalesce(string_agg(concat_ws(',', c.id, c.slug, c.display_name, c.wa_names::text), ';' order by c.id), '')) into v_sig
      from public.contributors c
     where c.active and c.merged_into is null and not coalesce(c.locked, false) and not coalesce(c.building, false)
       and coalesce(c.dossier_settings->>'visibility', 'public') = 'public';
    v_sig := v_sig || v_day::text;
    v_out := public.analytics_cache_get_v1(v_key, 'research_findings_v1');
    if v_out is not null and v_out->>'_sig' = v_sig then return v_out - '_sig'; end if;
    perform pg_advisory_xact_lock(hashtextextended(v_key, 1820));
    v_out := public.analytics_cache_get_v1(v_key, 'research_findings_v1');
    if v_out is not null and v_out->>'_sig' = v_sig then return v_out - '_sig'; end if;
  end if;

  with pubw as (   -- public profiles and unique names: the same rule as discovery_center_feed_v1 and discovery_center_stats_v1
    select c.id, c.slug, c.display_name, c.wa_names from public.contributors c
     where c.active and c.merged_into is null and not coalesce(c.locked, false) and not coalesce(c.building, false)
       and coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
  ), names as (
    select p.id, lower(btrim(x)) as nm from pubw p, lateral unnest(array[p.display_name, 'contributor:' || p.slug] || coalesce(p.wa_names, '{}')) x where nullif(btrim(x), '') is not null
  ), uq as (
    select nm, (array_agg(id))[1] as cid from names group by nm having count(distinct id) = 1
  ), co as materialized (
    -- A finding written as a contribution. Comments, replies and the automatic mirror of posts are discussion or source, not findings.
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
       and (v_number is null or r.gematria_claim->>'value' = v_number::text or (r.target_type = 'number' and r.target_id = v_number::text))
  ), parts as materialized (   -- "א = ב = 358" states א=358 and ב=358: the same split as promote_finding_to_dict, kept only for expressions with a number in the claim
    select co.id, seg.ord, public.fn_research_claim_uid(seg.t) as phrase, public.fn_research_claim_uid(seg.t || '=' || n.m[1]) as k
      from co cross join lateral (
        select x.ord, btrim(regexp_replace(regexp_replace(x.t, '[^א-ת ]', '', 'g'), ' +', ' ', 'g')) as t
          from unnest(regexp_split_to_array(co.claim, '[=×xX*+()\[\]{}<>,;./\\\n–—-]')) with ordinality x(t, ord)) seg
        cross join lateral regexp_matches(co.digits, '(\d+)', 'g') n(m)
     where char_length(replace(seg.t, ' ', '')) >= 2 and co.pair is null
  ), ro as materialized (
    select r.id, r.created_at, r.statement, r.kind, r.value, r.engine_verified, r.status, r.promoted_node_id,
           nullif(btrim(r.engine_detail->>'claimed_expression'), '') as expression,
           coalesce(r.meta #>> '{governance,published}', '') = 'true' as published,
           coalesce(owner.id, uq.cid) as cid
      from public.research_objects r
      -- A finding is counted only while a visitor may open its source: the read rule of channel_updates (cu_public_read), and for a post or an image
      -- the rule of discovery_center_feed_v1. A private, switched-off, expired or unknown source counts for no researcher and in no total.
      left join public.channel_updates cu on split_part(coalesce(r.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
       and cu.status = 'live' and (cu.expires_at is null or cu.expires_at > now())
      left join public.posts post on split_part(coalesce(r.source_ref, ''), '#', 1) = 'posts:' || post.id::text and nullif(btrim(post.slug), '') is not null
       and not coalesce(post.home_hidden, false) and not coalesce(post.tags, '{}') && array['טיוטה', 'פורום'] and coalesce(lower(post.source), '') not in ('gpt-draft', 'web') and post.date <= now()
      left join public.gallery_images image on split_part(coalesce(r.source_ref, ''), '#', 1) = 'gallery_images:' || image.id::text and image.wp_gallery_id is not null
       and image.published::text in ('1', 'true') and image.min_tier = 0 and not coalesce(image.curator_hidden, false)
      left join pubw owner on owner.id = cu.contributor_id
      left join uq on cu.contributor_id is null and uq.nm = lower(btrim(r.contributor))
     where r.privacy_scope = 'public' and r.status in ('approved', 'canonical', 'candidate')
       and coalesce(r.meta #>> '{ext,personal_scope,scope}', '') <> 'person_only'
       and (cu.id is not null or post.id is not null or image.id is not null)
       and (v_number is null or r.value = v_number
         or public.fn_research_claim_uid(r.engine_detail->>'claimed_expression') in (select phrase from parts))   -- the other numbers of a message that has several
  ), gw as materialized (   -- expressions a named researcher brought; filtered by name before the eligibility function
    select g.id, g.phrase, g.created_at, g.node_id, uq.cid, substring(g.notes from '^קודם מממצא-וואטסאפ \(([0-9a-f-]{36})\)') as contribution
      from public.gematria_words g   -- the three ways an administrator admits a researcher's expression: from a contribution, the wizard, the researcher page
      join uq on uq.nm = lower(btrim(regexp_replace(coalesce(g.source, ''), '^(contribution|wizard):', '')))
     where g.is_verified and g.is_published and not coalesce(g.is_encrypted, false) and lower(btrim(g.source)) <> 'sod1820'
       and (v_number is null or v_number = any(g.all_values) or public.fn_research_claim_uid(g.phrase) in (select phrase from parts))   -- a cheap prefilter
  ), base as materialized (
    select 'research'::text as source, 'research:' || ro.id as rid, null::text as contribution, ro.created_at as at, ro.cid,
           coalesce(nullif(public.fn_research_claim_uid(case when ro.expression is not null and ro.value is not null
             then ro.expression || '=' || ro.value else ro.statement end), ''), 'row:' || ro.id) as k,
           ro.kind = 'relation' as relation, coalesce(ro.engine_verified, false) as calc, ro.status in ('approved', 'canonical') as research,
           ro.promoted_node_id as node, ro.published as promo, v_number is null or ro.value is not distinct from v_number as here
      from ro
    union all
    -- An approved expression: the engine writes its values on every save, is_verified is ZURIEL's approval (word_approval_required_law).
    select 'words', 'words:' || gw.id, gw.contribution, gw.created_at, gw.cid, coalesce(nullif(public.fn_research_claim_uid(gw.phrase || '=' || mv.value), ''), 'row:' || gw.id),
           false, true, true, gw.node_id, true, v_number is null or mv.value = v_number
      from gw cross join lateral public.gematria_word_method_value_v1(gw.id, null) mv
  ), known as (   -- the findings a contribution already became: by the recorded link, or because every one of its expressions is a finding
    select co.id, b.k from co join base b on b.contribution = co.id::text
    union
    select p.id, b.k from parts p join base b on b.k = p.k
     where not exists (select 1 from (select q.ord, bool_or(q.k in (select k from base)) as ok from parts q where q.id = p.id group by q.ord) o where not o.ok)
  ), records as (
    select source, rid, at, cid, k, relation, calc, research, node, promo, here from base
    union all
    -- A library cipher. Its publication by its writer is not a research approval, so no such approval is claimed here.
    select 'ciphers', 'ciphers:' || c.id, c.created_at, uq.cid,
           case when c.corpus_id is not null and c.term_norm is not null and c.start_index is not null
             then concat_ws(':', 'cipher', c.corpus_id, c.term_norm, c.skip_distance, c.start_index) else 'cipher-row:' || c.id end,
           false, c.start_index is not null, false, null, true, true
      from public.els_records c left join uq on uq.nm = lower(btrim(c.author_name))
     where c.status = 'published' and c.visibility = 'public' and c.created_at <= now()
       and (v_number is null or c.primary_number = v_number or v_number = any(c.anchor_numbers))
    union all
    select 'contributions', 'contributions:' || co.id, co.created_at, co.cid,
           coalesce(known.k, nullif(public.fn_research_claim_uid(coalesce(co.pair, one.pair, co.body)), ''), 'row:' || co.id),
           false, co.calc, co.research, co.node, true, known.k is null
      from co left join known on known.id = co.id
      left join lateral (select case when count(*) = 1 then min(p.k) end as pair from parts p where p.id = co.id) one on true
  ), findings as materialized (
    select k, min(at) as at, array_agg(distinct source) as sources, array_agg(distinct cid) filter (where cid is not null) as cids,
           bool_or(relation) as relation, bool_or(calc) as calc, bool_or(research) as research, array_agg(distinct node) filter (where node is not null) as nodes, bool_or(promo) as promo, bool_or(here) as here
      from records group by k
  ), selected as materialized (   -- the only place a cut is made; "nodes" are the finding's places in the one tree, for a future cut by topic
    select * from findings where here and (v_cid is null or v_cid = any(cids))
  )
  select jsonb_build_object(
    'version', 1, 'scope', p_scope, 'ref', p_ref, 'generated_at', now(),
    'records', (select count(distinct r.rid) from records r join selected using (k)),
    'findings', count(*),
    'stages', jsonb_build_object('intake', count(*), 'calc', count(*) filter (where calc), 'research', count(*) filter (where research),
      'tree', count(*) filter (where nodes is not null), 'promo', count(*) filter (where promo)),
    'awaiting_research', count(*) filter (where not research and 'research' = any(sources)),
    'no_review', count(*) filter (where not research and not 'research' = any(sources)),   -- a cipher or a contribution with no research decision recorded
    'relations', count(*) filter (where relation and research),
    'in_several_sources', count(*) filter (where cardinality(sources) > 1),
    'sources', jsonb_build_object('research', count(*) filter (where 'research' = any(sources)), 'words', count(*) filter (where 'words' = any(sources)),
      'ciphers', count(*) filter (where 'ciphers' = any(sources)), 'contributions', count(*) filter (where 'contributions' = any(sources))),
    'added', jsonb_build_object('day', count(*) filter (where at >= v_day::timestamp at time zone 'Asia/Jerusalem'),
      'week', count(*) filter (where at >= (v_day - extract(dow from v_day)::int)::timestamp at time zone 'Asia/Jerusalem'),
      'month', count(*) filter (where at >= date_trunc('month', v_day::timestamp) at time zone 'Asia/Jerusalem')),
    'latest_at', max(at)
  ) || case when p_scope <> 'all' then '{}'::jsonb else jsonb_build_object(
    'credited', count(*) filter (where cids is not null),
    'researchers', coalesce((select jsonb_agg(jsonb_build_object('slug', w.slug, 'name', w.display_name, 'findings', w.n, 'research', w.r, 'promo', w.p) order by w.n desc, w.slug)
      from (select p.slug, p.display_name, count(*) as n, count(*) filter (where f.research) as r, count(*) filter (where f.promo) as p
              from selected f cross join lateral unnest(f.cids) c join pubw p on p.id = c group by p.id, p.slug, p.display_name) w), '[]'::jsonb),
    'documents', (select count(distinct g.image_url) from public.gallery_images g where g.published = 1 and coalesce(g.min_tier, 0) = 0 and not coalesce(g.curator_hidden, false)),
    'topics', (select count(*) from public.topic_cards_public)) end
  into v_out from selected;

  if v_number is null then
    insert into public.analytics_cache(cache_key, payload, computed_at, cache_kind, producer, producer_version, input_identity, expires_at, billable_state)
    values (v_key, v_out || jsonb_build_object('_sig', v_sig), now(), 'memoized_result', 'research_findings_v1',
            public.analytics_cache_producer_version_v1('research_findings_v1'), v_key, now() + interval '10 minutes', 'NOT_BILLABLE')
    on conflict (cache_key) do update set payload = excluded.payload, computed_at = excluded.computed_at, producer = excluded.producer,
      producer_version = excluded.producer_version, input_identity = excluded.input_identity, expires_at = excluded.expires_at,
      cache_kind = excluded.cache_kind, invalidated_at = null, invalidation_reason = null;
  end if;
  return v_out;
end
$function$;

create function public.community_rhythm_v1(p_after date)
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
  -- The live continuation of the frozen library snapshot: whole days after p_after, up to yesterday (Asia/Jerusalem), so no day is ever counted half.
  with recursive days as (
    select r.id, r.parent_id, (r.created_at at time zone 'Asia/Jerusalem') as t
      from public.research_contributions r
     where r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null
       and r.created_at >= (p_after + 1)::timestamp at time zone 'Asia/Jerusalem'
       and r.created_at < (now() at time zone 'Asia/Jerusalem')::date::timestamp at time zone 'Asia/Jerusalem'
  ), tree as (   -- a reply to a reply belongs to the same thread
    select d.id as root, d.id, 0 as depth from days d where d.parent_id is null
    union all
    select tree.root, c.id, tree.depth + 1 from tree join public.research_contributions c on c.parent_id = tree.id
     where c.status = 'approved' and c.deleted_at is null and tree.depth < 20
  ), threads as (
    select d.t::date as day, d.t, d.id, n.replies from days d join (select root, count(*) - 1 as replies from tree group by root) n on n.root = d.id
  )
  select case when p_after is null or p_after < (now() at time zone 'Asia/Jerusalem')::date - 400 or p_after >= (now() at time zone 'Asia/Jerusalem')::date then null
    else jsonb_build_object('version', 1, 'after', p_after, 'through', (now() at time zone 'Asia/Jerusalem')::date - 1,
      'total', (select count(*) from days),
      'hours', (select jsonb_agg(h.line order by h.dow) from (select w.dow, jsonb_agg(coalesce(n.n, 0) order by x.hour) as line
         from generate_series(0, 6) w(dow) cross join generate_series(0, 23) x(hour)
         left join (select extract(dow from t)::int as dow, extract(hour from t)::int as hour, count(*) as n from days group by 1, 2) n on n.dow = w.dow and n.hour = x.hour
         group by w.dow) h),
      'cal', coalesce((select jsonb_object_agg(c.day, c.n) from (select t::date as day, count(*) as n from days group by 1) c), '{}'::jsonb),
      'threads', coalesce((select jsonb_object_agg(c.day, c.list) from (select day, string_agg(replies::text, ',' order by t desc, id) as list from threads group by 1) c), '{}'::jsonb)) end;
$function$;

revoke all on function public.research_findings_v1(text, text), public.community_rhythm_v1(date) from public;
grant execute on function public.research_findings_v1(text, text), public.community_rhythm_v1(date) to anon, authenticated;
commit;
