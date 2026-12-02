-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST SUPABASE (prepared 2.12.2026, read-only discovery with SELECT only).
-- Applies to project linswmnnkjxvweumprav ONLY after ZURIEL's exact approval of this exact file (sha256 in 00-README.md), per CLAUDE.md 0.4.
-- Every file carries an md5 guard (aborts, applies nothing) and has a matching *.rollback.sql. All statements are idempotent.
--
-- D3 — the daily digest. Two SEPARATE blocks; apply block A, check it with the dry-run below, and only then apply block B.
--   BLOCK A  (function only; no behaviour change by itself): public.fn_admin_daily_digest_v1(p_force, p_at, p_dry_run).
--   BLOCK B  (CRON CHANGE, the only statement that changes when messages are sent): job 113 'system-watchman-weekly' (name kept) goes from
--            weekly ('0 8 * * 0', select public.system_watchman_run(false)) to daily ('0 5,6 * * *', select public.fn_admin_daily_digest_v1(false)).
--            pg_cron runs in GMT; 05:00 and 06:00 UTC are 08:00 Israel time in summer and winter, and the function's own gate
--            (local hour = 8, once per local day) makes exactly one of the two runs act. The old weekly pulse and detect_suggestions() move
--            into the Sunday digest, because the old job was the only caller of detect_suggestions().
--            public.system_watchman_run and public.admin_fire_watchman are NOT changed (the manual button keeps working).
-- DRY-RUN after block A (read-only, sends nothing, changes nothing):
--   select public.fn_admin_daily_digest_v1(true, now(), true)->>'text';
-- GUARDS: block A needs D1 (alert_state, fn_alert_gate_v1), notify_admin md5 3995293fe278f5aa5a65cd622d337699, detect_suggestions() and site_pulse(integer) returning jsonb.
--         block B needs block A's function (md5 2d9ec6599d9a44c7d8cf31323b20df4b) and job 113 exactly as read (md5(command) 9269d997611cfec80458c85b715b2d32, schedule '0 8 * * 0', active).
-- ROLLBACK: D3-daily-digest.rollback.sql (restores job 113 exactly, then drops the function and the 'digest:daily' meta row).

-- ===================================== BLOCK A — FUNCTION =====================================
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d3a_guard$
begin
  if to_regclass('public.alert_state') is null or to_regprocedure('public.fn_alert_gate_v1(text,text,integer,numeric,text,numeric)') is null then
    raise exception 'D3 guard: apply D1 first (alert_state / fn_alert_gate_v1 missing): nothing applied';
  end if;
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.notify_admin(text,text)')) is distinct from '3995293fe278f5aa5a65cd622d337699' then
    raise exception 'D3 guard: notify_admin(text,text) changed since it was read (3995293fe278f5aa5a65cd622d337699): nothing applied';
  end if;
  if (select p.prorettype::regtype::text from pg_proc p where p.oid = to_regprocedure('public.detect_suggestions()')) is distinct from 'jsonb'
     or (select p.prorettype::regtype::text from pg_proc p where p.oid = to_regprocedure('public.site_pulse(integer)')) is distinct from 'jsonb' then
    raise exception 'D3 guard: detect_suggestions() / site_pulse(integer) missing or not jsonb: nothing applied';
  end if;
  if to_regclass('public.security_alerts') is null or to_regclass('public.system_suggestions') is null or to_regclass('public.user_notifications') is null
     or to_regclass('cron.job_run_details') is null then
    raise exception 'D3 guard: a source table is missing: nothing applied';
  end if;
end
$d3a_guard$;

