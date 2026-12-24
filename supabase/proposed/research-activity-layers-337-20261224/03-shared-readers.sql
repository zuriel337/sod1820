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
--   Private, person-only, hidden, encrypted, unapproved-expression and deleted material never enters, in any scope. A finding opened to the public whose
--   message still waits for processing, or left the "now" panel, does enter: neither is privacy (fn_research_open_findings_v1, file 01).
-- fn_research_finding_records_v1, fn_research_finding_state_v1: internal, executable by no visitor. The one list of records and the one rule of the state, so a
--   list of findings (the community's, a number page's) reads them and copies nothing.
-- community_rhythm_v1(p_after): approved public messages after a day, by weekday and hour, by day and by thread. Counts only.
begin;
do $gate$ begin
  if to_regprocedure('public.research_findings_v1(text,text)') is not null or to_regprocedure('public.community_rhythm_v1(date)') is not null
     or to_regprocedure('public.fn_research_finding_records_v1(integer)') is not null or to_regprocedure('public.fn_research_finding_state_v1(boolean,boolean)') is not null then
    raise exception 'shared readers already exist';
  end if;
  if to_regprocedure('public.fn_research_open_findings_v1()') is null then raise exception 'apply 01-readers first'; end if;
  if md5(pg_get_functiondef('public.fn_research_claim_uid(text)'::regprocedure)) <> '6ecbb5058921550fa9b1adcdac1305f7'
     or md5(pg_get_functiondef('public.gematria_word_method_value_v1(uuid,text)'::regprocedure)) <> 'c57dd5e86d118efcd4eed50b2b5ad2d3'
     or md5(pg_get_functiondef('public.gematria_public_word_eligible(uuid)'::regprocedure)) <> '37daef8c3d317d509cdfd1afad87d12f' then
    raise exception 'drift: an identity, value or eligibility owner changed since 24.12.2026';
  end if;
end $gate$;

-- The two internal rules every count and every list of findings reads. No visitor can call them.
-- fn_research_finding_state_v1: the approval state (ZURIEL 24.12.2026), of one record or, over all of its records, of one finding.
create function public.fn_research_finding_state_v1(p_approved boolean, p_waiting boolean)
returns text
language sql
immutable
as $function$
  select case when p_approved and p_waiting then 'partly' when p_approved then 'approved' when p_waiting then 'awaiting' else 'none' end
$function$;

