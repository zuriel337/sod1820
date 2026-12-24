-- Removes the list reader of 04-findings-list.sql. It stores nothing, and nothing existed under this name before.
begin;
drop function if exists public.research_findings_list_v1(integer, integer, text);
commit;
