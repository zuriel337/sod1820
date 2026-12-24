-- Rollback of 01-journey-discussion.sql: the live policy text as read on 24.12.2026, and the predicate removed.
alter policy rc_public_read on public.research_contributions
  using ((status = 'approved'::text) or (author_user_id = auth.uid()));
drop function if exists public.fn_journey_discussion_open_v1(text);
