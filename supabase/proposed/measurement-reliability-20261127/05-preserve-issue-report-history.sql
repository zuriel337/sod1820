-- Read-only preflight for #1607. Verify the existing history stays private.
-- Run as a privileged operator. The output contains counts, never report text.
-- Preserve existing events and feedback verbatim through the measurement cutover.
begin read only;

do $$
begin
  if exists (
    select 1
    from pg_roles
    where rolname in ('anon', 'authenticated')
      and (rolsuper or rolbypassrls
           or has_any_column_privilege(oid, 'public.events', 'SELECT'))
  ) then
    raise exception 'Historical event data must be private before the measurement cutover';
  end if;
end;
$$;

select count(*) as historical_report_events,
       count(*) filter (where props ? 'message') as with_original_message,
       count(*) filter (
         where jsonb_typeof(props -> 'message') = 'string'
           and length(props ->> 'message') > 1000
       ) as original_messages_longer_than_1000,
       count(*) filter (
         where props ? 'message' and event_type is distinct from 'issue_report'
       ) as other_event_types_with_original_message
from public.events
where surface = 'issue_report';

commit;
