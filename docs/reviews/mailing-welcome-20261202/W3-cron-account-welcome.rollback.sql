-- W3-cron-account-welcome.rollback.sql
-- PROPOSAL ONLY: NOT APPLIED. A CRON change: needs ZURIEL's explicit approval of THIS exact file (sha256 in 00-README.md).
-- Removes the one job W3 created. It touches no other job. Safe to repeat.
begin;
select cron.unschedule(jobid) from cron.job where jobname = 'account-welcome-auto';
do $$
begin
  if exists (select 1 from cron.job where jobname = 'account-welcome-auto') then raise exception 'W3 rollback post-check: the job still exists: rolled back'; end if;
end $$;
commit;
