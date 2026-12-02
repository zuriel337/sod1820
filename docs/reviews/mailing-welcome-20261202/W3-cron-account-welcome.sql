-- W3-cron-account-welcome.sql
-- PROPOSAL ONLY: NOT APPLIED, NOT RUN ANYWHERE EXCEPT AGAINST STUB cron/vault/net SCHEMAS in the isolated test (it needs pg_cron, pg_net and the vault, which production has:
-- pg_cron 1.6.4, pg_net 0.20.3, supabase_vault 0.3.1, read 2.12.2026). A CRON change: needs ZURIEL's explicit approval of THIS exact file (sha256 in 00-README.md).
--
-- Schedules ONE new job, account-welcome-auto, every 10 minutes: POST to the edge function notify-account-welcome (E1) with the existing vault secret FB_ADMIN_KEY in
-- the header x-fb-admin-key, exactly the shape of the existing cron job 120 reply-email-auto. It changes no existing job (118 welcome-auto-new and 120 reply-email-auto
-- are pinned by the md5 of their command, read 2.12.2026) and creates no secret.
-- Apply only AFTER W1 (the RPCs) and E1 (the function) exist, and after one manual dry run (?dry=1) of E1 showed the expected counts.
-- Kill switch: unschedule (W3 rollback) or select cron.alter_job(job_id, active := false) - nothing else is needed; the function sends nothing unless called.
begin;

do $$
declare
  v_cmd text;
begin
  if to_regprocedure('public.account_welcome_claim_v1(integer)') is null or to_regprocedure('public.account_welcome_finish_v1(uuid,text,integer,text)') is null then
    raise exception 'W3 guard: W1 is not applied (claim/finish RPCs missing): stop';
  end if;
  select md5(command) into v_cmd from cron.job where jobid = 118 and jobname = 'welcome-auto-new';
  if v_cmd is distinct from 'ff9ed0281882fb66753766e5f192e1c1' then raise exception 'W3 guard: cron job 118 welcome-auto-new is not what this proposal was written against (%): stop', coalesce(v_cmd, '<missing>'); end if;
  select md5(command) into v_cmd from cron.job where jobid = 120 and jobname = 'reply-email-auto';
  if v_cmd is distinct from '62764d11153dac3322433ef18e0a8595' then raise exception 'W3 guard: cron job 120 reply-email-auto is not what this proposal was written against (%): stop', coalesce(v_cmd, '<missing>'); end if;
  if not exists (select 1 from vault.decrypted_secrets where name = 'FB_ADMIN_KEY' and nullif(decrypted_secret, '') is not null) then
    raise exception 'W3 guard: the vault secret FB_ADMIN_KEY is missing: stop';
  end if;
end $$;

-- idempotent: re-applying replaces the job, it never creates a second one
select cron.unschedule(jobid) from cron.job where jobname = 'account-welcome-auto';
select cron.schedule(
  'account-welcome-auto',
  '*/10 * * * *',
  $cmd$ with s as (select decrypted_secret as key from vault.decrypted_secrets where name='FB_ADMIN_KEY' order by created_at desc limit 1) select net.http_post(url:='https://linswmnnkjxvweumprav.supabase.co/functions/v1/notify-account-welcome?max=20',headers:=jsonb_build_object('Content-Type','application/json','x-fb-admin-key',s.key),body:='{}'::jsonb) from s where nullif(s.key,'') is not null; $cmd$
);

do $$
begin
  if (select count(*) from cron.job where jobname = 'account-welcome-auto' and active) <> 1 then raise exception 'W3 post-check: expected exactly one active account-welcome-auto job: rolled back'; end if;
end $$;

commit;
