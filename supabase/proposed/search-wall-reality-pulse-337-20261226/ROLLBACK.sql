-- DRAFT ONLY. NOT APPLIED. The rows stay; without the reader nothing of them is public.
begin;
drop function if exists public.public_search_wall_v1(text, integer);
drop function if exists public.log_public_search_v1(text, integer, text, smallint);
drop index if exists public.search_log_public_wall_idx;
alter table public.search_log drop column if exists notice_version;
commit;
