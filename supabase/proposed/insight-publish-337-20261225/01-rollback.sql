-- 337 · PROPOSAL · rollback of 01-insight.sql. Removes the action only. Insights that were already published, their words and their history stay.
begin;
drop function if exists public.sys_insight_v1(uuid, uuid, text, uuid, jsonb);
commit;