-- fn_research_finding_records_v1: every public record of a finding, with the finding it belongs to (k) and its OWN state. All of them, or those needed for one number;
-- "here" is false for a record that only explains a finding of another number. A list groups by k and shows each record's state beside it.
create function public.fn_research_finding_records_v1(p_number integer default null)
returns table(source text, rid text, at timestamptz, cid uuid, k text, relation boolean, calc boolean, research boolean, waits boolean, node uuid, promo boolean, here boolean, state text)
language sql
stable
as $function$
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
       and (p_number is null or r.gematria_claim->>'value' = p_number::text or (r.target_type = 'number' and r.target_id = p_number::text))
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
      from public.fn_research_open_findings_v1() r   -- the one rule of what is counted (file 01); no condition on the source is repeated here
      left join public.channel_updates cu on cu.id = case when r.source_ref like 'channel\_updates:%' and pg_input_is_valid(substr(split_part(r.source_ref, '#', 1), 17), 'uuid') then substr(split_part(r.source_ref, '#', 1), 17)::uuid end   -- only for its researcher; by its key
      left join pubw owner on owner.id = cu.contributor_id
      left join uq on cu.contributor_id is null and uq.nm = lower(btrim(r.contributor))
     where (p_number is null or r.value = p_number
         or exists (select 1 from parts) and public.fn_research_claim_uid(r.engine_detail->>'claimed_expression') in (select phrase from parts))   -- the other numbers of a message that has several
  ), gw as materialized (   -- expressions a named researcher brought; filtered by name before the eligibility function
    select g.id, g.phrase, g.created_at, g.node_id, uq.cid, substring(g.notes from '^קודם מממצא-וואטסאפ \(([0-9a-f-]{36})\)') as contribution
      from public.gematria_words g   -- the three ways an administrator admits a researcher's expression: from a contribution, the wizard, the researcher page
      join uq on uq.nm = lower(btrim(regexp_replace(coalesce(g.source, ''), '^(contribution|wizard):', '')))
     where g.is_verified and g.is_published and not coalesce(g.is_encrypted, false) and lower(btrim(g.source)) <> 'sod1820'
       and (p_number is null or p_number = any(g.all_values) or exists (select 1 from parts) and public.fn_research_claim_uid(g.phrase) in (select phrase from parts))   -- a cheap prefilter
  ), base as materialized (
    select 'research'::text as source, 'research:' || ro.id as rid, null::text as contribution, ro.created_at as at, ro.cid,
           coalesce(nullif(public.fn_research_claim_uid(case when ro.expression is not null and ro.value is not null
             then ro.expression || '=' || ro.value else ro.statement end), ''), 'row:' || ro.id) as k,
           ro.kind = 'relation' as relation, coalesce(ro.engine_verified, false) as calc, ro.status in ('approved', 'canonical') as research,
           ro.status not in ('approved', 'canonical') as waits,   -- its own research decision is still open
           ro.promoted_node_id as node, ro.published as promo, p_number is null or ro.value is not distinct from p_number as here
      from ro
    union all
    -- An approved expression: the engine writes its values on every save, is_verified is ZURIEL's approval (word_approval_required_law).
    select 'words', 'words:' || gw.id, gw.contribution, gw.created_at, gw.cid, coalesce(nullif(public.fn_research_claim_uid(gw.phrase || '=' || mv.value), ''), 'row:' || gw.id),
           false, true, true, false, gw.node_id, true, p_number is null or mv.value = p_number
      from gw cross join lateral public.gematria_word_method_value_v1(gw.id, null) mv
  ), met as materialized (   -- looked up once for all expressions, not once for each of them
    select parts.id, parts.ord, parts.k, b.k is not null as ok from parts left join (select distinct k from base) b on b.k = parts.k
  ), known as (   -- the findings a contribution already became: by the recorded link, or because every one of its expressions is a finding
    select co.id, b.k from co join base b on b.contribution = co.id::text
    union
    select p.id, p.k from met p
     where p.ok and p.id not in (select o.id from (select q.id, bool_or(q.ok) as ok from met q group by q.id, q.ord) o where not o.ok)
  )
  select x.*, public.fn_research_finding_state_v1(x.research, x.waits) as state from (
    select source, rid, at, cid, k, relation, calc, research, waits, node, promo, here from base
    union all
    -- A library cipher. Its publication by its writer is not a research approval, so no such approval is claimed here.
    select 'ciphers', 'ciphers:' || c.id, c.created_at, uq.cid,
           case when c.corpus_id is not null and c.term_norm is not null and c.start_index is not null
             then concat_ws(':', 'cipher', c.corpus_id, c.term_norm, c.skip_distance, c.start_index) else 'cipher-row:' || c.id end,
           false, c.start_index is not null, false, false, null, true, true
      from public.els_records c left join uq on uq.nm = lower(btrim(c.author_name))
     where c.status = 'published' and c.visibility = 'public' and c.created_at <= now()
       and (p_number is null or c.primary_number = p_number or p_number = any(c.anchor_numbers))
    union all
    select 'contributions', 'contributions:' || co.id, co.created_at, co.cid,
           coalesce(known.k, nullif(public.fn_research_claim_uid(coalesce(co.pair, one.pair, co.body)), ''), 'row:' || co.id),
           false, co.calc, co.research, false, co.node, true, known.k is null
      from co left join known on known.id = co.id
      left join lateral (select case when count(*) = 1 then min(p.k) end as pair from parts p where p.id = co.id) one on true
  ) x(source, rid, at, cid, k, relation, calc, research, waits, node, promo, here)
