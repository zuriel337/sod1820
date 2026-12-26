-- PROPOSAL, NOT APPLIED. Tested only on an isolated PostgreSQL (test/search-wall-public-realpg.sh). Needs the approved v18 text and a separate approval of ZURIEL.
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

-- The public reader. No name, id or exact hour; no count, so nothing says how many searched or that two searches came from one person. At most 24 hours back.
create or replace function public.public_search_wall_v1()
returns jsonb language sql stable security definer set search_path = public as $$
  with recent as (
    select s.term, s.value, s.source, s.created_at, s.is_verse from public.search_log s
     where s.notice_version = 1 and s.created_at > now() - interval '24 hours' and s.created_at <= now() order by s.created_at desc limit 400
  ), told as (
    select r.source, r.created_at,
      case when r.term ~ '^[0-9]{1,6}$' then 'number' when r.is_verse then 'verse'
           when exists (select 1 from public.gematria_words g where g.phrase = r.term and g.is_published and g.is_verified and not coalesce(g.is_encrypted, false)) then 'phrase' else 'new' end as kind,
      r.term, case when r.term ~ '^[0-9]{1,6}$' then r.term::integer else r.value end as value
    from recent r where r.term !~ '@|://|www\.|[0-9][0-9 -]{5,}[0-9]'          -- an address or a phone number is not shown in any form
  ), once as (
    select distinct on (kind, source, value, case when kind in ('verse', 'phrase') then term end) kind, source, value, case when kind in ('verse', 'phrase') then term end as term, created_at
      from told where kind <> 'new' or value is not null
     order by kind, source, value, case when kind in ('verse', 'phrase') then term end, created_at desc
  )
  select jsonb_build_object('version', 1, 'rows', coalesce((select jsonb_agg(jsonb_build_object('kind', o.kind, 'source', case o.source when 'els' then 'cipher' else 'calc' end, 'term', o.term, 'value', o.value,
      'when', case when o.created_at > now() - interval '15 minutes' then 'now' when o.created_at > now() - interval '1 hour' then 'hour' else 'day' end) order by o.created_at desc)
    from (select * from once order by created_at desc limit 40) o), '[]'::jsonb));
$$;
revoke all on function public.public_search_wall_v1() from public;
grant execute on function public.public_search_wall_v1() to anon, authenticated;
commit;
