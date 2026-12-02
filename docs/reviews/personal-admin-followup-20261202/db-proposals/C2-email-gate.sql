-- C2-email-gate.sql  (v2, 2.12.2026: only DOCUMENTED consent lets a reply email go out; see below)
-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026). A FUNCTION + TRIGGER change to project linswmnnkjxvweumprav.
-- Needs ZURIEL's explicit approval of THIS exact file (sha256 is in 00-README.md) under 0.4. REQUIRES C1 to be applied first; C2b (the reviewed continuity import) follows it in the same window.
--
-- PROBLEM (read-only evidence, 2.12.2026). Cron job 120 `reply-email-auto` (every 30 min) calls edge function notify-reply-email, which selects
-- every user_notifications row kind='reply' with an email and without 'email' in channels_sent (PostgREST, service role), claims it by
-- PATCHing channels_sent and sends through Resend. It never reads notification_prefs. In the last 30 days: 72 reply emails, 10 recipients,
-- 3 of them with an email preference saved.
--
-- POLICY (ZURIEL, 2.12.2026): a reply email goes out ONLY with explicit, documented consent. An old preference by itself (prefs.channels) is NOT enough.
-- "Documented" means a row in the consent ledger (C1) whose latest action for (member, email) is a grant, of one of three kinds, told apart by the
-- source token (see fn_notification_consent_basis_v1):
--   explicit               the member's own grant in the personal area (any source token WITHOUT a dot: C1 refuses dotted tokens from clients).
--                          Needs the email channel in prefs, and is prospective: it never releases a reply created before the grant.
--   legacy_documented      legacy.*        written ONLY by the reviewed migration C2b for a member who made an explicit email choice before the ledger existed
--                          (email saved in prefs). Their saved channel is the consent: removing it, by any path, or revoking in the personal area ends it at once.
--   transitional_service   transitional.*  written ONLY by C2b for members who were already receiving reply emails as a service and hold a documented, active
--                          subscription (site sign-up or imported list, never unsubscribed): continuity WITHOUT asking them to approve again, recorded as ZURIEL's
--                          decision, ended at once by the member's revoke in the personal area (or a mute).
--   A member with NO ledger row, or whose last action is a revoke, gets nothing, whatever prefs.channels says.
--
-- WHAT THIS FILE DOES (stage 1, SQL only; no edge function is touched and nothing is deployed):
--   (a) fn_notification_consent_basis_v1(source) -> explicit | legacy_documented | transitional_service
--   (b) fn_notification_channel_allowed_v1(user, channel, notification_created_at): the ONE definition of "may this channel be used for this member" (rule above)
--   (c) a BEFORE UPDATE trigger on user_notifications that fires ONLY when 'email' is newly added to channels_sent (the claim PATCH of
--       notify-reply-email) and returns NULL (skips that one UPDATE) unless (b) allows it. The edge function then sees an empty PATCH result,
--       reports "dup" and does not send. Every OTHER update of channels_sent (the in_app default, 'whatsapp' recorded by outbox_mark_system,
--       the revert PATCH after a failed send) is untouched. Every send that does go out is still recorded in channels_sent by the same claim.
--   (d) notification_email_targets_v1(p_limit): service_role-only RPC returning exactly the rows notify-reply-email may send (stage 2, edge deploy).
--   (e) notification_channel_sending_v1(): the caller's OWN "what the server would do now" per channel, so the personal area shows the server's behaviour
--       and not just a saved preference: email (allowed, basis, documented), whatsapp (allowed by the existing projection rule, documented), push
--       (never allowed: there is no member-event sender yet). No address, number or endpoint.
--
-- PRODUCTION CONTINUITY: this file alone would stop reply emails for every member without a ledger row. It must therefore be applied TOGETHER WITH C2b (the
-- reviewed legacy import) in the SAME approval window, immediately AFTER this file (C2b's guard requires this file), so no member who is served today
-- is cut off (00-README.md section 2 gives the exact order; mail held for the few seconds between the two is not lost: it stays in the queue and is sent after C2b). Nothing here changes before ZURIEL approves.
--
-- LIMIT OF STAGE 1 (do not skip this): the deployed function still selects held rows every 30 minutes (oldest first, first 100). Held rows never
-- leave its queue, so after roughly 100 held rows the newest eligible mails could starve (rate seen: ~66 held per 30 days -> ~45 days).
-- Stage 2 (the edge diff) removes that. Until then there is no unconsented send; the cost is wasted PATCH calls.
--
-- WHAT IT DOES NOT DO. Does not change cron, secrets, the edge function, notify_on_contribution, dispatch or any in-app behaviour. In-app
-- notifications are untouched. The fate of the members who were served without a ledger row is decided by C2b, a separate file and a separate approval.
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
                and p.proname in ('fn_notification_channel_allowed_v1', 'notification_email_targets_v1', 'fn_user_notification_email_gate_v1', 'fn_notification_consent_basis_v1', 'notification_channel_sending_v1')
                and coalesce(obj_description(p.oid, 'pg_proc'), '') not like 'C2-email-gate v2%') then
    raise exception 'C2 guard: a function with one of this proposal''s names already exists and is not this proposal''s: stop';
  end if;
