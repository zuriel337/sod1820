-- PROPOSED — NOT APPLIED (337, 9.12.2026). Restores the definition live on 9.12.2026 (three arguments, primary key without reason).
-- Rows with a reason are folded back into reason = '' (totals per day, bot, bucket and blocked are kept; the reason detail is lost).
-- Run only after the edge no longer sends p_reason.

with folded as (delete from public.crawl_daily where reason <> '' returning day, bot, bucket, blocked, hits)
insert into public.crawl_daily (day, bot, bucket, blocked, reason, hits)
select day, bot, bucket, blocked, '', sum(hits)::int from folded group by day, bot, bucket, blocked
on conflict (day, bot, bucket, blocked, reason) do update set hits = crawl_daily.hits + excluded.hits;

alter table public.crawl_daily drop constraint crawl_daily_pkey;
alter table public.crawl_daily add constraint crawl_daily_pkey primary key (day, bot, bucket, blocked);
alter table public.crawl_daily drop column reason;

drop function if exists public.log_crawl(text, text, boolean, text);
create or replace function public.log_crawl(p_bot text, p_bucket text, p_blocked boolean default false)
returns void language plpgsql security definer set search_path to 'public' as $function$
begin
  insert into crawl_daily (day, bot, bucket, blocked, hits)
  values ((now() at time zone 'Asia/Jerusalem')::date,
          coalesce(nullif(p_bot,''),'other'), coalesce(nullif(p_bucket,''),'other'),
          coalesce(p_blocked,false), 1)
  on conflict (day, bot, bucket, blocked) do update set hits = crawl_daily.hits + 1;
end $function$;
grant execute on function public.log_crawl(text, text, boolean) to anon, authenticated, service_role;
