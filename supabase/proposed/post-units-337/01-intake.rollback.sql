-- PROPOSAL ONLY. NOT APPLIED. Needs explicit owner approval for this exact file and SHA (CLAUDE.md 0.4).
-- Rollback of 01-intake.sql: the two triggers and the eight functions go. Nothing else is touched.
-- Every row stays exactly as it is: the findings the intake wrote, their revisions, the review-queue rows and the receipts of the approvals.
-- A receipt written by admin_post_unit_publish_v1 or admin_post_unit_decide_v1 can still be undone afterwards by admin_material_bulk_v1('undo', ...), which this file does not touch.
-- After this file a saved post is no longer read, so a row keeps the state it had: a published unit stays published even if its post later
-- changes or leaves the public. Closing such a row is then the administrator's act at the desk.
begin;
set local lock_timeout = '5s';
drop trigger if exists trg_post_unit_intake_v1 on public.posts;
drop trigger if exists trg_post_unit_intake_delete_v1 on public.posts;
drop function if exists public.trg_post_unit_intake_v1();
drop function if exists public.admin_post_unit_publish_v1(uuid[], boolean, text);
drop function if exists public.admin_post_unit_decide_v1(bigint, text, integer, text, uuid, text);
drop function if exists public.post_unit_intake_v1(bigint);
drop function if exists public.fn_post_unit_row_says_v1(public.research_objects, text[], integer, text, text);
drop function if exists public.fn_post_is_public_v1(bigint);
drop function if exists public.fn_post_unit_claims_v1(text);
drop function if exists public.fn_post_units_v1(text);
commit;