end $$;

-- (a) the basis of a ledger row, from its source token. IMMUTABLE and pure: C1 refuses client tokens with a dot, so only the reviewed migration can write the other two.
create or replace function public.fn_notification_consent_basis_v1(p_source text) returns text
language sql immutable set search_path = public, pg_temp
as $fn$
  select case when p_source like 'legacy.%' then 'legacy_documented'
              when p_source like 'transitional.%' then 'transitional_service'
              else 'explicit' end
$fn$;
comment on function public.fn_notification_consent_basis_v1(text) is 'C2-email-gate v2: explicit | legacy_documented | transitional_service, from the ledger source token';
revoke all on function public.fn_notification_consent_basis_v1(text) from public, anon, authenticated, service_role;

-- (b) the single definition of "allowed". STABLE, owner-only: callable by the trigger and by the RPCs below, not by any API role.
--     "Prospective" for an explicit grant = the reply must be NEWER than the start of the CONTINUOUS consent run (the first grant after the latest revoke, ordered by the ledger id,
--     so equal timestamps inside one transaction cannot confuse it). A legacy/transitional grant that the member later confirmed keeps its earlier start: nobody loses a reply they were owed.
create or replace function public.fn_notification_channel_allowed_v1(p_user uuid, p_channel text, p_created timestamptz default null)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  with led as (select k.id, k.action, k.source, k.created_at from public.notification_channel_consent k where k.user_id = p_user and k.channel = p_channel),
       last as (select * from led order by id desc limit 1),
       run as (select min(g.created_at) as since from led g
                where g.action = 'grant' and g.id > coalesce((select max(r.id) from led r where r.action = 'revoke'), 0)),
       prefs as (select np.channels, np.muted_until, np.updated_at from public.notification_prefs np where np.user_id = p_user)
  select p_user is not null
     and exists (select 1 from last where action = 'grant')   -- no ledger row, or a revoke: never. An old preference alone is not consent.
     and not coalesce((select muted_until > now() from prefs), false)
     and case public.fn_notification_consent_basis_v1((select source from last))
           when 'explicit' then
             exists (select 1 from prefs where p_channel = any (coalesce(channels, '{}'::text[])))
             and (p_created is null or p_created >= (select since from run))
           when 'legacy_documented' then   -- the member's own earlier choice IS the saved channel: removing it (any path) ends it
             exists (select 1 from prefs where p_channel = any (coalesce(channels, '{}'::text[])))
           else true                       -- transitional_service: continuity of a service they already receive; ended only by the member's revoke (ledger, above) or a mute
         end
$fn$;
comment on function public.fn_notification_channel_allowed_v1(uuid, text, timestamptz) is 'C2-email-gate v2: documented ledger grant (explicit prospective, or legacy/transitional continuity) + not muted + not revoked';
revoke all on function public.fn_notification_channel_allowed_v1(uuid, text, timestamptz) from public, anon, authenticated, service_role;

