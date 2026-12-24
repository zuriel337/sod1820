-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4). After 01-method-and-freshness.sql.
-- admin_research_metrics_v1(): the figures of the command room, for the administrator only (the first line refuses anyone else). Reads only.
-- ZURIEL 24.12.2026: tell apart material that was received, a finding that was checked, a finding that was approved and a finding that was published.
--   material   what arrived, whether or not anything was found in it: messages, contributions, expressions, ciphers. Never added to findings.
--   findings   one finding, one identity, from fn_research_finding_records_v1: the very list the public totals read, so the two cannot disagree. Four answers, each from
--              its own record; none implies another. "ready": checked and approved, not published. "published_unapproved": public today with no approval beside it.
--   routes     of the approved research records: by a standing decision of ZURIEL (governance.standing_approval), or one by one. A standing decision never looks like a personal one.
--   no_method  expressions whose method was not registered: the follow-up list, with the values a source states and every value of the engine, for a person to choose.
--   writers    per public researcher: what arrived, was checked, approved, published, and why the rest waits.
-- It counts records of findings, not places where they are shown: a finding on five pages is one finding.
begin;
do $gate$ begin
  if to_regprocedure('public.fn_research_word_method_v1(text)') is null then raise exception 'apply 01-method-and-freshness first'; end if;
  if to_regprocedure('public.admin_research_metrics_v1(integer)') is not null then raise exception 'already applied'; end if;
end $gate$;

