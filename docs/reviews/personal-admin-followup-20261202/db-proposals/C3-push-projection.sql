-- C3-push-projection.sql
-- *** SPEC ONLY. THIS FILE REFUSES TO RUN. *** NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026).
-- There is NO safe way to project a member notification to browser push using only objects that exist today. The reasons are facts
-- read from production (2.12.2026), listed first; the design that WOULD work follows; a DRAFT of its SQL half is at the end, behind a guard
-- that makes the whole file fail if anyone tries to apply it. Nothing here may be deployed or applied without a new, separate approval
-- of an exact file; the edge-function half needs deploy_edge_function approval and a cron change needs its own approval.
--
-- ============================== WHAT EXISTS (read-only evidence) ==============================
--  1. No push outbox or queue table. information_schema scan for %push% / %outbox% / %consent%: push_subscriptions and bot_outbox only.
--  2. bot_outbox is the WHATSAPP system outbox: chat_id is NOT NULL and is a WhatsApp chat id; outbox_claim_system claims only bot in
--     ('system','link-code'); wa-system-outbox sends through Green API. Writing push rows there (bot='push') would not be drained by anything,
--     and admin_system_health counts every pending/failed bot_outbox row, so it would pollute the admin evidence. REJECTED.
--  3. Edge function send-push (live version 12; sha256 of the source as read = 6080616c11a031b844f4b84a48b7c0d0042059a3039b04809d094613c01afa8b,
--     saved in evidence/send-push.index.ts.as-read; the repo copy supabase/functions/send-push/index.ts differs from live in two comment lines and the
--     default title "סוד1820" vs "סוד 1820"):
--       * authorized only by body.admin_key == PUSH_ADMIN_KEY (an edge env secret; the vault holds ONLY FB_ADMIN_KEY, so no cron or trigger can present it)
--         or an admin user's JWT;
--       * selects EVERY row of push_subscriptions, filters only by topic and mute, and sends to all matches: it has no per-user or per-notification target;
--       * never reads prefs.channels (no 'push' consent check) and never writes user_notifications.channels_sent.
--     A pg_net call to it from a trigger would broadcast. REJECTED.
--  4. Nothing triggers it for a member event: cron.job has no entry that mentions send-push; no public function source mentions send-push
--     (push_subscription_upsert/delete, push_sub_list/count, export_my_data, erasure, delete_my_account, refresh_daily_kpi mention the TABLE only).
--  5. Production today: 0 member rows with 'push' in prefs.channels, 2 members with a push subscription, 0 notifications with 'push' in channels_sent.
--  6. wa-system-outbox and notify-reply-email are the two existing "pull" senders; both are called by cron with the vault key FB_ADMIN_KEY in the
--     header x-fb-admin-key. That is the pattern to copy.
--
-- ============================== THE DESIGN THAT WOULD WORK (needs an edge deploy) ==============================
--  DB (this file, draft below; reuses C2's fn_notification_channel_allowed_v1 so email and push obey one rule):
--     notification_push_targets_v1(p_limit)      -> notification rows that may be pushed now (consent + not muted + has a subscription + not already pushed + fresh)
--     notification_push_subscriptions_v1(p_user)  -> THAT member's own subscription keys (service role only)
--     notification_push_claim_v1(p_id)            -> adds 'push' to channels_sent if still allowed and not present (at-most-once, like the email claim)
--     notification_push_release_v1(p_id)          -> removes 'push' again when no subscription accepted the send
--  EDGE (REQUIRES deploy_edge_function APPROVAL), pick ONE:
--     (A, recommended) a NEW small function notify-member-push: auth = header x-fb-admin-key == FB_ADMIN_KEY (same as notify-reply-email); for each target
--         row: claim -> for each of THAT user's subscriptions web-push (VAPID secrets already exist project-wide) -> release the claim if none accepted;
--         delete subscriptions answering 404/410 (as send-push does). send-push stays byte-identical, so the admin broadcast tool cannot be turned into a broadcast
--         by a bug in the member path.
--     (B) add a "member" mode to send-push. Smaller code, but it widens the auth surface of the broadcast tool: not recommended.
--  CRON (separate approval, not part of any file here): a job like reply-email-auto, e.g. every minute, calling the edge function with the vault key.
--  SEMANTICS: revoke is immediate for the next tick (nothing is queued ahead of time, so there is nothing to cancel); "send recorded" = the push service
--     accepted at least one of the member's subscriptions (HTTP 201 from the push endpoint); delivery to the device is NOT known and delivered_proof stays null.
--  PRIVACY DECISION FOR ZURIEL: user_notifications.body of kind 'dm' holds the first 90 characters of a private message. The draft below does NOT put it in
--     a push payload (title only); say if you want other kinds restricted too. A push payload travels through the browser vendor's push service (encrypted).
--  UNTIL THEN the UI must say "this browser is registered; sending to it is not active yet" (PA1) and must NOT offer the push channel as a working channel:
--     notification_channel_set_v1('push', true) can store the preference, but nothing sends to it, and AC2 reports member_event_sender = NONE.
--
-- ============================== DRAFT SQL (never applied) ==============================
begin;

-- SPEC-ONLY-GUARD-BEGIN
do $$
begin
  raise exception 'C3-push-projection.sql is SPEC ONLY and must not be applied: no member push sender exists. Nothing was changed.';
end $$;
-- SPEC-ONLY-GUARD-END

-- DRAFT: requires C1 and C2 (it calls fn_notification_channel_allowed_v1). Not reviewed for production; here so the shape can be judged and tested.
create or replace function public.notification_push_targets_v1(p_limit integer default 50)
returns table (id uuid, user_id uuid, kind text, title text, body text, link text)
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select n.id, n.user_id, n.kind, n.title,
         case when n.kind = 'dm' then null else n.body end,     -- never put a private-message body into a push payload
         n.link
    from public.user_notifications n
   where n.user_id is not null
     and not ('push' = any (n.channels_sent))
     and n.created_at > now() - interval '6 hours'              -- a push that arrives a day late is noise
     and exists (select 1 from public.push_subscriptions s where s.user_id = n.user_id)
     and public.fn_notification_channel_allowed_v1(n.user_id, 'push', n.created_at)
   order by n.created_at asc
   limit least(greatest(coalesce(p_limit, 50), 1), 200)
$fn$;
comment on function public.notification_push_targets_v1(integer) is 'C3-push-projection DRAFT: notifications that may be pushed now (service role only)';
revoke all on function public.notification_push_targets_v1(integer) from public, anon, authenticated, service_role;
grant execute on function public.notification_push_targets_v1(integer) to service_role;

create or replace function public.notification_push_subscriptions_v1(p_user uuid)
returns table (endpoint text, p256dh text, auth text)
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select s.endpoint, s.p256dh, s.auth from public.push_subscriptions s where s.user_id = p_user
$fn$;
comment on function public.notification_push_subscriptions_v1(uuid) is 'C3-push-projection DRAFT: one member''s own subscription keys (service role only)';
revoke all on function public.notification_push_subscriptions_v1(uuid) from public, anon, authenticated, service_role;
grant execute on function public.notification_push_subscriptions_v1(uuid) to service_role;

create or replace function public.notification_push_claim_v1(p_id uuid) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare v_n integer;
begin
  update public.user_notifications n
     set channels_sent = array_append(n.channels_sent, 'push')
   where n.id = p_id and not ('push' = any (n.channels_sent))
     and n.user_id is not null
     and public.fn_notification_channel_allowed_v1(n.user_id, 'push', n.created_at);
  get diagnostics v_n = row_count;
  return v_n = 1;
end $fn$;
comment on function public.notification_push_claim_v1(uuid) is 'C3-push-projection DRAFT: record a push send for a notification if the member still allows it (service role only)';
revoke all on function public.notification_push_claim_v1(uuid) from public, anon, authenticated, service_role;
grant execute on function public.notification_push_claim_v1(uuid) to service_role;

create or replace function public.notification_push_release_v1(p_id uuid) returns void
language sql
security definer
set search_path = public, pg_temp
as $fn$
  update public.user_notifications set channels_sent = array_remove(channels_sent, 'push') where id = p_id
$fn$;
comment on function public.notification_push_release_v1(uuid) is 'C3-push-projection DRAFT: undo a push claim when no subscription accepted the send (service role only)';
revoke all on function public.notification_push_release_v1(uuid) from public, anon, authenticated, service_role;
grant execute on function public.notification_push_release_v1(uuid) to service_role;

commit;
