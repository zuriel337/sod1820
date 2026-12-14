-- Four-channel review: authenticated grants bind to a verified destination. Historical hashes below refer to underlying dependencies.
-- C1-channel-consent.sql
-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026). A SCHEMA + FUNCTION change to project linswmnnkjxvweumprav.
-- Needs ZURIEL's explicit approval of THIS exact file (sha256 is in 00-README.md) under 0.4 (DB / SQL / migrations / grants).
--
-- INTENT. Give a signed-in member an explicit, revocable, auditable switch per notification channel (email | push | whatsapp)
-- through the EXISTING mechanism: notification_prefs.channels. Nothing new decides who gets a message; the existing senders
-- already read prefs.channels (fn_user_notification_wa_project reads it at insert time). This file adds only:
--   (a) public.notification_channel_consent      - append-only ledger: who switched which channel on/off, when, from where (no free text)
--   (b) public.notification_channel_set_v1(...)   - the one write path (grant/revoke), never touches topics
--   (c) public.notification_channel_state_v1()    - own state + own counts; no phone, no email, no endpoint
--   (d) public.fn_notification_consent_append_only_v1 + trigger - the ledger cannot be edited or deleted (except by the FK cascade of account erasure)
--
-- WHAT IT DOES NOT DO. It replaces NO existing object (the three it relies on are pinned by md5 below and left untouched).
-- It does not send anything, does not change a sender, a cron job, an edge function, a policy or a grant on any existing table.
-- It does not make existing members "consented": members who saved a channel before this file exist without a ledger row;
-- they are reported as such (notification_channel_state_v1 -> consent_last null) and by AC2 (legacy_without_consent_row).
-- Granting a channel here does NOT subscribe an email to the newsletter (that stays with the existing subscriber path).
--
-- IDEMPOTENT: re-applying re-creates the same objects (CREATE ... IF NOT EXISTS / CREATE OR REPLACE) after re-checking the guards.
-- ROLLBACK: C1-channel-consent.rollback.sql (refuses to drop a ledger that has rows unless sod.allow_ledger_drop='yes').
begin;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 0. GUARDS. Everything below is skipped (the whole transaction aborts) unless production is exactly what this file was written against.
-- ---------------------------------------------------------------------------------------------------------------------------
do $$
declare
  k text;
  v text;
  v_expect constant jsonb := jsonb_build_object(
    -- md5(pg_get_functiondef(...)) read from production 2.12.2026 (PostgreSQL 17.6). These objects are RELIED ON, not replaced.
    'fn_user_notification_wa_project()',                             '935373b5ec737523b9e45b7930687046',
    'push_subscription_upsert_v1(text,text,text,text[],text,text)',  '3ea7bc8be3266300e8f66b964f719b18',
    'verify_wa_link_code(text,text)',                                '2ca92dcc7aeef1d2b6fe99ca96fe8959');
