-- C2-email-gate.sql
-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026). A FUNCTION + TRIGGER change to project linswmnnkjxvweumprav.
-- Needs ZURIEL's explicit approval of THIS exact file (sha256 is in 00-README.md) under 0.4. REQUIRES C1 to be applied first.
--
-- PROBLEM (read-only evidence, 2.12.2026). Cron job 120 `reply-email-auto` (every 30 min) calls edge function notify-reply-email, which selects
-- every user_notifications row kind='reply' with an email and without 'email' in channels_sent (PostgREST, service role), claims it by
-- PATCHing channels_sent and sends through Resend. It never reads notification_prefs. In the last 30 days: 72 reply emails, 10 recipients,
-- 3 of them with an email preference saved.
--
-- WHAT THIS FILE DOES (stage 1, SQL only; no edge function is touched and nothing is deployed):
--   (a) fn_notification_channel_allowed_v1(user, channel, notification_created_at): the ONE definition of "may this channel be used for this member":
--         prefs.channels contains the channel AND not muted AND the ledger (C1) does not say the last action was a revoke
--         AND (if the member has a ledger grant) the notification was created AT OR AFTER that grant (consent is prospective: switching
--         a channel on never releases old messages).
--       Members who saved the channel before C1 and have NO ledger row are allowed as before (prefs is the authority when the ledger is silent);
--       AC2 reports them as legacy_without_consent_row.
--   (b) a BEFORE UPDATE trigger on user_notifications that fires ONLY when 'email' is newly added to channels_sent (the claim PATCH of
--       notify-reply-email) and returns NULL (skips that one UPDATE) unless (a) allows it. The edge function then sees an empty PATCH result,
--       reports "dup" and does not send. Every OTHER update of channels_sent (the in_app default, 'whatsapp' recorded by outbox_mark_system,
--       the revert PATCH after a failed send) is untouched. Every send that does go out is still recorded in channels_sent by the same claim.
--   (c) notification_email_targets_v1(p_limit): service_role-only RPC returning exactly the rows notify-reply-email may send. It is used by
--       the edge diff (C2-notify-reply-email.diff, STAGE 2, requires deploy_edge_function approval) so held rows stop being re-selected.
--
-- LIMIT OF STAGE 1 (do not skip this): the deployed function still selects held rows every 30 minutes (oldest first, first 100). Held rows never
-- leave its queue, so after roughly 100 held rows the newest eligible mails could starve (rate seen: ~66 held per 30 days -> ~45 days).
-- Stage 2 (the edge diff) removes that. Until then there is no unconsented send; the cost is wasted PATCH calls.
--
-- WHAT IT DOES NOT DO. Does not change cron, secrets, the edge function, notify_on_contribution, dispatch or any in-app behaviour. In-app
-- notifications are untouched. It does not decide the fate of the 7 members who got emails without consent: see C2-sender-gates.md.
-- IDEMPOTENT. ROLLBACK: C2-email-gate.rollback.sql.
begin;

do $$
declare k text; v text; v_trg text;
  v_expect constant jsonb := jsonb_build_object(
    'fn_user_notification_wa_project()',                             '935373b5ec737523b9e45b7930687046',
    'outbox_mark_system(text,text,text)',                            '45c3bcec90e9e2c6bdf184a539a3d62d');
begin
  for k in select jsonb_object_keys(v_expect) loop
    select md5(pg_get_functiondef(to_regprocedure('public.' || k))) into v;
    if v is distinct from (v_expect ->> k) then
      raise exception 'C2 guard: public.% has md5 % but this proposal was written against %: stop, nothing is changed', k, coalesce(v, '<missing>'), (v_expect ->> k);
    end if;
  end loop;

  -- C1 must be there (the ledger and its marker)
  if to_regclass('public.notification_channel_consent') is null
     or coalesce(obj_description(to_regclass('public.notification_channel_consent'), 'pg_class'), '') not like 'C1-channel-consent v1%' then
    raise exception 'C2 guard: C1 (notification_channel_consent) is not applied: stop';
  end if;

  -- the only trigger on user_notifications today is the whatsapp projection (AFTER INSERT); ours is the only addition we expect
  select string_agg(tgname, ',' order by tgname) into v_trg from pg_trigger where tgrelid = 'public.user_notifications'::regclass and not tgisinternal;
  if v_trg not in ('trg_user_notification_wa_project', 'trg_user_notification_email_gate_v1,trg_user_notification_wa_project') then
    raise exception 'C2 guard: unexpected trigger set on user_notifications (%): stop', coalesce(v_trg, '<none>');
  end if;
  -- (pg_get_triggerdef qualifies the function name only when public is not on the session search_path; normalise that one difference)
  if replace(pg_get_triggerdef((select oid from pg_trigger where tgrelid = 'public.user_notifications'::regclass and tgname = 'trg_user_notification_wa_project')),
             'EXECUTE FUNCTION public.', 'EXECUTE FUNCTION ')
       is distinct from 'CREATE TRIGGER trg_user_notification_wa_project AFTER INSERT ON public.user_notifications FOR EACH ROW EXECUTE FUNCTION fn_user_notification_wa_project()' then
    raise exception 'C2 guard: trg_user_notification_wa_project is not as expected: stop';
  end if;

  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public'
                and p.proname in ('fn_notification_channel_allowed_v1', 'notification_email_targets_v1', 'fn_user_notification_email_gate_v1')
                and coalesce(obj_description(p.oid, 'pg_proc'), '') not like 'C2-email-gate v1%') then
    raise exception 'C2 guard: a function with one of this proposal''s names already exists and is not this proposal''s: stop';
  end if;