-- (c) the DB-side gate on the claim PATCH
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
comment on function public.fn_user_notification_email_gate_v1() is 'C2-email-gate v2: blocks recording an email send for a member who has not allowed the email channel';
revoke all on function public.fn_user_notification_email_gate_v1() from public, anon, authenticated, service_role;

drop trigger if exists trg_user_notification_email_gate_v1 on public.user_notifications;
create trigger trg_user_notification_email_gate_v1
  before update of channels_sent on public.user_notifications
  for each row
  when (('email' = any (new.channels_sent)) and not ('email' = any (old.channels_sent)))
  execute function public.fn_user_notification_email_gate_v1();

-- (d) the target list for stage 2 (service role only)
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
comment on function public.notification_email_targets_v1(integer) is 'C2-email-gate v2: the reply notifications notify-reply-email may email (service role only)';
revoke all on function public.notification_email_targets_v1(integer) from public, anon, authenticated, service_role;
grant execute on function public.notification_email_targets_v1(integer) to service_role;

-- (e) what the server would do NOW for the caller's own channels. The personal area shows THIS, not the saved preference.
create or replace function public.notification_channel_sending_v1()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_uid uuid := auth.uid();
  v_prefs record;
  v_email_last record;
  v_wa_last text;
  v_linked boolean;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'reason', 'auth_required'); end if;
  select np.channels, np.muted_until into v_prefs from public.notification_prefs np where np.user_id = v_uid;
  select k.action, k.source, k.created_at into v_email_last from public.notification_channel_consent k
   where k.user_id = v_uid and k.channel = 'email' order by k.created_at desc, k.id desc limit 1;
  select k.action into v_wa_last from public.notification_channel_consent k
   where k.user_id = v_uid and k.channel = 'whatsapp' order by k.created_at desc, k.id desc limit 1;
  v_linked := exists (select 1 from public.wa_account_links l where l.user_id = v_uid and l.verified_at is not null and coalesce(l.phone, '') ~ '^[0-9]{8,15}$');
  return jsonb_build_object(
    'ok', true, 'contract', 'notification_channel_sending_v1', 'generated_at', now(),
    'email', jsonb_build_object(
      'allowed', public.fn_notification_channel_allowed_v1(v_uid, 'email', null),
      'documented', coalesce(v_email_last.action = 'grant', false),
      'basis', case when v_email_last.action = 'grant' then public.fn_notification_consent_basis_v1(v_email_last.source) else null end,
      'since', case when v_email_last.action = 'grant' then v_email_last.created_at else null end),
    'whatsapp', jsonb_build_object(
      -- the rule of the EXISTING projection trigger (fn_user_notification_wa_project): channel in prefs, not muted, a verified number
      'allowed', ('whatsapp' = any (coalesce(v_prefs.channels, '{}'::text[]))) and (v_prefs.muted_until is null or v_prefs.muted_until <= now()) and v_linked,
      'documented', coalesce(v_wa_last = 'grant', false),
      'linked', v_linked),
    'push', jsonb_build_object('allowed', false, 'delivery_path', false, 'reason', 'no_member_event_sender'));
end $fn$;
comment on function public.notification_channel_sending_v1() is 'C2-email-gate v2: what the server would send now, per channel, for the caller only; no address, number or endpoint';
revoke all on function public.notification_channel_sending_v1() from public, anon, authenticated, service_role;
grant execute on function public.notification_channel_sending_v1() to authenticated;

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
     or has_function_privilege('anon', 'public.notification_channel_sending_v1()', 'execute')
     or not has_function_privilege('authenticated', 'public.notification_channel_sending_v1()', 'execute')
     or not has_function_privilege('service_role', 'public.notification_email_targets_v1(integer)', 'execute') then
    raise exception 'C2 post-check: execute grants are not as designed: nothing is committed';
  end if;
end $$;

commit;