begin
  for k in select jsonb_object_keys(v_expect) loop
    select md5(pg_get_functiondef(to_regprocedure('public.' || k))) into v;
    if v is distinct from (v_expect ->> k) then
      raise exception 'C1 guard: public.% has md5 % but this proposal was written against %: stop, nothing is changed', k, coalesce(v, '<missing>'), (v_expect ->> k);
    end if;
  end loop;

  -- the tables C1 reads or writes must exist, and notification_prefs must carry the unique index on user_id that watch_toggle also relies on
  if to_regclass('public.users') is null or to_regclass('public.notification_prefs') is null or to_regclass('public.user_notifications') is null
     or to_regclass('public.push_subscriptions') is null or to_regclass('public.wa_account_links') is null or to_regclass('public.bot_outbox') is null then
    raise exception 'C1 guard: a required table is missing: stop';
  end if;
  if not exists (select 1 from pg_indexes where schemaname = 'public' and tablename = 'notification_prefs' and indexname = 'notification_prefs_user_uidx') then
    raise exception 'C1 guard: notification_prefs_user_uidx is missing (ON CONFLICT (user_id) would fail): stop';
  end if;

  if to_regprocedure('public.notification_channel_set_v1(text,boolean,text)') is not null then
    raise exception 'previous consent writer already deployed; reconcile before replacement';
  end if;

  -- name collisions: anything already carrying one of our names must be OUR object (marker comment), never someone else's
  if to_regclass('public.notification_channel_consent') is not null
     and coalesce(obj_description(to_regclass('public.notification_channel_consent'), 'pg_class'), '') not like 'C1-channel-consent v1%' then
    raise exception 'C1 guard: public.notification_channel_consent exists and is not this proposal''s table: stop';
  end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public'
                and p.proname in ('notification_channel_set_v1', 'notification_channel_state_v1', 'fn_notification_consent_append_only_v1')
                and coalesce(obj_description(p.oid, 'pg_proc'), '') not like 'C1-channel-consent v1%') then
    raise exception 'C1 guard: a function with one of this proposal''s names already exists and is not this proposal''s: stop';
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 1. THE LEDGER. Append-only. Clients may read their own rows; nobody writes except the SECURITY DEFINER RPC below.
-- ---------------------------------------------------------------------------------------------------------------------------
create table if not exists public.notification_channel_consent (
  id         bigint generated always as identity primary key,
  user_id    uuid        not null references public.users (id) on delete cascade,   -- same parent as notification_prefs; erasure cascades
  channel    text        not null check (channel in ('email', 'push', 'whatsapp')),
  action     text        not null check (action in ('grant', 'revoke')),
  binding text, device_key text,
  source     text        not null default 'personal-area' check (source ~ '^[a-z0-9][a-z0-9_.-]{0,39}$'),   -- a short token, never free text
  created_at timestamptz not null default now()
);
comment on table public.notification_channel_consent is 'C1-channel-consent v1: append-only ledger of explicit channel on/off actions by the account owner ONLY (no free text, no contact data); decisions taken by the operator live elsewhere (C2 notification_continuity_decision)';
create index if not exists notification_channel_consent_user_idx on public.notification_channel_consent (user_id, channel, created_at desc);

alter table public.notification_channel_consent enable row level security;
drop policy if exists ncc_owner_select on public.notification_channel_consent;
create policy ncc_owner_select on public.notification_channel_consent for select to authenticated using (user_id = auth.uid());
-- No INSERT / UPDATE / DELETE policy exists for any client role, and the privileges below remove them as well (two independent locks).
revoke all on table public.notification_channel_consent from public, anon, authenticated;
grant select on table public.notification_channel_consent to authenticated;

create or replace function public.fn_notification_consent_append_only_v1() returns trigger
language plpgsql set search_path = public, pg_temp
as $fn$
begin
  -- UPDATE is never allowed. DELETE is allowed only when it is fired from inside another trigger (the FK cascade of public.users
  -- deletion = account erasure, see delete_my_account); a direct DELETE runs at trigger depth 1 and is refused.
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then
    return old;
  end if;
  raise exception 'notification_channel_consent is append-only' using errcode = '42501';
end $fn$;
comment on function public.fn_notification_consent_append_only_v1() is 'C1-channel-consent v1: refuses UPDATE and direct DELETE on the consent ledger';
revoke all on function public.fn_notification_consent_append_only_v1() from public, anon, authenticated, service_role;

drop trigger if exists trg_notification_consent_append_only_v1 on public.notification_channel_consent;
create trigger trg_notification_consent_append_only_v1 before update or delete on public.notification_channel_consent
  for each row execute function public.fn_notification_consent_append_only_v1();

