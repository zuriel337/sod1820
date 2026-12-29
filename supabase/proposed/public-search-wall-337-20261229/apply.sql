-- PROPOSAL, NOT APPLIED. Tested only on an isolated PostgreSQL (test/public-search-wall-337-realpg.sh). Needs the approved v18 text, the privacy text and a separate approval of ZURIEL.
-- Replaces the draft of 26.12.2026 (search-wall-reality-pulse-337-20261226) with the four conditions ZURIEL approved for drafting on 29.12.2026: they stand beside the lines that keep them.
-- ZURIEL 26.12.2026: one search is enough for the wall; an identified verse and a public expression are shown whole; anything else is shown by its value, as "a new calculation"; the
-- 97 thousand historical searches are never opened. One store (search_log) and one writer (log_search_2029); nothing here is a second mechanism.
begin;
alter table public.search_log add column if not exists notice_version smallint;       -- null = searched without the public notice: never public
alter table public.search_log add column if not exists is_verse boolean not null default false;
create index if not exists search_log_public_wall_idx on public.search_log (created_at desc) where notice_version is not null;

-- The same writer with one more argument. A client that does not send it writes exactly what it writes today, and that row is never public.
drop function if exists public.log_search_2029(text, integer, text);
create or replace function public.log_search_2029(p_term text, p_value integer default null, p_source text default 'gematria', p_notice smallint default null)
returns void language plpgsql security definer set search_path = public as $$
declare t text := btrim(regexp_replace(coalesce(p_term, ''), '\s+', ' ', 'g')); shown smallint := case when p_notice = 1 and p_source in ('gematria', 'els') then 1 end; verse boolean := false;
begin
  if p_source is null or p_source not in ('gematria','els','site') then return; end if;
  if char_length(t) < 1 or char_length(t) > 120 then return; end if;
  if t !~ '[א-תA-Za-z0-9]' then return; end if;
  -- Three words or more, whole words, as they are written in the Tanakh. Two words may be a name of a person.
  if shown is not null and t ~ '^[א-ת]+( [א-ת]+){2,}$' then verse := exists (select 1 from public.tanach_verses v where position(' ' || t || ' ' in ' ' || v.text || ' ') > 0); end if;
  insert into public.search_log(term, value, source, notice_version, is_verse)
  values (t, case when p_value between 0 and 9999999 then p_value end, p_source, shown, verse);
end $$;
revoke all on function public.log_search_2029(text, integer, text, smallint) from public;
grant execute on function public.log_search_2029(text, integer, text, smallint) to anon, authenticated;

-- The public reader. No name, id, hour or count. The order says nothing about time.
create or replace function public.public_search_wall_v1()
returns jsonb language sql stable security definer set search_path = public as $$
  with edge as (
    -- CONDITION 1: at least one hour late. The edge moves once an hour, so rows appear together and nobody can watch one search arrive.
    select date_trunc('hour', now()) - interval '1 hour' as till
  ), busy as (
    -- CONDITION 2: at least five different researchers in the last day, by the count that already exists (the stored answer of research_pulse_2029(24)). No fresh answer: closed.
    select exists (select 1 from public.analytics_cache c where c.cache_key = 'ti_activity_pulse2029:v3:24' and c.cache_kind = 'memoized_result' and c.invalidated_at is null
      and c.computed_at > now() - interval '2 hours' and coalesce((c.payload->'researchers'->>'window')::integer, 0) >= 5) as open
  ), recent as (
    select s.term, s.value, s.source, s.is_verse from public.search_log s, edge e, busy b
     where b.open and s.notice_version = 1                                                       -- CONDITION 4: only a search made while the notice was on the screen
       and s.created_at >= e.till - interval '24 hours' and s.created_at < e.till limit 2000
  ), told as (
    select r.source,
      case when r.term ~ '^[0-9]{1,5}$' then 'number' when r.is_verse then 'verse'
           when exists (select 1 from public.gematria_words g where g.phrase = r.term and g.is_published and g.is_verified and not coalesce(g.is_encrypted, false)) then 'phrase' else 'new' end as kind,
      r.term, case when r.term ~ '^[0-9]{1,5}$' then r.term::integer else r.value end as value
    from recent r
    where length(regexp_replace(r.term, '[^0-9]', '', 'g')) < 6                                  -- CONDITION 3: six digits or more, also with marks between them, are not shown in any form
      and coalesce(r.value, 0) < 100000
      and r.term !~ '@|://|www\.|[0-9]+[-./][0-9]+[-./][0-9]+'                                     -- an address or a date with separators
  ), once as (
    select distinct kind, source, value, case when kind in ('verse', 'phrase') then term end as term from told where kind <> 'new' or value is not null
  ), mixed as (
    select o.*, md5(concat_ws('|', o.kind, o.source, o.value, o.term, (select till from edge))) as mix from once o order by mix limit 40
  )
  -- Fewer than five different rows cannot hide in one another, so nothing is shown.
  select jsonb_build_object('version', 2, 'rows', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'source', case source when 'els' then 'cipher' else 'calc' end, 'term', term, 'value', value) order by mix)
    from mixed having count(*) >= 5), '[]'::jsonb));
$$;
revoke all on function public.public_search_wall_v1() from public;
grant execute on function public.public_search_wall_v1() to anon, authenticated;
commit;
