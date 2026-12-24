-- Removes the two readers of 03-shared-readers.sql, their two internal functions and their memo rows. Nothing existed under these names before.
begin;
drop function if exists public.research_findings_v1(text, text);
drop function if exists public.community_rhythm_v1(date);
drop function if exists public.fn_research_finding_records_v1(integer);
drop function if exists public.fn_research_finding_state_v1(boolean, boolean);
delete from public.analytics_cache where producer = 'research_findings_v1';
commit;