-- ---------------------------------------------------------------------------------------------------------------------------
-- 2. THE WRITE PATH. notification_channel_set_v1(channel, on/off, source) -> jsonb
--    ok:true  -> {ok, channel, on, at, recorded}  (+ cancelled_queued for a whatsapp revoke)
--    ok:false -> {ok:false, reason: auth_required | bad_channel | bad_value | bad_source | whatsapp_not_linked | push_not_subscribed | email_missing | no_account_row}
-- ---------------------------------------------------------------------------------------------------------------------------
create or replace function public.notification_channel_set_v1(p_channel text, p_on boolean, p_source text default 'personal-area', p_device text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_uid       uuid := auth.uid();
  v_channel   text := lower(btrim(coalesce(p_channel, '')));
  v_source    text := lower(btrim(coalesce(nullif(btrim(coalesce(p_source, '')), ''), 'personal-area')));
  v_had       boolean;
  v_last      text;
  v_record    boolean := false;
  v_now       timestamptz := now();
  v_cancelled integer := 0;
  v_binding text;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'reason', 'auth_required'); end if;
  if v_channel not in ('email', 'push', 'whatsapp') then return jsonb_build_object('ok', false, 'reason', 'bad_channel'); end if;
  if p_on is null then return jsonb_build_object('ok', false, 'reason', 'bad_value'); end if;
  if v_source !~ '^[a-z0-9][a-z0-9_.-]{0,39}$' then return jsonb_build_object('ok', false, 'reason', 'bad_source'); end if;

  -- same per-identity lock watch_toggle takes, so a follow change and a channel change on one account are serialized
  perform pg_advisory_xact_lock(hashtextextended('user:' || v_uid::text || '|follow-identity', 0));

  if p_on and not exists(select 1 from auth.users a where a.id=v_uid and a.is_anonymous is not true and
    (a.email_confirmed_at is not null or a.phone_confirmed_at is not null)) then
    return jsonb_build_object('ok',false,'reason','verified_account_required');
  end if;
  if p_on and v_channel in ('whatsapp','push') then
    if public.personal_mail_active_since_337() is null then return jsonb_build_object('ok',false,'reason','not_active'); end if;
    select min(d.binding) into v_binding from public.personal_channel_dest_337 d
     where d.user_id=v_uid and d.channel=v_channel and ((v_channel='whatsapp' and (p_device is null or d.binding=p_device)) or (v_channel='push' and d.device_key=p_device))
     having count(*)=1;
    if v_binding is null then return jsonb_build_object('ok',false,'reason','verified_destination_required'); end if;
  end if;
  if p_on then
    -- A grant must be able to actually work; otherwise a stored "yes" would be a promise the system cannot keep.
    if v_channel = 'whatsapp' and not exists (
         select 1 from public.wa_account_links l
          where l.user_id = v_uid and l.verified_at is not null and coalesce(l.phone, '') ~ '^[0-9]{8,15}$') then
      return jsonb_build_object('ok', false, 'reason', 'whatsapp_not_linked');   -- same predicate fn_user_notification_wa_project uses
    end if;
    if v_channel = 'push' and not exists (select 1 from public.push_subscriptions s where s.user_id = v_uid) then
      return jsonb_build_object('ok', false, 'reason', 'push_not_subscribed');
    end if;
    if v_channel = 'email' and not exists (
         select 1 from public.users u where u.id = v_uid and nullif(btrim(coalesce(u.email, '')), '') is not null) then
      return jsonb_build_object('ok', false, 'reason', 'email_missing');          -- the address itself is never returned
    end if;
  end if;

  begin
    if p_on then
      -- the prefs row is created ONLY if missing, with empty topics; an existing row's topics are never read or written here
      insert into public.notification_prefs (user_id, topics, channels) values (v_uid, '{}'::text[], '{}'::text[])
        on conflict (user_id) do nothing;
    end if;

    select (v_channel = any (coalesce(np.channels, '{}'::text[]))) into v_had
      from public.notification_prefs np where np.user_id = v_uid for update;
    v_had := coalesce(v_had, false);

    if p_on and not v_had then
      update public.notification_prefs
         set channels = array_append(array_remove(coalesce(channels, '{}'::text[]), v_channel), v_channel), updated_at = now()
       where user_id = v_uid;
    elsif (not p_on) and v_had then
      update public.notification_prefs
         set channels = array_remove(coalesce(channels, '{}'::text[]), v_channel), updated_at = now()
       where user_id = v_uid;
    end if;

    select k.action into v_last from public.notification_channel_consent k
     where k.user_id = v_uid and k.channel = v_channel order by k.created_at desc, k.id desc limit 1;

    -- record when the preference changed OR when the ledger disagrees with the request (e.g. a legacy channel with no ledger row)
    if p_on then
      v_record := (not v_had) or v_last is distinct from 'grant' or (v_binding is not null and v_binding is distinct from
        (select binding from public.notification_channel_consent where user_id=v_uid and channel=v_channel order by created_at desc,id desc limit 1));
    else
      -- (2.12.2026, C2 v2) a member's "no" is always recorded unless the last ledger action already is a revoke: it also ends a service-continuity decision (C2/C2b) that has no prefs entry at all
      v_record := v_had or v_last is distinct from 'revoke';
    end if;
    if v_record then
      insert into public.notification_channel_consent (user_id, channel, action, source,binding,device_key)
        values (v_uid, v_channel, case when p_on then 'grant' else 'revoke' end, v_source,v_binding,case when v_channel='push' and p_on then p_device end);
    end if;
  exception when foreign_key_violation then
    return jsonb_build_object('ok', false, 'reason', 'no_account_row');
  end;

  -- A whatsapp revoke must also stop what is ALREADY queued: fn_user_notification_wa_project copied the message into bot_outbox
  -- at insert time, and the drain (wa-system-outbox, every 2 min) would still send it. Mark this user's still-pending projections
  -- 'expired' (an existing terminal status that outbox_claim_system never claims). In-flight ('sending') rows cannot be recalled.
  if v_channel = 'whatsapp' and not p_on then
    update public.bot_outbox o
       set status = 'expired', last_at = now(), payload = coalesce(o.payload, '{}'::jsonb) || jsonb_build_object('cancelled', 'consent_revoke')
     where o.bot = 'system' and o.status = 'pending' and o.done_key like 'un-wa:%'
       and exists (select 1 from public.user_notifications n where n.user_id = v_uid and n.id::text = (o.payload ->> 'notification_id'));
    get diagnostics v_cancelled = row_count;
  end if;

  return jsonb_build_object('ok', true, 'channel', v_channel, 'on', p_on, 'at', v_now, 'recorded', v_record)
         || case when v_channel = 'whatsapp' and not p_on then jsonb_build_object('cancelled_queued', v_cancelled) else '{}'::jsonb end;
