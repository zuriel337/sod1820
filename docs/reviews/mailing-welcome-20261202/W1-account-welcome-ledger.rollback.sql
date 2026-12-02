-- W1-account-welcome-ledger.rollback.sql
-- PROPOSAL ONLY: NOT APPLIED. Needs ZURIEL's explicit approval of THIS exact file (sha256 in 00-README.md).
-- Removes exactly the objects W1-account-welcome-ledger.sql created and nothing else. It never touches subscribers, email_events rows,
-- handle_new_user, triggers, cron jobs or edge functions.
--
-- ORDER. Roll back in reverse of the apply: (1) the cron job account-welcome-auto (W3 rollback), (2) the edge function notify-account-welcome
-- (delete it or leave it unscheduled: without the RPCs it answers an error and sends nothing), (3) E2 welcome-backfill (redeploy the as-read source:
-- the proposed E2 reads the ledger and fails closed once the table is gone), then this file.
-- This file refuses to run while the cron job exists, and refuses to drop a ledger that has rows unless the session sets sod.allow_ledger_drop = 'yes'
-- (after the rows are archived: a ledger row is the only proof that an account was already greeted; dropping it would let a re-created ledger greet again).
begin;

do $$
declare
  v_rows bigint := 0;
begin
  if to_regclass('cron.job') is not null and exists (select 1 from cron.job where jobname = 'account-welcome-auto') then
    raise exception 'W1 rollback: the cron job account-welcome-auto still exists: unschedule it first (W3 rollback): stop';
  end if;
  if to_regclass('public.account_welcome_ledger') is not null then
    if coalesce(obj_description(to_regclass('public.account_welcome_ledger'), 'pg_class'), '') not like 'W1-account-welcome v1%' then
      raise exception 'W1 rollback: public.account_welcome_ledger is not this proposal''s table: stop';
    end if;
    execute 'select count(*) from public.account_welcome_ledger' into v_rows;
    if v_rows > 0 and coalesce(current_setting('sod.allow_ledger_drop', true), '') <> 'yes' then
      raise exception 'W1 rollback: the ledger holds % rows (proof that accounts were already greeted); archive them, then set sod.allow_ledger_drop=yes: stop', v_rows;
    end if;
  end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public'
                and p.proname in ('account_welcome_cutoff_v1', 'fn_account_welcome_verdicts_v1', 'account_welcome_claim_v1',
                                  'account_welcome_finish_v1', 'account_welcome_dry_run_v1', 'account_welcome_status_v1')
                and coalesce(obj_description(p.oid, 'pg_proc'), '') not like 'W1-account-welcome v1%') then
    raise exception 'W1 rollback: a function with one of this proposal''s names is not this proposal''s: stop';
  end if;
end $$;

drop function if exists public.account_welcome_status_v1();
drop function if exists public.account_welcome_dry_run_v1(timestamptz);
drop function if exists public.account_welcome_finish_v1(uuid, text, integer, text);
drop function if exists public.account_welcome_claim_v1(integer);
drop function if exists public.fn_account_welcome_verdicts_v1(timestamptz);
drop function if exists public.account_welcome_cutoff_v1();
drop table    if exists public.account_welcome_ledger;
-- email_events rows with campaign 'account_welcome' (counts, no address) are history and are left as they are.

commit;
