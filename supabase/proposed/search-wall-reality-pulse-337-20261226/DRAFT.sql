-- DRAFT ONLY. NOT APPLIED, NOT TESTED AGAINST ANY DATABASE. Needs the approved law text (v18) and a separate approval of ZURIEL for this SQL.
-- One store: public.search_log (already live). Old rows keep notice_version = null and can never reach the public reader.
begin;

alter table public.search_log add column if not exists notice_version smallint;
create index if not exists search_log_public_wall_idx on public.search_log (created_at desc) where notice_version is not null;

-- The writer: the same guest rules as log_search_2029; a text that may identify a person is not written at all.
create or replace function public.log_public_search_v1(p_term text, p_value integer, p_kind text, p_notice smallint)
returns void language plpgsql security definer set search_path = '' as $$
declare v_term text := nullif(btrim(regexp_replace(coalesce(p_term, ''), '\s+', ' ', 'g')), '');
begin
  if p_notice is distinct from 1 or p_kind is null or p_kind not in ('gematria', 'els', 'verse', 'expression', 'number') then return; end if;
  if v_term is null and p_value is null then return; end if;
  if v_term is not null and (length(v_term) > 40 or v_term ~ '@|https?:|www\.' or regexp_replace(v_term, '\D', '', 'g') ~ '^\d{7,}$') then return; end if;
  insert into public.search_log (term, value, source, notice_version) values (coalesce(v_term, p_value::text), p_value, p_kind, p_notice);
end $$;

-- The public reader: words only when the site already published the expression. Coarse time, at most 24 hours, no id and no exact hour.
create or replace function public.public_search_wall_v1(p_kind text default null, p_limit integer default 40)
returns jsonb language sql stable security definer set search_path = '' as $$
  with recent as (
    select s.term, s.value, s.source, s.created_at
    from public.search_log s
    where s.notice_version is not null and s.created_at >= now() - interval '24 hours' and s.created_at <= now() - interval '2 minutes'
      and (p_kind is null or s.source = p_kind)
    order by s.created_at desc limit least(greatest(coalesce(p_limit, 40), 1), 60)
  )
  select jsonb_build_object('version', 1, 'rows', coalesce(jsonb_agg(jsonb_build_object(
    'kind', r.source, 'value', r.value,
    'term', case when exists (select 1 from public.gematria_words g where g.phrase = r.term and g.is_published and not coalesce(g.is_encrypted, false) and coalesce(g.visibility_tier, 0) = 0)
        or (r.term like '% %' and exists (select 1 from public.tanach_verses t where position(r.term in t.text) > 0)) then r.term end,
        -- To settle before a run: the cost of the verse test (it may need its own index), and expressions of the bank that are names of people.
    'when', case when r.created_at > now() - interval '15 minutes' then 'now' when r.created_at > now() - interval '1 hour' then 'hour' else 'day' end
  ) order by r.created_at desc), '[]'::jsonb)) from recent r;
$$;

revoke all on function public.log_public_search_v1(text, integer, text, smallint), public.public_search_wall_v1(text, integer) from public;
grant execute on function public.log_public_search_v1(text, integer, text, smallint), public.public_search_wall_v1(text, integer) to anon, authenticated;
commit;