end $fn$;
comment on function public.notification_channel_set_v1(text, boolean, text, text) is 'C1-channel-consent v1: explicit per-channel grant/revoke for the signed-in member; touches channels only, never topics';
revoke all on function public.notification_channel_set_v1(text, boolean, text, text) from public, anon, authenticated, service_role;
grant execute on function public.notification_channel_set_v1(text, boolean, text, text) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 3. THE READ PATH. notification_channel_state_v1() -> jsonb, the caller's own state only.
--    Honesty contract: delivered_proof is ALWAYS null. No delivery receipt exists today for notification emails (Resend acceptance
--    is recorded, not delivery), for WhatsApp (Green API idMessage = provider accepted the send) or for push (nothing sends yet).
--    sent_30d counts rows the SENDER recorded in user_notifications.channels_sent; it is "send recorded", never "delivered".
-- ---------------------------------------------------------------------------------------------------------------------------
create or replace function public.notification_channel_state_v1()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_uid      uuid := auth.uid();
  v_channels text[];
  v_muted    timestamptz;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'reason', 'auth_required'); end if;

  select coalesce(np.channels, '{}'::text[]), np.muted_until into v_channels, v_muted
    from public.notification_prefs np where np.user_id = v_uid;
  v_channels := coalesce(v_channels, '{}'::text[]);

  return jsonb_build_object(
    'ok', true,
    'generated_at', now(),
    'muted', (v_muted is not null and v_muted > now()),
    'channels', (
      select jsonb_object_agg(c.ch, jsonb_build_object(
        'preferred', (c.ch = any (v_channels)),
        'consent_last', (select jsonb_build_object('action', k.action, 'at', k.created_at)
                           from public.notification_channel_consent k
                          where k.user_id = v_uid and k.channel = c.ch order by k.created_at desc, k.id desc limit 1),
        'sent_30d', (select count(*) from public.user_notifications n
                      where n.user_id = v_uid and n.created_at > now() - interval '30 days' and c.ch = any (n.channels_sent)),
        'delivered_proof', null))
        from (values ('email'), ('push'), ('whatsapp')) as c (ch)),
    'email',    jsonb_build_object('on_file', exists (select 1 from public.users u where u.id = v_uid and nullif(btrim(coalesce(u.email, '')), '') is not null)),
    'push',     jsonb_build_object('subscriptions', (select count(*) from public.push_subscriptions s where s.user_id = v_uid),
                                   'last_seen',     (select max(s.last_seen) from public.push_subscriptions s where s.user_id = v_uid)),
    'whatsapp', jsonb_build_object('linked', exists (select 1 from public.wa_account_links l
                                                      where l.user_id = v_uid and l.verified_at is not null and coalesce(l.phone, '') ~ '^[0-9]{8,15}$')),
    'in_app',   jsonb_build_object('unread',    (select count(*) from public.user_notifications n where n.user_id = v_uid and n.read_at is null),
                                   'total_30d', (select count(*) from public.user_notifications n where n.user_id = v_uid and n.created_at > now() - interval '30 days')),
    'delivered_proof_note', 'No delivery confirmation exists for notification email, WhatsApp or push today; sent_30d means a send was recorded by the sender, not that anything arrived.');
