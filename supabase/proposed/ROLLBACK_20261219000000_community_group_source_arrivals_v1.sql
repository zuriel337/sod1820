-- ROLLBACK PROPOSAL ONLY · NOT APPLIED. Needs ZURIEL's explicit approval (CLAUDE.md §0.4). Undoes 20261219000000_community_group_source_arrivals_v1_PROPOSAL.sql.
-- The function only reads. The client falls back by itself to world_group_source_arrivals_v2 (four approved writers). If the like anchor
-- (20261219000200) is applied, roll it back first: its proof of a group message uses this reader.
drop function if exists public.community_group_source_arrivals_v1(integer, timestamptz);
