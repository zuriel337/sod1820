-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST SUPABASE (prepared 2.12.2026, read-only discovery with SELECT only).
-- Applies to project linswmnnkjxvweumprav ONLY after ZURIEL's exact approval of this exact file (sha256 in 00-README.md), per CLAUDE.md 0.4.
-- Every file carries an md5 guard (aborts, applies nothing) and has a matching *.rollback.sql. All statements are idempotent.
--
-- D3 ROLLBACK — two blocks, in this order.
--   BLOCK 1 restores cron job 113 'system-watchman-weekly' EXACTLY (schedule '0 8 * * 0', command ' select public.system_watchman_run(false); ' = md5 9269d997611cfec80458c85b715b2d32, 43 chars).
--   BLOCK 2 drops public.fn_admin_daily_digest_v1 and the 'digest:daily' meta row of alert_state (D1's table and the other rows stay).
-- GUARD: block 1 accepts job 113 as D3 left it (or already restored); block 2 accepts the digest function as D3 created it (or already absent).

-- ===================================== BLOCK 1 — CRON RESTORE =====================================
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d3r1$
declare
  v_job bigint;
  v_cmd text;
  v_sched text;
begin
  select jobid, command, schedule into v_job, v_cmd, v_sched from cron.job where jobname = 'system-watchman-weekly';
  if v_job is null then raise exception 'D3 rollback guard: cron job system-watchman-weekly not found: nothing changed'; end if;
  if md5(v_cmd) = '9269d997611cfec80458c85b715b2d32' and v_sched = '0 8 * * 0' then
    raise notice 'D3 rollback block 1: already the original; nothing to do';
    return;
  end if;
  if v_cmd <> 'select public.fn_admin_daily_digest_v1(false);' or v_sched <> '0 5,6 * * *' then
    raise exception 'D3 rollback guard: job 113 is neither as D3 left it nor the original: nothing changed';
  end if;
  perform cron.alter_job(job_id := v_job, schedule := '0 8 * * 0', command := $orig_cron113$ select public.system_watchman_run(false); $orig_cron113$);
  select command, schedule into v_cmd, v_sched from cron.job where jobid = v_job;
  if md5(v_cmd) <> '9269d997611cfec80458c85b715b2d32' or v_sched <> '0 8 * * 0' or not (select active from cron.job where jobid = v_job) then
    raise exception 'D3 rollback check failed: job 113 not restored exactly: nothing is committed';
  end if;
end
$d3r1$;
commit;

-- ===================================== BLOCK 2 — DROP THE DIGEST =====================================
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d3r2$
declare
  v_md5 text;
begin
  select md5(p.prosrc) into v_md5 from pg_proc p where p.oid = to_regprocedure('public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)');
  if v_md5 is not null and v_md5 <> '2d9ec6599d9a44c7d8cf31323b20df4b' then
    raise exception 'D3 rollback guard: the digest function is not the one D3 created (md5 %): nothing changed', v_md5;
  end if;
  if exists (select 1 from cron.job where command ~ 'fn_admin_daily_digest_v1[[:space:]]*\(') then
    raise exception 'D3 rollback guard: a cron job still calls the digest: run block 1 first: nothing changed';
  end if;
end
$d3r2$;

drop function if exists public.fn_admin_daily_digest_v1(boolean, timestamp with time zone, boolean);
delete from public.alert_state where dedupe_key = 'digest:daily';

do $d3r2c$
begin
  if to_regprocedure('public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)') is not null then
    raise exception 'D3 rollback check failed: the digest function remains: nothing is committed';
  end if;
end
$d3r2c$;
commit;
