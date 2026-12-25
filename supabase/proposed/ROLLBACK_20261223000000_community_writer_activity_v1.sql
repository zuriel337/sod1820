-- ROLLBACK PROPOSAL ONLY · NOT APPLIED. Needs ZURIEL's explicit approval (CLAUDE.md §0.4). Undoes 20261223000000_community_writer_activity_v1_PROPOSAL.sql.
-- Both functions only read. The client falls back by itself: lists keep their own order and the counter shows the snapshot.
drop function if exists public.community_new_message_count_v1();
drop function if exists public.community_writer_activity_v1(integer);
