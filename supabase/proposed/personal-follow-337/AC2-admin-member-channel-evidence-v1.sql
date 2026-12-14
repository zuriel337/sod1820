-- 14 Dec review revision: the existing aggregate also reports pending members, provider-accepted digests and batches requiring review.
-- AC2-admin-member-channel-evidence-v1.sql
-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026). ONE new READ-ONLY function. Needs ZURIEL's explicit approval of THIS
-- exact file (sha256 is in 00-README.md) under 0.4. REQUIRES C1 (it reads the consent ledger). Independent of C2.
--
-- INTENT. The admin center shows member channels in three tiers per channel and never lets one stand in for the next:
--     preference saved  ->  send recorded  ->  delivery confirmed
-- AGGREGATES ONLY: counts and timestamps. No user id, name, email, phone, endpoint, title or body is selected into the result.
-- delivery_confirmed is {count:null, basis:'UNKNOWN...'} for every channel because no receipt source exists today
-- (notification email: Resend acceptance only, no open pixel or webhook; WhatsApp: Green API idMessage = accepted, no read/delivery receipt in
-- bot_outbox; push: no member-event sender exists). When a receipt source is built, only this one key changes.
--
-- WHY A NEW FUNCTION AND NOT A KEY IN admin_system_health / admin_command_center (read 2.12.2026):
--   admin_system_health (md5 e00bbb9401b8d8fcddef28f6c356d7bd) returns bots.outbox_pending/outbox_failed and communications = status counts of the
--     WHOLE bot_outbox, plus cron health by job name. Nothing per member channel, nothing about preferences or user_notifications.
--   admin_command_center (md5 299d51f7ae21bd9109a1a8bcc74e9f4a) returns traffic, Metatron, counters, recommendations. Nothing about notifications.
--   admin_notify_get (md5 7c0697969db92dac87afb789c75c5cb6) returns rows of the admin_notify table (the ADMIN's own alert channel settings, with targets): wrong audience and not aggregate.
--   Adding a key to admin_system_health would mean re-issuing a ~12 KB function that the health page depends on (replace + md5 guard of that whole body);
--   a new additive function changes no existing object. The admin UI calls it next to admin_system_health (src/lib/visits.js pattern).
--
-- ADMIN CHECK: copied from admin_command_center / admin_wa_candidates (the pattern used by 108 of the 140 public.admin_* functions):
--   if not exists (select 1 from public.users where id=auth.uid() and role='admin') then raise exception 'admin only'; end if;
-- Grants follow admin_wa_candidates: EXECUTE for postgres and authenticated only (no PUBLIC, no anon).
begin;

do $$
begin
  if to_regclass('public.notification_channel_consent') is null
     or coalesce(obj_description(to_regclass('public.notification_channel_consent'), 'pg_class'), '') not like 'C1-channel-consent v1%' then
    raise exception 'AC2 guard: C1 (notification_channel_consent) is not applied: stop';
  end if;
  if (select count(*) from information_schema.columns
       where table_schema = 'public'
         and ((table_name = 'user_notifications' and column_name in ('user_id', 'kind', 'email', 'channels_sent', 'created_at'))
           or (table_name = 'notification_prefs' and column_name in ('user_id', 'channels', 'muted_until'))
           or (table_name = 'push_subscriptions' and column_name in ('user_id'))
           or (table_name = 'wa_account_links' and column_name in ('user_id', 'verified_at', 'phone'))
           or (table_name = 'bot_outbox' and column_name in ('bot', 'done_key', 'status', 'first_at', 'payload'))
           or (table_name = 'users' and column_name in ('id', 'role')))) <> 5 + 3 + 1 + 3 + 5 + 2 then
    raise exception 'AC2 guard: a column this function reads is missing: stop';
  end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public' and p.proname = 'admin_member_channel_evidence_v1'
                and coalesce(obj_description(p.oid, 'pg_proc'), '') not like 'AC2-admin-member-channel-evidence v1%') then
    raise exception 'AC2 guard: public.admin_member_channel_evidence_v1 exists and is not this proposal''s: stop';
  end if;
end $$;

create or replace function public.admin_member_channel_evidence_v1()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $fn$
declare
  ch text;
  v_win      constant interval := interval '30 days';
  v_channels jsonb;
  v_ledger   jsonb;