create or replace function public.fn_admin_daily_digest_v1(
  p_force boolean default false,
  p_at timestamptz default now(),
  p_dry_run boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $digest$
-- Daily admin digest (ZURIEL 2.12.2026): ONE WhatsApp message per day at 08:00 Asia/Jerusalem through the existing public.notify_admin().
-- Content comes only from existing data: public.alert_state (open / recovered / suppressed repeats), public.work_log (immediate alerts sent
-- since the previous digest), public.security_alerts, cron.job_run_details, public.user_notifications (kind post_watch_daily = the
-- audience-return test), public.system_suggestions (pending decisions) and, on Sundays, the weekly pulse the old system_watchman_run sent.
-- p_force: skip the hour and the once-a-day gate (manual run). p_dry_run: build and RETURN the text, change nothing, send nothing
-- (it also skips detect_suggestions(), which writes). Silent day (nothing news-worthy) = no message.
declare
  c_tz constant text := 'Asia/Jerusalem';
  v_local timestamp := (p_at at time zone 'Asia/Jerusalem');
  v_day date := (p_at at time zone 'Asia/Jerusalem')::date;
  v_meta public.alert_state%rowtype;
  v_since timestamptz;
  v_parts text[] := '{}';
  v_events text[] := '{}';
  v_block text;
  v_n1 integer;
  v_n2 integer;
  v_text text;
  v_test text;
  v_pulse jsonb;
  v_detected jsonb;
  v_sent jsonb;
  v_queued integer := 0;
  v_worth boolean;
begin
  if not p_force and extract(hour from v_local) <> 8 then
    return jsonb_build_object('ok', true, 'sent', false, 'reason', 'not_digest_hour');
  end if;
  if not p_dry_run and not pg_try_advisory_xact_lock(hashtextextended('fn_admin_daily_digest_v1', 0)) then
    return jsonb_build_object('ok', true, 'sent', false, 'reason', 'busy');
  end if;

  select * into v_meta from public.alert_state where dedupe_key = 'digest:daily';
  if found and not p_force and v_meta.payload->>'last_run_day' = v_day::text then
    return jsonb_build_object('ok', true, 'sent', false, 'reason', 'already_ran_today');
  end if;
  v_since := coalesce(v_meta.last_digest_at, p_at - interval '24 hours');
  if v_since >= p_at then v_since := p_at - interval '24 hours'; end if;

  -- 1. open items now (the daily reminder of anything still open)
  begin
    select string_agg('• ' || case dedupe_key when 'egress:sensor_stale' then 'Egress · חיישן תקוע' when 'egress:breach' then 'Egress · חריגת Storage' else dedupe_key end
        || ' — ' || case level when 2 then 'קריטי' else 'אזהרה' end
        || ', פתוח ' || case when (extract(epoch from (p_at - episode_started_at)) / 3600) >= 48 then round((extract(epoch from (p_at - episode_started_at)) / 3600) / 24)::int || ' ימים' when round((extract(epoch from (p_at - episode_started_at)) / 3600))::int = 0 then 'פחות משעה' when round((extract(epoch from (p_at - episode_started_at)) / 3600))::int = 1 then 'שעה' else round((extract(epoch from (p_at - episode_started_at)) / 3600))::int || ' שעות' end
        || ' · נראה ' || occurrences || ' פעמים'
        || case when reopen_count > 0 then ' · נפתח מחדש ' || reopen_count || ' פעמים' else '' end
        || coalesce(' · התראה מיידית אחרונה ' || to_char(last_immediate_at at time zone c_tz, 'DD.MM HH24:MI'), '')
        || case when dedupe_key = 'egress:breach'
                 and exists (select 1 from public.alert_state z where z.dedupe_key = 'egress:sensor_stale' and z.state = 'open')
                then ' · החיישן תקוע כרגע: המצב אינו ידוע' else '' end
        || case when detail is not null then E'\n   ' || left(detail, 200) else '' end,
      E'\n' order by level desc, episode_started_at)
      into v_block
      from public.alert_state where category <> 'digest' and state = 'open';
    if v_block is not null then
      v_parts := array_append(v_parts, E'🔴 פתוח עכשיו\n' || v_block);
      v_events := array_append(v_events, 'open');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «פתוח עכשיו» לא זמין');
  end;

  -- 2. recovered since the previous digest (reported once)
  begin
    select string_agg('• ' || case dedupe_key when 'egress:sensor_stale' then 'Egress · חיישן תקוע' when 'egress:breach' then 'Egress · חריגת Storage' else dedupe_key end || ' — הוסדר ' || to_char(recovered_at at time zone c_tz, 'DD.MM HH24:MI')
        || ' (נמשך ' || case when (coalesce(last_recovered_hours, 0)) >= 48 then round((coalesce(last_recovered_hours, 0)) / 24)::int || ' ימים' when round((coalesce(last_recovered_hours, 0)))::int = 0 then 'פחות משעה' when round((coalesce(last_recovered_hours, 0)))::int = 1 then 'שעה' else round((coalesce(last_recovered_hours, 0)))::int || ' שעות' end || ')',
      E'\n' order by recovered_at)
      into v_block
      from public.alert_state where category <> 'digest' and recovered_note_pending;
    if v_block is not null then
      v_parts := array_append(v_parts, E'✅ הוסדר מאז התמצית הקודמת\n' || v_block);
      v_events := array_append(v_events, 'recovered');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «הוסדר» לא זמין');
  end;

  -- 3. repeats that were NOT sent as alerts
  begin
    select coalesce(sum(suppressed_since_digest), 0)::int,
           string_agg(case dedupe_key when 'egress:sensor_stale' then 'Egress · חיישן תקוע' when 'egress:breach' then 'Egress · חריגת Storage' else dedupe_key end || ' ' || suppressed_since_digest, ' · ' order by dedupe_key) filter (where suppressed_since_digest > 0)
      into v_n1, v_block
      from public.alert_state where category <> 'digest';
    if v_n1 > 0 then
      v_parts := array_append(v_parts, '🔁 חזרות שלא נשלחו כהתראה (בדיקות של 15 דקות) מאז התמצית הקודמת: ' || v_n1 || ' — ' || v_block);
      v_events := array_append(v_events, 'suppressed');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «חזרות» לא זמין');
  end;

  -- 4. immediate alerts that DID go out since the previous digest (work_log, existing rows)
  begin
    select coalesce(sum(n), 0)::int, string_agg(label || ' ' || n, ' · ' order by label)
      into v_n1, v_block
      from (select regexp_replace(regexp_replace(topic, '^🚨\s*', ''), '\s*\(אוטומטי\)\s*$', '') as label, count(*) as n
              from public.work_log
             where topic like '🚨%' and coalesce(status, '') <> 'recovered' and created_at > v_since and created_at <= p_at
             group by 1) s;
    if v_n1 > 0 then
      v_parts := array_append(v_parts, '📨 התראות מיידיות מאז התמצית הקודמת: ' || v_n1 || ' — ' || v_block);
      v_events := array_append(v_events, 'immediate');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «התראות מיידיות» לא זמין');
  end;

  -- 5. security alerts (security_alerts has no severity column and no push path today: new rows are only counted here)
  begin
    select count(*) filter (where ts > v_since and ts <= p_at), count(*) filter (where not coalesce(acked, false))
      into v_n1, v_n2 from public.security_alerts;
    if v_n1 > 0 then
      v_parts := array_append(v_parts, '🛡️ אבטחה — התראות חדשות מאז התמצית הקודמת: ' || v_n1 || ' (פתוחות בסך הכול ' || v_n2 || ')');
      v_events := array_append(v_events, 'security');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «אבטחה» לא זמין');
  end;

  -- 6. scheduled jobs that failed in the last 24h (cron.job_run_details; a persistent failure is visible here every morning)
  begin
    select coalesce(sum(n), 0)::int, string_agg(jobname || ' ×' || n, ' · ' order by n desc, jobname)
      into v_n1, v_block
      from (select j.jobname, count(*) as n
              from cron.job_run_details d join cron.job j on j.jobid = d.jobid
             where d.status = 'failed' and d.start_time > p_at - interval '24 hours' and d.start_time <= p_at
             group by j.jobname order by 2 desc limit 5) s;
    if v_n1 > 0 then
      v_parts := array_append(v_parts, '⏱ משימות מתוזמנות שנכשלו ב־24 השעות האחרונות: ' || v_block);
      v_events := array_append(v_events, 'cron_failed');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «משימות מתוזמנות» לא זמין');
  end;

  -- 7. the audience-return test (kind post_watch_daily): its report body, once a day, here instead of its own WhatsApp message
  begin
    select left(body, 1500) into v_test from public.user_notifications
     where kind = 'post_watch_daily' and created_at > v_since and created_at <= p_at order by created_at desc limit 1;
    if v_test is not null then
      v_parts := array_append(v_parts, E'🧪 ' || v_test);
      v_events := array_append(v_events, 'audience_test');
    elsif exists (select 1 from public.user_notifications where kind = 'post_watch_daily' and created_at > p_at - interval '7 days') then
      v_parts := array_append(v_parts, '🧪 מבחן חזרת קהל — עמך ישראל: לא נוצר דוח חדש מאז התמצית הקודמת');
      v_events := array_append(v_events, 'audience_test_missing');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «מבחן חזרת קהל» לא זמין');
  end;

  -- 8. weekly pulse, Sundays only (the cadence of the old system-watchman-weekly job; detect_suggestions() is only called from here now)
  begin
    if extract(dow from v_local) = 0 then
      if not p_dry_run then
        begin v_detected := public.detect_suggestions(); exception when others then v_detected := null; end;
      end if;
      v_pulse := coalesce(public.site_pulse(7), '{}'::jsonb);
      v_parts := array_append(v_parts, concat_ws(E'\n', '🧠 דופק סוד 1820 · 7 ימים',
        format('🤖 ניתוחי AI: %s', coalesce(v_pulse->>'ai_analyses', '0')),
        format('🔬 המשיכו לחקור: %s%% · הוסיפו למחקר: %s%%', coalesce(v_pulse->>'ai_continue_rate', '0'), coalesce(v_pulse->>'ai_research_rate', '0')),
        format('🌌 ממצאים חדשים: %s · גשרי שפה: %s', coalesce(v_pulse->>'new_findings', '0'), coalesce(v_pulse->>'new_bridges', '0')),
        format('✍️ ממתינים לדירוג: %s', coalesce(v_pulse->>'pending_ratings', '0'))));
      v_events := array_append(v_events, 'weekly_pulse');
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «דופק שבועי» לא זמין');
  end;

  -- 9. decisions waiting for ZURIEL (system_suggestions pending): the count always, the top three, and what is new
  begin
    select count(*), count(*) filter (where created_at > v_since and created_at <= p_at) into v_n1, v_n2
      from public.system_suggestions where status = 'pending';
    if v_n1 > 0 then
      select string_agg('• ' || left(title, 90) || coalesce(' (' || confidence || '%)', ''), E'\n' order by confidence desc nulls last, created_at desc)
        into v_block
        from (select title, confidence, created_at from public.system_suggestions where status = 'pending'
               order by confidence desc nulls last, created_at desc limit 3) t;
      v_parts := array_append(v_parts, '🧠 ממתין להחלטה: ' || v_n1 || ' המלצות מערכת (' || v_n2 || ' חדשות מאז התמצית הקודמת). מובילות:' || E'\n' || v_block);
      if v_n2 > 0 then v_events := array_append(v_events, 'pending_new'); end if;
    end if;
  exception when others then
    v_parts := array_append(v_parts, '⚠️ המקטע «המלצות מערכת» לא זמין');
  end;

  v_worth := coalesce(array_length(v_events, 1), 0) > 0;
  if cardinality(v_parts) = 0 then v_parts := array_append(v_parts, '✅ אין פריטים פתוחים או חדשים'); end if;
  v_text := '📋 תמצית יומית — סוד 1820 · ' || to_char(v_day, 'DD.MM.YYYY') || E'\n\n'
         || array_to_string(v_parts, E'\n\n') || E'\n\n👉 https://sod1820.co.il/2029/control';
  if length(v_text) > 3500 then v_text := left(v_text, 3450) || E'\n…(קוצר)'; end if;

  if p_dry_run then
    return jsonb_build_object('ok', true, 'sent', false, 'dry_run', true, 'would_send', v_worth or p_force, 'sections', to_jsonb(v_events),
                              'chars', length(v_text), 'since', v_since, 'text', v_text);
  end if;

  if not v_worth and not p_force then
    insert into public.alert_state (dedupe_key, category, state, level, payload)
    values ('digest:daily', 'digest', 'meta', 0, jsonb_build_object('last_run_day', v_day::text, 'last_run_result', 'silent'))
    on conflict (dedupe_key) do update set payload = public.alert_state.payload || jsonb_build_object('last_run_day', v_day::text, 'last_run_result', 'silent'),
                                           updated_at = now();
    return jsonb_build_object('ok', true, 'sent', false, 'reason', 'nothing_worth_reporting');
  end if;

  v_sent := public.notify_admin(v_text, null);
  v_queued := coalesce((v_sent->>'queued')::int, 0);
  if v_queued = 0 then
    return jsonb_build_object('ok', false, 'sent', false, 'reason', 'enqueue_failed', 'notify', v_sent);
  end if;

  -- the digest consumed what it reported
  update public.alert_state set suppressed_since_digest = 0, recovered_note_pending = false, updated_at = now()
   where category <> 'digest' and (suppressed_since_digest <> 0 or recovered_note_pending);
  insert into public.alert_state (dedupe_key, category, state, level, last_digest_at, payload)
  values ('digest:daily', 'digest', 'meta', 0, p_at,
          jsonb_build_object('last_run_day', v_day::text, 'last_sent_day', v_day::text, 'last_run_result', 'sent', 'chars', length(v_text), 'sections', to_jsonb(v_events)))
  on conflict (dedupe_key) do update set last_digest_at = excluded.last_digest_at, payload = public.alert_state.payload || excluded.payload, updated_at = now();

  return jsonb_build_object('ok', true, 'sent', true, 'queued', v_queued, 'sections', to_jsonb(v_events), 'chars', length(v_text));
end;
$digest$;
revoke all on function public.fn_admin_daily_digest_v1(boolean, timestamp with time zone, boolean) from public, anon, authenticated;
comment on function public.fn_admin_daily_digest_v1(boolean, timestamp with time zone, boolean) is 'Daily admin digest (ZURIEL 2.12.2026): one notify_admin() message at 08:00 Asia/Jerusalem from alert_state, work_log, security_alerts, cron failures, the audience-return test and pending suggestions. p_dry_run returns the text without sending.';

do $d3a_check$
begin
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)')) <> '2d9ec6599d9a44c7d8cf31323b20df4b' then
    raise exception 'D3 check failed: digest function is not the proposed one: nothing is committed';
  end if;
  if has_function_privilege('anon', 'public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)', 'execute')
     or has_function_privilege('authenticated', 'public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)', 'execute') then
    raise exception 'D3 check failed: a client role can execute the digest: nothing is committed';
  end if;
