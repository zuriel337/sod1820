-- Returns the database to its state before 01-apply.sql. The choices stay on every device; only the account copy is removed.
begin;
set local lock_timeout = '5s';
drop function if exists public.set_my_display_v1(jsonb);
alter table public.profiles drop column if exists display;
commit;
