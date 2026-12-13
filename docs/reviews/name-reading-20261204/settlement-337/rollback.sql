-- First drain the new handler. Keep all settled usage and provider accounting.
begin;
set local lock_timeout = '3s';
lock table public.ai_usage in access exclusive mode;
do $$ begin
  if exists(select 1 from public.ai_usage u cross join lateral jsonb_each_text(u.name_holds) h
      where h.value::timestamptz > clock_timestamp()) then raise exception 'name holds in flight'; end if;
end $$;
drop function public.name_reading_hold_v1(uuid,jsonb,jsonb),public.name_reading_finish_v1(uuid,date,text[],boolean);
alter table public.ai_usage drop column name_holds;
commit;
