-- Rollback of page_views_v6 (PROPOSAL.sql): restores the exact live v13 definitions (fixtures, md5 dc60e1bc… and b299c5fe…) and drops
-- the three additive traffic_daily columns only while all three are empty. Legacy columns are untouched (they were computed by the v13 formula for every pre-cutover day).
-- usage (from this folder): psql -v ON_ERROR_STOP=1 -f ROLLBACK.sql
begin;
set local lock_timeout = '5s';
do $g$ begin
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='traffic_daily' and column_name='page_views')
    then raise exception 'page_views_v6 is not applied; nothing to roll back'; end if;
  if position('page_views_v6_20261129' in pg_get_functiondef('public.fn_human_entrances(date,date)'::regprocedure)) = 0
    then raise exception 'fn_human_entrances is not the page_views_v6 definition; refusing'; end if;
end $g$;
drop function public.fn_human_entrances(date,date);
\ir fixtures/fn_human_entrances.live-20261129.sql
revoke all on function public.fn_human_entrances(date,date) from public, anon, authenticated, service_role;
\ir fixtures/refresh_traffic_daily_range_v1.live-20261129.sql
lock table public.traffic_daily in access exclusive mode;
do $history$
begin
  if not exists (select 1 from public.traffic_daily
    where page_views is not null or moved_page is not null or activity is not null) then
    alter table public.traffic_daily drop column page_views, drop column moved_page, drop column activity;
  else
    raise notice 'page_views_v6 summaries retained; the restored writer leaves these values frozen';
  end if;
end $history$;
comment on column public.traffic_daily.views is null;
comment on column public.traffic_daily.engaged is null;
comment on column public.traffic_daily.bounces is null;
do $v$ begin
  if md5(pg_get_functiondef('public.fn_human_entrances(date,date)'::regprocedure)) <> 'dc60e1bcf2c74be8279658d8561bc043' then raise exception 'rollback md5 mismatch (fn_human_entrances)'; end if;
  if md5(pg_get_functiondef('public.refresh_traffic_daily_range_v1(date,date)'::regprocedure)) <> 'b299c5feb8f8f39ecc96a9ae238b8cca' then raise exception 'rollback md5 mismatch (refresh)'; end if;
  if (select proacl::text from pg_proc where oid='public.fn_human_entrances(date,date)'::regprocedure) is distinct from '{postgres=X/postgres}' then raise exception 'rollback ACL mismatch'; end if;
end $v$;
commit;