begin
  if not exists (select 1 from public.users where id = auth.uid() and role = 'admin') then raise exception 'admin only'; end if;

  -- the same three-tier block for every channel
  select coalesce(jsonb_object_agg(x.ch, x.j), '{}'::jsonb) into v_channels
  from (
    select c.ch,
      jsonb_build_object(
        -- TIER 1: a saved preference (notification_prefs.channels). A choice, not a send.
        'preference_saved', jsonb_build_object(
          'members', (select count(*) from public.notification_prefs p
                       where p.user_id is not null and c.ch = any (coalesce(p.channels, '{}'::text[]))),
          'ledger_last_action_grant', (select count(*) from public.notification_prefs p
                       where p.user_id is not null and c.ch = any (coalesce(p.channels, '{}'::text[]))
                         and (select k.action from public.notification_channel_consent k where k.user_id = p.user_id and k.channel = c.ch
                               order by k.created_at desc, k.id desc limit 1) = 'grant'),
          'legacy_without_consent_row', (select count(*) from public.notification_prefs p
                       where p.user_id is not null and c.ch = any (coalesce(p.channels, '{}'::text[]))
                         and not exists (select 1 from public.notification_channel_consent k where k.user_id = p.user_id and k.channel = c.ch)),
          'ledger_revoked_but_still_saved', (select count(*) from public.notification_prefs p
                       where p.user_id is not null and c.ch = any (coalesce(p.channels, '{}'::text[]))
                         and (select k.action from public.notification_channel_consent k where k.user_id = p.user_id and k.channel = c.ch
                               order by k.created_at desc, k.id desc limit 1) = 'revoke')),
        -- TIER 2: the sender recorded a send in user_notifications.channels_sent. The sender's own claim, not a receipt.
        'send_recorded', jsonb_build_object(
          'notifications_30d', (select count(*) from public.user_notifications n
                       where n.created_at > now() - v_win and c.ch = any (n.channels_sent)),
          'recipients_30d', (select count(distinct n.user_id) from public.user_notifications n
                       where n.created_at > now() - v_win and c.ch = any (n.channels_sent) and n.user_id is not null),
          'recipients_without_preference_now', (select count(distinct n.user_id) from public.user_notifications n
                       where n.created_at > now() - v_win and c.ch = any (n.channels_sent) and n.user_id is not null
                         and not exists (select 1 from public.notification_prefs p
                                          where p.user_id = n.user_id and c.ch = any (coalesce(p.channels, '{}'::text[])))),
          'last_recorded_at', (select max(n.created_at) from public.user_notifications n where c.ch = any (n.channels_sent)),
          'basis', case c.ch
                     when 'email'    then 'SENDER_RECORD: Resend accepted the request (notify-reply-email)'
                     when 'whatsapp' then 'SENDER_RECORD: provider accepted the message (outbox_mark_system, bot_outbox.sent_msg_id)'
                     else                 'SENDER_RECORD: member Web Push provider acceptance' end),
        -- TIER 3: delivery confirmed. Nothing in the system can say this today.
        'delivery_confirmed', jsonb_build_object(
          'count', null,
          'basis', case c.ch
                     when 'email'    then 'UNKNOWN: no delivery or open event is stored for notification emails'
                     when 'whatsapp' then 'UNKNOWN: no read or delivery receipt is stored; idMessage only proves the provider accepted the send'
                     else                 'UNKNOWN: no member-event push sender and no receipt exist' end)
      ) as j
    from (values ('email'), ('push'), ('whatsapp')) as c (ch)
  ) x;

  -- channel-specific facts, still aggregates
  v_channels := jsonb_set(v_channels, '{email}', (v_channels -> 'email') || jsonb_build_object(
    'waiting_reply_notifications', jsonb_build_object(
      'eligible_by_preference', (select count(*) from public.user_notifications n
                       where n.kind = 'reply' and n.email is not null and not ('email' = any (n.channels_sent))
                         and exists (select 1 from public.notification_prefs p where p.user_id = n.user_id
                                      and 'email' = any (coalesce(p.channels, '{}'::text[])) and (p.muted_until is null or p.muted_until <= now()))),
      'no_preference', (select count(*) from public.user_notifications n
                       where n.kind = 'reply' and n.email is not null and not ('email' = any (n.channels_sent))
                         and not exists (select 1 from public.notification_prefs p where p.user_id = n.user_id
                                          and 'email' = any (coalesce(p.channels, '{}'::text[])) and (p.muted_until is null or p.muted_until <= now()))))));

  v_channels := jsonb_set(v_channels, '{push}', (v_channels -> 'push') || jsonb_build_object(
    'subscriptions', jsonb_build_object(
      'member_rows', (select count(*) from public.push_subscriptions s where s.user_id is not null),
      'members_with_subscription', (select count(distinct s.user_id) from public.push_subscriptions s where s.user_id is not null),
      'visitor_rows', (select count(*) from public.push_subscriptions s where s.user_id is null)),
    'member_event_sender', 'personal_digest via send-push; requires explicit device consent and activation'));

  v_channels := jsonb_set(v_channels, '{whatsapp}', (v_channels -> 'whatsapp') || jsonb_build_object(
    'linked_members', (select count(distinct l.user_id) from public.wa_account_links l where l.verified_at is not null and coalesce(l.phone, '') ~ '^[0-9]{8,15}$'),
    'preferred_and_linked', (select count(*) from public.notification_prefs p
                       where p.user_id is not null and 'whatsapp' = any (coalesce(p.channels, '{}'::text[]))
                         and exists (select 1 from public.wa_account_links l where l.user_id = p.user_id and l.verified_at is not null and coalesce(l.phone, '') ~ '^[0-9]{8,15}$')),
    'preferred_not_linked', (select count(*) from public.notification_prefs p
                       where p.user_id is not null and 'whatsapp' = any (coalesce(p.channels, '{}'::text[]))
                         and not exists (select 1 from public.wa_account_links l where l.user_id = p.user_id and l.verified_at is not null and coalesce(l.phone, '') ~ '^[0-9]{8,15}$')),
    'queue_30d_by_status', (select coalesce(jsonb_object_agg(q.status, q.n), '{}'::jsonb)
                       from (select o.status, count(*) as n from public.bot_outbox o
                              where o.bot = 'system' and o.done_key like 'un-wa:%' and o.first_at > now() - v_win group by o.status) q),
    'cancelled_on_revoke_30d', (select count(*) from public.bot_outbox o
                       where o.bot = 'system' and o.done_key like 'un-wa:%' and o.first_at > now() - v_win and o.payload ->> 'cancelled' = 'consent_revoke')));

  select coalesce(jsonb_object_agg(g.k, g.n), '{}'::jsonb) into v_ledger
    from (select k.action || ':' || k.channel as k, count(*) as n
            from public.notification_channel_consent k where k.created_at > now() - v_win group by 1) g;

  if to_regclass('public.personal_eligible_337') is not null then
    for ch in select unnest(array['email','push','whatsapp']) loop
      v_channels := jsonb_set(v_channels,array[ch],(v_channels->ch)||jsonb_build_object('digest',jsonb_build_object(
        'eligible_members',(select count(distinct user_id) from public.personal_eligible_337 where channel=ch and state='pending'),
        'accepted_30d',(select count(distinct batch) from public.personal_delivery_337 where channel=ch and state='accepted' and claimed_at>=now()-interval '30 days'),
        'requires_review',(select count(distinct batch) from public.personal_delivery_337 where channel=ch and (state in ('uncertain','rejected') or (state='sending' and claimed_at<now()-interval '20 minutes'))))));
    end loop;
  end if;
  return jsonb_build_object(
    'ok', true,
    'contract', 'admin_member_channel_evidence_v1',
    'generated_at', now(),
    'window_days', 30,
    'members', jsonb_build_object(
      'accounts', (select count(*) from public.users),
      'with_prefs_row', (select count(*) from public.notification_prefs where user_id is not null),
      'muted_now', (select count(*) from public.notification_prefs where user_id is not null and muted_until > now())),
    'channels', v_channels, 'in_app_30d',(select count(*) from public.user_notifications where 'in_app'=any(channels_sent) and created_at>=now()-interval '30 days'),
    'consent_ledger_30d', v_ledger,
    'honesty', 'preference saved is not a send; a recorded send is not a delivery; delivery_confirmed stays null until a receipt source exists');
end $fn$;
comment on function public.admin_member_channel_evidence_v1() is 'AC2-admin-member-channel-evidence v1: admin-only aggregate evidence per member channel (preference / send recorded / delivery confirmed); no personal data';
revoke all on function public.admin_member_channel_evidence_v1() from public, anon, authenticated, service_role;
grant execute on function public.admin_member_channel_evidence_v1() to authenticated;

do $$
begin
  if has_function_privilege('anon', 'public.admin_member_channel_evidence_v1()', 'execute')
     or not has_function_privilege('authenticated', 'public.admin_member_channel_evidence_v1()', 'execute') then
    raise exception 'AC2 post-check: execute grants are not as designed: nothing is committed';
  end if;
end $$;

commit;
