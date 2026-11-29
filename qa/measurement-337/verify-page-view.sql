-- Read-only. Replace the all-zero UUID with the isolated runner's QA session.
-- Run only in the dashboard SQL editor for znxijmnxtwsiqojperhj.
select count(*) as persisted_verified_page_views
from public.events
where session_id = '00000000-0000-0000-0000-000000000000'
  and surface = 'page' and event_type = 'view' and person_id is null and not is_bot
  and props->'_measurement_verified' = '2'::jsonb
  and props->'page_views_version' = '6'::jsonb
  and props->'measurement'->>'page_path' = '/number/533';
