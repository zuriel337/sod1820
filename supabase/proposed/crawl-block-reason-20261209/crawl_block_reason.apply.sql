-- PROPOSED — NOT APPLIED (337, 9.12.2026). DB change: requires explicit ZURIEL approval for the exact action and commit (CLAUDE.md §0.4).
-- Purpose: crawl_daily says WHY a crawler was refused or reduced, as one fixed category (never an agent string, address, country or path).
-- Existing rows keep reason = '' (history is preserved and the sums readers use, sum(hits), are unchanged).
-- ORDER: apply this BEFORE the edge change that sends p_reason is deployed. The old edge (three arguments) keeps working against the new function.
-- ROLLBACK (presence of reasons is lost, totals are kept): crawl_block_reason.rollback.sql. Roll the edge back first if it already sends p_reason.

alter table public.crawl_daily add column if not exists reason text not null default '';
alter table public.crawl_daily drop constraint crawl_daily_pkey;
alter table public.crawl_daily add constraint crawl_daily_pkey primary key (day, bot, bucket, blocked, reason);

drop function if exists public.log_crawl(text, text, boolean);
create or replace function public.log_crawl(p_bot text, p_bucket text, p_blocked boolean default false, p_reason text default null)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare v_reason text := case when p_reason in ('private_path','bad_bot','generic_bot','empty_agent','number_unknown','number_empty_served') then p_reason else '' end;
begin
  insert into crawl_daily (day, bot, bucket, blocked, reason, hits)
  values ((now() at time zone 'Asia/Jerusalem')::date,
          coalesce(nullif(p_bot,''),'other'), coalesce(nullif(p_bucket,''),'other'),
          coalesce(p_blocked,false), v_reason, 1)
  on conflict (day, bot, bucket, blocked, reason) do update set hits = crawl_daily.hits + 1;
end $function$;
grant execute on function public.log_crawl(text, text, boolean, text) to anon, authenticated, service_role;
