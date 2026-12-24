-- Removes the two readers of 03-shared-readers.sql and their memo rows. Nothing existed under these names before.
begin;
drop function if exists public.research_findings_v1(text, text);
drop function if exists public.community_rhythm_v1(date);
delete from public.analytics_cache where producer = 'research_findings_v1';
commit;
