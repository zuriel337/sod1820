-- REVIEW ONLY, NOT APPLIED. Rollback of 01-place-comment-guard.sql. Removes the trigger and the two functions; no row is touched.
BEGIN;
DROP TRIGGER IF EXISTS trg_01_rc_place_guard_v1 ON public.research_contributions;
DROP FUNCTION IF EXISTS public.rc_place_comment_guard_v1();
DROP FUNCTION IF EXISTS public.community_place_public_v1(text, text);
COMMIT;