$function$;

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
    if p_scope = 'all' then v_sig := v_sig || (select md5(coalesce(string_agg(t.slug, ',' order by t.slug), '')) from public.topic_cards_public t); end if;   -- and of public topics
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
  ), records as materialized (select * from public.fn_research_finding_records_v1(v_number)
  ), findings as materialized (
    select k, min(at) as at, array_agg(distinct source) as sources, array_agg(distinct cid) filter (where cid is not null) as cids,
           bool_or(relation) as relation, bool_or(calc) as calc,
           -- One finding, one of four approval states. Approved: some evidence is approved and none waits. Partly: some is approved and another still waits.
           public.fn_research_finding_state_v1(bool_or(research), bool_or(waits)) as state, array_agg(distinct node) filter (where node is not null) as nodes, bool_or(promo) as promo, bool_or(here) as here
      from records group by k
  ), selected as materialized (   -- the only place a cut is made; "nodes" are the finding's places in the one tree, for a future cut by topic
    select * from findings where here and (v_cid is null or v_cid = any(cids))
  )
  select jsonb_build_object(
    'version', 1, 'scope', p_scope, 'ref', p_ref, 'generated_at', now(),
    'records', (select count(distinct r.rid) from records r join selected using (k)),
    'findings', count(*),
    'stages', jsonb_build_object('intake', count(*), 'calc', count(*) filter (where calc), 'research', count(*) filter (where state = 'approved'),
      'tree', count(*) filter (where nodes is not null), 'promo', count(*) filter (where promo)),
    'partly_approved', count(*) filter (where state = 'partly'),
    'awaiting_research', count(*) filter (where state = 'awaiting'),
    'no_review', count(*) filter (where state = 'none'),   -- a cipher or a contribution with no research decision recorded
    'evidence', (select jsonb_build_object('approved', count(distinct r.rid) filter (where r.state = 'approved'), 'awaiting', count(distinct r.rid) filter (where r.state = 'awaiting'),
      'no_review', count(distinct r.rid) filter (where r.state = 'none')) from records r join selected using (k)),   -- every record keeps its own state
    'relations', count(*) filter (where relation and state = 'approved'),
    'in_several_sources', count(*) filter (where cardinality(sources) > 1),
    'sources', jsonb_build_object('research', count(*) filter (where 'research' = any(sources)), 'words', count(*) filter (where 'words' = any(sources)),
      'ciphers', count(*) filter (where 'ciphers' = any(sources)), 'contributions', count(*) filter (where 'contributions' = any(sources))),
    'added', jsonb_build_object('day', count(*) filter (where at >= v_day::timestamp at time zone 'Asia/Jerusalem'),
      'week', count(*) filter (where at >= (v_day - extract(dow from v_day)::int)::timestamp at time zone 'Asia/Jerusalem'),
      'month', count(*) filter (where at >= date_trunc('month', v_day::timestamp) at time zone 'Asia/Jerusalem')),
    'latest_at', max(at)
  ) || case when p_scope <> 'all' then '{}'::jsonb else jsonb_build_object(
    'credited', count(*) filter (where cids is not null),
    'researchers', coalesce((select jsonb_agg(jsonb_build_object('slug', w.slug, 'name', w.display_name, 'findings', w.n, 'research', w.r, 'partly', w.h, 'promo', w.p) order by w.n desc, w.slug)
      from (select p.slug, p.display_name, count(*) as n, count(*) filter (where f.state = 'approved') as r, count(*) filter (where f.state = 'partly') as h, count(*) filter (where f.promo) as p
              from selected f cross join lateral unnest(f.cids) c join pubw p on p.id = c group by p.id, p.slug, p.display_name) w), '[]'::jsonb),
    -- by the one tree only: the finding's node and a public topic joined by the tree's own two links, "converges_on" and "contains". Not by tag, text or guess. A finding under
    -- two topics is one finding in each and one in the total, so these are never summed.
    'by_topic', coalesce((select jsonb_agg(jsonb_build_object('slug', w.slug, 'findings', w.n, 'research', w.r, 'partly', w.h) order by w.n desc, w.slug)
      from (select l.slug, count(*) as n, count(*) filter (where l.state = 'approved') as r, count(*) filter (where l.state = 'partly') as h
              from (select distinct t.slug, f.k, f.state from selected f cross join lateral unnest(f.nodes) x(node)
                      join public.edges e on e.to_node = x.node and e.relation_type in ('converges_on', 'contains') join public.topic_cards_public t on t.node_id = e.from_node) l group by l.slug) w), '[]'::jsonb),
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

revoke all on function public.fn_research_finding_state_v1(boolean, boolean), public.fn_research_finding_records_v1(integer) from public, anon, authenticated;
revoke all on function public.research_findings_v1(text, text), public.community_rhythm_v1(date) from public;
grant execute on function public.research_findings_v1(text, text), public.community_rhythm_v1(date) to anon, authenticated;
commit;