end $fn$;
comment on function public.notification_channel_state_v1() is 'C1-channel-consent v1: the caller''s own channel preference, consent, recorded-send counts; no phone, email or endpoint';
revoke all on function public.notification_channel_state_v1() from public, anon, authenticated, service_role;
grant execute on function public.notification_channel_state_v1() to authenticated;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 4. POST-CHECK. The objects exist, are locked down, and the three relied-on originals are still byte-identical.
-- ---------------------------------------------------------------------------------------------------------------------------
do $$
declare k text; v text;
  v_expect constant jsonb := jsonb_build_object(
    'fn_user_notification_wa_project()',                             '935373b5ec737523b9e45b7930687046',
    'push_subscription_upsert_v1(text,text,text,text[],text,text)',  '3ea7bc8be3266300e8f66b964f719b18',
    'verify_wa_link_code(text,text)',                                '2ca92dcc7aeef1d2b6fe99ca96fe8959');
begin
  for k in select jsonb_object_keys(v_expect) loop
    select md5(pg_get_functiondef(to_regprocedure('public.' || k))) into v;
    if v is distinct from (v_expect ->> k) then raise exception 'C1 post-check: public.% changed: nothing is committed', k; end if;
  end loop;
  if has_function_privilege('anon', 'public.notification_channel_set_v1(text,boolean,text,text)', 'execute')
     or has_function_privilege('anon', 'public.notification_channel_state_v1()', 'execute')
     or not has_function_privilege('authenticated', 'public.notification_channel_set_v1(text,boolean,text,text)', 'execute')
     or not has_function_privilege('authenticated', 'public.notification_channel_state_v1()', 'execute') then
    raise exception 'C1 post-check: execute grants are not as designed: nothing is committed';
  end if;
  if has_table_privilege('authenticated', 'public.notification_channel_consent', 'insert')
     or has_table_privilege('authenticated', 'public.notification_channel_consent', 'update')
     or has_table_privilege('authenticated', 'public.notification_channel_consent', 'delete')
     or has_table_privilege('anon', 'public.notification_channel_consent', 'select') then
    raise exception 'C1 post-check: ledger privileges are not as designed: nothing is committed';
  end if;
end $$;

commit;
