-- Inspect the existing QA project before any schema or fixture changes.
-- Run only from the SQL Editor of project znxijmnxtwsiqojperhj.
begin read only;
select name, to_regclass('public.' || name) is not null as installed
from unnest(array[
  'users', 'events', 'research_contributions', 'contributors', 'persons',
  'identity_edges', 'research_items', 'user_research'
]) as required_tables(name);

select name, array(
  select p.oid::regprocedure::text from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.proname = name
  order by p.oid::regprocedure::text
) as installed_signatures
from unnest(array[
  'community_feed_page_v2', 'community_message_context', 'community_replies_page',
  'add_contribution', 'research_state_snapshot_v1', 'research_state_apply_ops_v1',
  'ingest_event'
]) as required_rpcs(name);
commit;
