-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4).
-- Package 20A, file 4: the LIST behind the totals. Depends on 01-readers and 03-shared-readers.
-- research_findings_list_v1(p_number, p_limit, p_after): one row per finding of one number, newest first, by pages.
--   Which records are public, which finding each belongs to and what each one's approval state is come ONLY from fn_research_finding_records_v1 and
--   fn_research_finding_state_v1, the two functions the totals read. No condition of eligibility is written here, so a list and a count cannot disagree.
--   This file only adds how a chosen record looks: its wording, where it came from and who brought it.
--   Two things stay apart (ZURIEL 24.12.2026): the identity of the finding, and the approval state of each evidence. The finding is counted once and every
--   record stays in "evidence" with its own state. An approved evidence does not approve the one beside it.
--   Contact details inside a wording are replaced; the count, the state and the source of the finding do not change.
--   A researcher is named only through a public profile. A message's id and picture are given only when the message itself is open to every visitor.
-- Based on the community's proposal research-findings-list-337-20261224/01-list-reader.sql (same name, same arguments), which this file replaces.
-- Reads only. New permission: visitors may execute this one function.
begin;
do $gate$ begin
  if to_regprocedure('public.fn_research_finding_records_v1(integer)') is null or to_regprocedure('public.fn_research_finding_state_v1(boolean,boolean)') is null then
    raise exception 'apply 03-shared-readers first';
  end if;
  if to_regprocedure('public.research_findings_list_v1(integer,integer,text)') is not null then raise exception 'research_findings_list_v1 already exists'; end if;
end $gate$;

