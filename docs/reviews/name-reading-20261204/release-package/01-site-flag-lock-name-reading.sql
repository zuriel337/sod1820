-- NOT RUN. Exact action for approval A1 (live DB write). Requires ZURIEL's explicit approval of this action and of PR #1660's exact code head.
-- Verified read-only on 2026-12-04: public.site_flags has columns key/enabled/mode/message; lock_forum and lock_heichal exist as (enabled=true, mode='all') = admin only; lock_name_reading does NOT exist.
-- Effect: the server gate (fn_capability_execution_gate_v1, p_flag_key='lock_name_reading') admits ADMINS ONLY. A missing row fails closed (unknown_flag), so this row is created BEFORE the function is deployed.

-- 1) apply
insert into public.site_flags (key, enabled, mode, message)
values ('lock_name_reading', true, 'all', 'קריאות השם בבדיקה ופתוחות כרגע למנהל בלבד.')
on conflict (key) do nothing;

-- 2) verify (expect exactly one row: enabled=true, mode='all')
select key, enabled, mode, message from public.site_flags where key = 'lock_name_reading';

-- 3) rollback (the new function then fails closed with unknown_flag; nothing else reads this key)
-- delete from public.site_flags where key = 'lock_name_reading';

-- Later, each its OWN approval (never part of A1):
--   registered users:  update public.site_flags set enabled = true,  mode = 'anon' where key = 'lock_name_reading';
--   everyone (guests): update public.site_flags set enabled = false                where key = 'lock_name_reading';   -- only after the guest-identity release conditions in release-approvals.md §3
--   close at once:     update public.site_flags set enabled = true,  mode = 'all'  where key = 'lock_name_reading';
