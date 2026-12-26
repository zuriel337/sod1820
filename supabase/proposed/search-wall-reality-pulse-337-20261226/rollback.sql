-- PROPOSAL, NOT APPLIED. Puts back the writer that is live today. Every row stays, and without the reader none of them is public.
begin;
drop function if exists public.public_search_wall_v1();
drop function if exists public.log_search_2029(text, integer, text, smallint);
create or replace function public.log_search_2029(p_term text, p_value integer default null, p_source text default 'gematria')
returns void language plpgsql security definer set search_path = public as $$
declare t text := btrim(regexp_replace(coalesce(p_term, ''), '\s+', ' ', 'g'));
begin
  if p_source is null or p_source not in ('gematria','els','site') then return; end if;
  if char_length(t) < 1 or char_length(t) > 120 then return; end if;
  if t !~ '[א-תA-Za-z0-9]' then return; end if;
  insert into public.search_log(term, value, source)
  values (t, case when p_value between 0 and 9999999 then p_value end, p_source);
end $$;
revoke all on function public.log_search_2029(text, integer, text) from public;
grant execute on function public.log_search_2029(text, integer, text) to anon, authenticated;
drop index if exists public.search_log_public_wall_idx;
alter table public.search_log drop column if exists is_verse, drop column if exists notice_version;
commit;
