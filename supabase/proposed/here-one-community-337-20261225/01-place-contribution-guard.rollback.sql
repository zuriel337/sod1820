-- REVIEW ONLY, NOT APPLIED. Rollback of 01-place-contribution-guard.sql. Removes the trigger and the two functions; no row is touched.
BEGIN;
DROP TRIGGER IF EXISTS trg_01_rc_place_guard_v2 ON public.research_contributions;
DROP FUNCTION IF EXISTS public.rc_place_contribution_guard_v2();
DROP FUNCTION IF EXISTS public.community_place_public_v2(text, text);
COMMIT;
