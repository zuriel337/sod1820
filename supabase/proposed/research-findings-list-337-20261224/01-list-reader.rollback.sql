-- Rollback of 01-list-reader.sql. Drops only the list reader; nothing else was touched.
drop function if exists public.research_findings_list_v1(integer, integer, text);