create function public.admin_research_metrics_v1(p_list integer default 60)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare v_out jsonb; v_list int := least(greatest(coalesce(p_list, 60), 0), 300);
begin
  if not coalesce(public.rd_is_admin(), false) then raise exception 'admin only' using errcode = '42501'; end if;

  with pubw as (   -- public profiles and unique names: the same rule as fn_research_finding_records_v1
    select c.id, c.slug, c.display_name, c.wa_names from public.contributors c
     where c.active and c.merged_into is null and not coalesce(c.locked, false) and not coalesce(c.building, false) and coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
  ), names as (
    select p.id, lower(btrim(x)) as nm from pubw p, lateral unnest(array[p.display_name, 'contributor:' || p.slug] || coalesce(p.wa_names, '{}')) x where nullif(btrim(x), '') is not null
  ), uq as (select nm, (array_agg(id))[1] as cid from names group by nm having count(distinct id) = 1
  ), records as materialized (select * from public.fn_research_finding_records_v1(null)
  ), findings as materialized (   -- the same grouping as research_findings_v1
    select k, array_agg(distinct cid) filter (where cid is not null) as cids, bool_or(calc) as calc, public.fn_research_finding_state_v1(bool_or(research), bool_or(waits)) as state,
           bool_or(node is not null) as tree, bool_or(promo) as promo from records group by k
  ), messages as materialized (
    select cu.id, coalesce(owner.id, uq.cid) as cid, cu.private_reason is not null or cu.status in ('off', 'hidden') as closed, cu.status in ('private', 'intake') as waiting,
           'channel_updates:' || cu.id::text as ref
      from public.channel_updates cu left join pubw owner on owner.id = cu.contributor_id left join uq on cu.contributor_id is null and uq.nm = lower(btrim(cu.credit))
  ), held as materialized (   -- every research record that came out of a message, public or not
    select m.cid, m.closed, r.id, r.status, r.privacy_scope, coalesce(r.engine_verified, false) as calc, r.value,
           nullif(btrim(coalesce(r.engine_detail->>'method', r.engine_detail->>'claimed_method')), '') as method, coalesce(r.meta #>> '{governance,published}', '') = 'true' as published
      from messages m join public.research_objects r on split_part(coalesce(r.source_ref, ''), '#', 1) = m.ref where r.status <> 'rejected'
  ), read as (select distinct split_part(source_ref, '#', 1) as ref from public.research_objects where source_ref like 'channel\_updates:%'
  ), said as materialized (select distinct k from records where source <> 'words'   -- what a source other than the word itself states
  ), unmethod as materialized (
    select g.*, lower(btrim(regexp_replace(coalesce(g.source, ''), '^(contribution|wizard):', ''))) as nm from public.gematria_words g
     where not coalesce(g.is_encrypted, false) and (nullif(btrim(g.other_method), '') is null or public.fn_research_word_method_v1(g.other_method) is null)
  ), bare as materialized (
    select g.id, g.phrase, g.created_at, g.is_verified and g.is_published as open, g.other_method, uq.cid, uq.cid is not null as known, g.all_values,
           jsonb_strip_nulls(jsonb_build_object('source', g.source, 'note', left(g.notes, 200))) as origin
      from unmethod g left join uq using (nm)
  ), backed as materialized (
    select b.id, array_agg(distinct v order by v) as stated from bare b cross join lateral unnest(b.all_values) v join said on said.k = public.fn_research_claim_uid(b.phrase || '=' || v) where b.known group by b.id
  ), listed as (select bare.*, backed.stated from bare left join backed using (id) where known and open order by created_at desc, id limit v_list
  ), per as (
    select p.slug, p.display_name as name, p.id from pubw p
     where exists (select 1 from messages m where m.cid = p.id) or exists (select 1 from records r where r.cid = p.id)
  )
  select jsonb_build_object('version', 1, 'generated_at', now(),
    'material', jsonb_build_object(
      'messages', (select jsonb_build_object('all', count(*), 'waiting', count(*) filter (where waiting and not closed), 'closed', count(*) filter (where closed), 'gave_a_finding', count(*) filter (where ref in (select ref from read))) from messages),
      'contributions', (select jsonb_build_object('all', count(*), 'waiting', count(*) filter (where r.status not in ('approved', 'published', 'hidden')), 'closed', count(*) filter (where r.status = 'hidden')) from public.research_contributions r
         where r.deleted_at is null and r.parent_id is null and r.intent in ('gematria', 'חידוש', 'תצפית', 'interpretation') and r.origin in ('whatsapp_group', 'beit_midrash', 'number', 'els', 'community', 'forum')),
      'expressions', (select jsonb_build_object('all', count(*), 'waiting', count(*) filter (where not coalesce(g.is_verified and g.is_published, false)), 'closed', count(*) filter (where g.is_encrypted)) from public.gematria_words g),
      'ciphers', (select jsonb_build_object('all', count(*), 'waiting', count(*) filter (where e.status = 'draft'), 'closed', count(*) filter (where e.status = 'hidden')) from public.els_records e)),
    'findings', (select jsonb_build_object('all', count(*), 'calc', count(*) filter (where calc), 'approved', count(*) filter (where state = 'approved'), 'partly', count(*) filter (where state = 'partly'),
        'awaiting', count(*) filter (where state = 'awaiting'), 'none', count(*) filter (where state = 'none'), 'tree', count(*) filter (where tree), 'published', count(*) filter (where promo),
        'ready', count(*) filter (where calc and state = 'approved' and not promo), 'checked_waiting', count(*) filter (where calc and state = 'awaiting'),
        'published_unapproved', count(*) filter (where promo and state <> 'approved')) from findings),
    'closed_records', (select count(*) from public.research_objects r where r.status <> 'rejected' and r.privacy_scope <> 'public'   -- not in any total above
        and not exists (select 1 from public.gematria_words g where g.id::text = r.meta #>> '{ext,corpus_admission,matched_word_id}' and g.is_verified and g.is_published and not coalesce(g.is_encrypted, false))),   -- evidence of an expression that is itself public: shown through it, so not closed
    'routes', (select jsonb_build_object('standing', count(*) filter (where r.meta #>> '{governance,standing_approval}' = 'true'), 'single', count(*) filter (where r.meta #>> '{governance,standing_approval}' is distinct from 'true'))
      from public.research_objects r where r.status in ('approved', 'canonical')),
    'no_method', (select jsonb_build_object('researchers', count(*) filter (where known and open), 'stated', count(*) filter (where known and open and stated is not null), 'without_number', count(*) filter (where known and open and stated is null),
        'unknown_name', count(*) filter (where nullif(btrim(other_method), '') is not null), 'corpus', count(*) filter (where not known), 'checked_records', (select count(*) from held where calc and method is null),
        'items', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'phrase', l.phrase, 'at', l.created_at, 'who', (select p.slug from pubw p where p.id = l.cid), 'registered', l.other_method, 'stated', l.stated, 'origin', l.origin,
            'values', (select jsonb_agg(jsonb_build_object('method', m.method_key, 'label', m.display_label, 'value', to_jsonb(g) -> m.db_column) order by m.method_key <> 'רגיל', m.method_key) from public.gematria_methods m
                        where m.active and m.in_engine and m.db_column is not null and jsonb_typeof(to_jsonb(g) -> m.db_column) = 'number')) order by l.created_at desc, l.id)
          from listed l join public.gematria_words g on g.id = l.id), '[]'::jsonb)) from bare left join backed using (id)),
    'writers', coalesce((select jsonb_agg(w order by (w->>'findings')::int desc, w->>'slug') from (select jsonb_build_object('slug', per.slug, 'name', per.name,
        'messages', (select count(*) from messages m where m.cid = per.id), 'messages_waiting', (select count(*) from messages m where m.cid = per.id and m.waiting and not m.closed),
        'findings', f.n, 'calc', f.c, 'approved', f.a, 'published', f.p,
        -- of the records that still wait for a decision: one reason each, the first that holds, so the reasons add up to "waiting"
        'waiting', jsonb_build_object('all', h.n, 'closed', h.closed, 'no_value', h.no_value, 'not_checked', h.unchecked, 'no_method', h.no_method, 'ready', h.ready)) as w
      from per
      cross join lateral (select count(*) as n, count(*) filter (where calc) as c, count(*) filter (where state = 'approved') as a, count(*) filter (where promo) as p from findings where per.id = any(cids)) f
      cross join lateral (select count(*) as n, count(*) filter (where why = 'closed') as closed, count(*) filter (where why = 'no_value') as no_value, count(*) filter (where why = 'not_checked') as unchecked,
          count(*) filter (where why = 'no_method') as no_method, count(*) filter (where why = 'ready') as ready
        from (select case when held.closed or held.privacy_scope <> 'public' then 'closed' when held.value is null then 'no_value' when not held.calc then 'not_checked' when held.method is null then 'no_method' else 'ready' end as why
                from held where held.cid = per.id and held.status not in ('approved', 'canonical')) x) h) q), '[]'::jsonb))
  into v_out;
  return v_out;
end
$function$;
revoke all on function public.admin_research_metrics_v1(integer) from public, anon;
grant execute on function public.admin_research_metrics_v1(integer) to authenticated;   -- its first line refuses anyone who is not the administrator
commit;
