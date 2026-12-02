-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST SUPABASE (prepared 2.12.2026, read-only discovery with SELECT only).
-- Applies to project linswmnnkjxvweumprav ONLY after ZURIEL's exact approval of this exact file (sha256 in 00-README.md), per CLAUDE.md 0.4.
-- Every file carries an md5 guard (aborts, applies nothing) and has a matching *.rollback.sql. All statements are idempotent.
--
-- D2 — audience-return test ("מבחן חזרת קהל", cron job ti-post-37034-daily-watch) moves from WhatsApp-immediate to the daily digest.
-- FINDING (measured 2.12.2026, 30 days, counts only): the 60 messages are TWO per day, not one: 30 'ti-watch:' rows written explicitly by the
-- cron command and 30 'un-wa:' rows written by trigger trg_user_notification_wa_project (fn_user_notification_wa_project) because the admin's
-- notification_prefs carry channel 'whatsapp' and the notification's source_topic is 'traffic_intelligence'. D2 stops both, with no function change:
--   F1  source_topic 'traffic_intelligence' -> 'admin:post_watch_daily'. The existing trigger gate ("admin:* notifications need the matching
--       admin:* topic opt-in") then skips the projection, because the admin has not opted into that topic. (To get it back immediately one day,
--       add that topic to notification_prefs.topics; nothing else to change.)
--   F2  the explicit bot_outbox insert is removed ('ti-watch:' key).
--   F3  the analytics_cache delivery record says whatsapp_route='daily_digest' (audit), whatsapp_enqueued=false.
--   F0  the hourly job's gate hour 09 -> 07..09 (first run wins via the dedupe key) so the report exists before the 08:00 digest of the same day.
-- UNCHANGED: the report computation, the in-app notification (user_notifications row, kind post_watch_daily, still read in the app), the dedupe key,
-- the schedule ('0 * * * *'), all other columns. The digest (D3) picks the row up (kind = 'post_watch_daily').
-- NOTE on F0: if D2 is applied between 07:00 and 09:00 Israel time, today's run is not lost (the window now covers 07-09).
-- GUARD: cron.job 'ti-post-37034-daily-watch' must have md5(command) = ae327e8b102b27547f157e34e38c2ed9 (read 2.12.2026, 12921 chars) [or b45f26ee40ce7f9d9b1719f7b86288d4 = already applied];
--        fn_user_notification_wa_project must still have md5 c5e685530d0c993cbd3ceb523b9fd1c4 (the gate this relies on); every fragment must occur exactly once;
--        the result must have md5 b45f26ee40ce7f9d9b1719f7b86288d4, else nothing is changed. The change goes through cron.alter_job (schedule, name, active untouched).
-- ROLLBACK: D2-audience-return-test-to-digest.rollback.sql (the exact original command embedded).
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d2$
declare
  v_job bigint;
  v_cur text;
  v_new text;
  f0o constant text := $f0o$IF extract(hour from (v_now at time zone 'Asia/Jerusalem'))<>9 THEN RETURN; END IF;$f0o$;
  f0n constant text := $f0n$IF extract(hour from (v_now at time zone 'Asia/Jerusalem')) NOT IN (7,8,9) THEN RETURN; END IF; -- D2 (2.12.2026): window 07-09 (was 09 only) so the report exists before the 08:00 digest; the dedupe key makes later hours no-ops$f0n$;
  f1o constant text := $f1o$'/amcha-israel-party-melech-hamashiach','traffic_intelligence','post:37034:'$f1o$;
  f1n constant text := $f1n$'/amcha-israel-party-melech-hamashiach','admin:post_watch_daily','post:37034:'$f1n$;
  f2o constant text := $f2o$    insert into public.bot_outbox(done_key,bot,chat_id,reply) values ('ti-watch:'||v_key||':'||v_target,'system',v_target,v_body) on conflict (done_key) do nothing;
    v_enqueued:=FOUND;
$f2o$;
  f2n constant text := $f2n$    -- D2 (ZURIEL 2.12.2026): no immediate WhatsApp for this test; the daily digest (fn_admin_daily_digest_v1) carries the report.
    v_enqueued:=false;
$f2n$;
  f3o constant text := $f3o$'whatsapp_enqueued',v_enqueued,$f3o$;
  f3n constant text := $f3n$'whatsapp_enqueued',v_enqueued,'whatsapp_route','daily_digest',$f3n$;
begin
  select jobid, command into v_job, v_cur from cron.job where jobname = 'ti-post-37034-daily-watch';
  if v_job is null then raise exception 'D2 guard: cron job ti-post-37034-daily-watch not found: nothing applied'; end if;
  if md5(v_cur) = 'b45f26ee40ce7f9d9b1719f7b86288d4' then
    raise notice 'D2: already applied (command md5 b45f26ee40ce7f9d9b1719f7b86288d4); nothing to do';
    return;
  end if;
  if md5(v_cur) <> 'ae327e8b102b27547f157e34e38c2ed9' then
    raise exception 'D2 guard: job command md5 % differs from the one read on 2.12.2026 (ae327e8b102b27547f157e34e38c2ed9): nothing applied', md5(v_cur);
  end if;
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.fn_user_notification_wa_project()')) is distinct from 'c5e685530d0c993cbd3ceb523b9fd1c4' then
    raise exception 'D2 guard: fn_user_notification_wa_project changed since it was read (c5e685530d0c993cbd3ceb523b9fd1c4): nothing applied';
  end if;

  v_new := v_cur;
  -- each fragment must occur exactly once
  if (length(v_new) - length(replace(v_new, f0o, ''))) / length(f0o) <> 1
     or (length(v_new) - length(replace(v_new, f1o, ''))) / length(f1o) <> 1
     or (length(v_new) - length(replace(v_new, f2o, ''))) / length(f2o) <> 1
     or (length(v_new) - length(replace(v_new, f3o, ''))) / length(f3o) <> 1 then
    raise exception 'D2 guard: a fragment does not occur exactly once: nothing applied';
  end if;
  v_new := replace(replace(replace(replace(v_new, f0o, f0n), f1o, f1n), f2o, f2n), f3o, f3n);
  if md5(v_new) <> 'b45f26ee40ce7f9d9b1719f7b86288d4' then
    raise exception 'D2 guard: result md5 % is not the reviewed b45f26ee40ce7f9d9b1719f7b86288d4: nothing applied', md5(v_new);
  end if;

  perform cron.alter_job(job_id := v_job, command := v_new);

  select command into v_cur from cron.job where jobid = v_job;
  if md5(v_cur) <> 'b45f26ee40ce7f9d9b1719f7b86288d4' then raise exception 'D2 check failed: stored command md5 %: nothing is committed', md5(v_cur); end if;
  if (select schedule from cron.job where jobid = v_job) <> '0 * * * *' or not (select active from cron.job where jobid = v_job) then
    raise exception 'D2 check failed: schedule/active changed: nothing is committed';
  end if;
end
$d2$;
commit;
