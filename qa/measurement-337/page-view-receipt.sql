-- QA-only additive receipt. Use the editor for znxijmnxtwsiqojperhj.
-- The production event store is partitioned; the installed QA table is not.
begin;
do $guard$
begin
  if not exists (
    select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='events' and c.relkind='r' and c.relrowsecurity
  ) then raise exception 'expected the isolated QA events table'; end if;
end;
$guard$;
create function public.qa_337_page_view_receipt(p_session uuid, p_visitor uuid)
returns bigint
language sql stable security definer
set search_path = ''
as $receipt$
  select count(*)
  from public.events
  where session_id=p_session::text and person_id is null and not is_bot
    and ts >= now()-interval '15 minutes'
    and surface='page' and event_type='view'
    and props->'_measurement_verified'='2'::jsonb
    and props->'page_views_version'='6'::jsonb
    and props->'measurement'->>'page_path'='/number/533'
    and props->'measurement'->>'visitor_id'=p_visitor::text
$receipt$;
revoke all on function public.qa_337_page_view_receipt(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.qa_337_page_view_receipt(uuid,uuid) to anon;
notify pgrst, 'reload schema';
commit;