end $$;

-- (a) the single definition of "allowed". STABLE, owner-only: callable by the trigger and by the RPC below, not by any API role.
create or replace function public.fn_notification_channel_allowed_v1(p_user uuid, p_channel text, p_created timestamptz default null)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select p_user is not null
     and exists (select 1 from public.notification_prefs np
                  where np.user_id = p_user
                    and p_channel = any (coalesce(np.channels, '{}'::text[]))
                    and (np.muted_until is null or np.muted_until <= now()))
     and coalesce((select k.action from public.notification_channel_consent k
                    where k.user_id = p_user and k.channel = p_channel
                    order by k.created_at desc, k.id desc limit 1), 'grant') = 'grant'
     and (p_created is null
          or p_created >= coalesce((select max(k.created_at) from public.notification_channel_consent k
                                     where k.user_id = p_user and k.channel = p_channel and k.action = 'grant'), '-infinity'::timestamptz));
$fn$;
comment on function public.fn_notification_channel_allowed_v1(uuid, text, timestamptz) is 'C2-email-gate v1: prefs.channels + not muted + ledger not revoked + notification not older than the last grant';
revoke all on function public.fn_notification_channel_allowed_v1(uuid, text, timestamptz) from public, anon, authenticated, service_role;

-- (b) the DB-side gate on the claim PATCH
create or replace function public.fn_user_notification_email_gate_v1() returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  -- the WHEN clause of the trigger means we only get here when 'email' was just added to channels_sent
  if new.user_id is null or not public.fn_notification_channel_allowed_v1(new.user_id, 'email', new.created_at) then
    return null;   -- skip this UPDATE: the claimer's PATCH returns [] and it does not send
  end if;
  return new;
end $fn$;
comment on function public.fn_user_notification_email_gate_v1() is 'C2-email-gate v1: blocks recording an email send for a member who has not allowed the email channel';
revoke all on function public.fn_user_notification_email_gate_v1() from public, anon, authenticated, service_role;

drop trigger if exists trg_user_notification_email_gate_v1 on public.user_notifications;
create trigger trg_user_notification_email_gate_v1
  before update of channels_sent on public.user_notifications
  for each row
  when (('email' = any (new.channels_sent)) and not ('email' = any (old.channels_sent)))
  execute function public.fn_user_notification_email_gate_v1();

-- (c) the target list for stage 2 (service role only)
create or replace function public.notification_email_targets_v1(p_limit integer default 100)
returns table (id uuid, email text, title text, body text, link text, channels_sent text[])
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select n.id, n.email, n.title, n.body, n.link, n.channels_sent
    from public.user_notifications n
   where n.kind = 'reply'
     and n.email is not null
     and not ('email' = any (n.channels_sent))
     and public.fn_notification_channel_allowed_v1(n.user_id, 'email', n.created_at)
   order by n.created_at asc
   limit least(greatest(coalesce(p_limit, 100), 1), 500)
$fn$;
comment on function public.notification_email_targets_v1(integer) is 'C2-email-gate v1: the reply notifications notify-reply-email may email (service role only)';
revoke all on function public.notification_email_targets_v1(integer) from public, anon, authenticated, service_role;
grant execute on function public.notification_email_targets_v1(integer) to service_role;

do $$
declare k text; v text;
  v_expect constant jsonb := jsonb_build_object(
    'fn_user_notification_wa_project()', '935373b5ec737523b9e45b7930687046',
    'outbox_mark_system(text,text,text)', '45c3bcec90e9e2c6bdf184a539a3d62d');
begin
  for k in select jsonb_object_keys(v_expect) loop
    select md5(pg_get_functiondef(to_regprocedure('public.' || k))) into v;
    if v is distinct from (v_expect ->> k) then raise exception 'C2 post-check: public.% changed: nothing is committed', k; end if;
  end loop;
  if has_function_privilege('anon', 'public.notification_email_targets_v1(integer)', 'execute')
     or has_function_privilege('authenticated', 'public.notification_email_targets_v1(integer)', 'execute')
     or has_function_privilege('authenticated', 'public.fn_notification_channel_allowed_v1(uuid,text,timestamptz)', 'execute')
     or not has_function_privilege('service_role', 'public.notification_email_targets_v1(integer)', 'execute') then
    raise exception 'C2 post-check: execute grants are not as designed: nothing is committed';
  end if;
end $$;

commit;