end
$d3a_check$;
commit;

-- ===================================== BLOCK B — CRON CHANGE (separate statement block) =====================================
-- Apply only after block A and a reviewed dry-run. This is the statement that changes WHEN messages are sent.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $d3b$
declare
  v_job bigint;
  v_cmd text;
  v_sched text;
begin
  if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure('public.fn_admin_daily_digest_v1(boolean,timestamp with time zone,boolean)')) is distinct from '2d9ec6599d9a44c7d8cf31323b20df4b' then
    raise exception 'D3 block B guard: apply block A first (digest function missing or different): nothing applied';
  end if;
  select jobid, command, schedule into v_job, v_cmd, v_sched from cron.job where jobname = 'system-watchman-weekly';
  if v_job is null then raise exception 'D3 block B guard: cron job system-watchman-weekly not found: nothing applied'; end if;
  if v_cmd = 'select public.fn_admin_daily_digest_v1(false);' and v_sched = '0 5,6 * * *' then
    raise notice 'D3 block B: already applied; nothing to do';
    return;
  end if;
  if md5(v_cmd) <> '9269d997611cfec80458c85b715b2d32' or v_sched <> '0 8 * * 0' or not (select active from cron.job where jobid = v_job) then
    raise exception 'D3 block B guard: job 113 is not as read on 2.12.2026 (command md5 9269d997611cfec80458c85b715b2d32, schedule 0 8 * * 0, active): nothing applied';
  end if;
  perform cron.alter_job(job_id := v_job, schedule := '0 5,6 * * *', command := 'select public.fn_admin_daily_digest_v1(false);');
  select command, schedule into v_cmd, v_sched from cron.job where jobid = v_job;
  if v_cmd <> 'select public.fn_admin_daily_digest_v1(false);' or v_sched <> '0 5,6 * * *' or not (select active from cron.job where jobid = v_job) then
    raise exception 'D3 block B check failed: job 113 is not as intended: nothing is committed';
  end if;
end
$d3b$;
commit;
