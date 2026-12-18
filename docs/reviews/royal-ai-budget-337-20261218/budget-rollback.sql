-- Refuses while any svc:ai:* reservation is still open. Spend rows in ai_usage are preserved (history).
begin;
do $$ begin
  if exists (select 1 from public.ai_usage where identity like 'svc:ai:%' and name_holds <> '{}'::jsonb and exists (select 1 from jsonb_each(name_holds) h where (h.value->>'e')::timestamptz > clock_timestamp()))
    then raise exception 'open service-budget reservations exist; wait 15 minutes'; end if;
end $$;
drop function if exists public.ai_service_budget_hold_v1(uuid, text, integer, integer);
drop function if exists public.ai_service_budget_settle_v1(uuid, date, text, text, integer, integer);
drop function if exists public.ai_service_budget_status_v1();
commit;