create function public.research_findings_list_v1(p_number integer, p_limit integer default 12, p_after text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_limit int := least(greatest(coalesce(p_limit, 12), 1), 40);
  v_at bigint;    -- the page mark: the moment of the last finding shown, in microseconds, and its key
  v_key text;
  v_out jsonb;
  -- A telephone number, a group mention of a member's number, an e-mail address or a private invitation is never shown, whatever the finding around it is.
  v_contact constant text := '@[0-9]{8,15}|(?<![0-9])(\+?972[- .]?|0)(5[0-9]|7[0-9]|[23489])[- .]?[0-9]{3}[- .]?[0-9]{4}(?![0-9])|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|(https?://)?(chat\.whatsapp\.com|wa\.me|api\.whatsapp\.com)/[^\s"\\]+';
begin
  if p_number is null or p_number < 1 then return null; end if;
  if p_after is not null then
    if p_after !~ '^[0-9]{1,17}\|[0-9a-f]{32}$' then return null; end if;
    v_at := split_part(p_after, '|', 1)::bigint; v_key := split_part(p_after, '|', 2);
  end if;

  with records as materialized (select * from public.fn_research_finding_records_v1(p_number)
  ), findings as materialized (   -- the same grouping as research_findings_v1
    select k, md5(k) as key, (extract(epoch from min(at)) * 1000000)::bigint as mark, min(at) as at, bool_or(calc) as calc,
           public.fn_research_finding_state_v1(bool_or(research), bool_or(waits)) as state,
           array_agg(distinct source order by source) as sources, (array_agg(node) filter (where node is not null))[1] as node, bool_or(promo) as promo
      from records group by k having bool_or(here)
  ), page as materialized (
    select f.*, row_number() over (order by f.mark desc, f.key desc) as rn
      from (select * from findings where v_at is null or (mark, key) < (v_at, v_key) order by mark desc, key desc limit v_limit + 1) f
  ), chosen as materialized (   -- a word with several matching methods is one record
    select distinct on (r.k, r.rid) r.k, r.rid, r.source, split_part(r.rid, ':', 2)::uuid as id, r.at, r.cid, r.calc, r.state from records r join page p using (k) where p.rn <= v_limit order by r.k, r.rid, r.calc desc
  ), shown as (
    select c.k, c.rid, c.source, c.at, c.calc, c.state,
           regexp_replace(case c.source when 'research' then coalesce(nullif(btrim(ro.engine_detail->>'claimed_expression'), '') || ' = ' || ro.value, ro.statement)
             when 'words' then gw.phrase || ' = ' || p_number when 'ciphers' then coalesce(nullif(btrim(ec.term_norm), ''), ec.title)   -- most library ciphers keep only a title
             else coalesce(nullif(btrim(rc.body), ''), rc.title) end, v_contact, '[פרט קשר]', 'gi') as text,
           case when c.source = 'research' then coalesce(ro.engine_detail->>'method', ro.engine_detail->>'claimed_method') end as method,
           case when cu.id is not null then jsonb_strip_nulls(jsonb_build_object('kind', 'message', 'channel', cu.channel, 'id', case when cu.status = 'live' then cu.id end))
             when post.id is not null then jsonb_build_object('kind', 'post', 'slug', post.slug, 'title', post.title)
             when image.id is not null then jsonb_build_object('kind', 'image', 'id', image.id)
             when c.source = 'words' then jsonb_build_object('kind', 'word', 'id', c.id) when c.source = 'ciphers' then jsonb_build_object('kind', 'cipher', 'id', c.id)
             when c.source = 'contributions' then jsonb_build_object('kind', 'contribution', 'id', c.id) else '{}'::jsonb end as origin,
           case when cu.status = 'live' and cu.image_url ~ '^https?://' then cu.image_url when image.id is not null then image.image_url end as image,
           case when w.id is not null then jsonb_build_object('slug', w.slug, 'name', w.display_name) end as who
      from chosen c
      left join public.research_objects ro on c.source = 'research' and ro.id = c.id
      left join public.channel_updates cu on cu.id = case when ro.source_ref ~ '^channel_updates:[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}(#|$)' then substr(ro.source_ref, 17, 36)::uuid end
      left join public.posts post on post.id = case when ro.source_ref ~ '^posts:[1-9][0-9]{0,8}(#|$)' then substring(ro.source_ref from '^posts:([0-9]+)')::int end
      left join public.gallery_images image on image.id = case when ro.source_ref ~ '^gallery_images:[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}(#|$)' then substr(ro.source_ref, 16, 36)::uuid end
      left join public.gematria_words gw on c.source = 'words' and gw.id = c.id
      left join public.els_records ec on c.source = 'ciphers' and ec.id = c.id
      left join public.research_contributions rc on c.source = 'contributions' and rc.id = c.id
      left join public.contributors w on w.id = c.cid   -- the core gives a researcher only through a public profile
  ), told as (   -- the wording of the finding is that of its best evidence: approved first, then verified by the engine, then the earliest
    select s.k, (array_agg(left(s.text, 600) order by o.rank, s.at, s.rid))[1] as text, (array_agg(s.method order by o.rank, s.at, s.rid) filter (where s.method is not null))[1] as method,
           (array_agg(s.image order by o.rank, s.at, s.rid) filter (where s.image is not null))[1] as image,
           coalesce(jsonb_agg(distinct s.who) filter (where s.who is not null), '[]'::jsonb) as researchers,
           jsonb_agg(jsonb_build_object('source', s.source, 'state', s.state, 'calc', s.calc, 'at', s.at, 'text', left(s.text, 600), 'origin', s.origin, 'who', s.who) order by o.rank, s.at, s.rid) as evidence
      from shown s cross join lateral (select case s.state when 'approved' then 0 when 'awaiting' then 2 else 4 end + case when s.calc then 0 else 1 end as rank) o group by s.k
  )
  select jsonb_build_object('version', 1, 'number', p_number, 'findings', (select count(*) from findings),   -- the same number as research_findings_v1('number', n)
    'items', coalesce((select jsonb_agg(jsonb_build_object('key', p.key, 'text', t.text, 'method', t.method, 'image', t.image, 'at', p.at,
        'state', p.state, 'calc', p.calc, 'tree', p.node, 'published', p.promo, 'sources', to_jsonb(p.sources), 'researchers', t.researchers, 'evidence', t.evidence) order by p.rn)
      from page p join told t using (k) where p.rn <= v_limit), '[]'::jsonb),
    'next', (select p.mark || '|' || p.key from page p where p.rn = v_limit and exists (select 1 from page q where q.rn = v_limit + 1)))
  into v_out;
  return v_out;
end
$function$;
revoke all on function public.research_findings_list_v1(integer, integer, text) from public;
grant execute on function public.research_findings_list_v1(integer, integer, text) to anon, authenticated;
commit;
