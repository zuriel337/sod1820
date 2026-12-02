-- C2-email-gate.sql  (v2, 2.12.2026: only DOCUMENTED consent lets a reply email go out; see below)
-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026). A FUNCTION + TRIGGER change to project linswmnnkjxvweumprav.
-- Needs ZURIEL's explicit approval of THIS exact file (sha256 is in 00-README.md) under 0.4. REQUIRES C1 to be applied first; C2b (the reviewed continuity import) follows it in the same window.
--
-- PROBLEM (read-only evidence, 2.12.2026). Cron job 120 `reply-email-auto` (every 30 min) calls edge function notify-reply-email, which selects
-- every user_notifications row kind='reply' with an email and without 'email' in channels_sent (PostgREST, service role), claims it by
-- PATCHing channels_sent and sends through Resend. It never reads notification_prefs. In the last 30 days: 72 reply emails, 10 recipients,
-- 3 of them with an email preference saved.
--
-- POLICY (ZURIEL, 2.12.2026): a reply email goes out ONLY on one of two separate grounds, and the two are never mixed:
--   1. EXPLICIT CONSENT the member gave: a row in the consent ledger (C1, written only by the member through notification_channel_set_v1) whose latest action is a grant.
--      Needs the email channel in prefs and is prospective (it never releases a reply created before the start of that consent).
--   2. A CONTINUITY DECISION of the operator (ZURIEL) to keep an existing service running for members who already receive it. It is stored in its OWN table,
--      notification_continuity_decision, NOT in the consent ledger, and it is never described as consent. It is written only by the reviewed migration C2b, never by a client.
--        member_saved_choice  the member's own earlier saved choice (email in prefs) that predates the ledger: it holds while that saved channel stays; removing it ends it.
--        service_continuity   members already receiving reply emails as a service who hold an active, never-unsubscribed subscription row: it holds until the member says no.
--      A member's "no" (a revoke in the ledger, from the personal area) ends a continuity decision at once; so does the operator's withdraw row, and a mute.
--   An old subscription or an old list membership is NEVER recorded as a consent. A member with neither ground gets nothing, whatever prefs.channels says.
--
-- WHAT THIS FILE DOES (stage 1, SQL only; no edge function is touched and nothing is deployed):
--   (a) notification_continuity_decision: append-only table (RLS on, no client privilege), written only by C2b
--   (b) fn_notification_continuity_basis_v1(user, channel): the basis of an ACTIVE continuity decision, or null (owner-only)
--   (c) fn_notification_channel_allowed_v1(user, channel, notification_created_at): the ONE definition of "may this channel be used for this member" (explicit OR continuity, not muted)
--   (d) a BEFORE UPDATE trigger on user_notifications that fires ONLY when 'email' is newly added to channels_sent (the claim PATCH of notify-reply-email)
--       and returns NULL (skips that one UPDATE) unless (c) allows it. The edge function then sees an empty PATCH result, reports "dup" and does not send.
--       Every OTHER update of channels_sent (the in_app default, 'whatsapp' recorded by outbox_mark_system, the revert PATCH after a failed send) is untouched.
--   (e) notification_email_targets_v1(p_limit): service_role-only RPC returning exactly the rows notify-reply-email may send (stage 2, edge deploy).
--   (f) notification_channel_sending_v1(): the caller's OWN "what the server would do now" per channel: email (allowed, basis explicit | member_saved_choice | service_continuity,
--       explicit_consent yes/no, continuity yes/no), whatsapp (existing projection rule), push (never: no member-event sender yet). No address, number or endpoint.
--
-- PRODUCTION CONTINUITY: this file alone would stop reply emails for every member who has no explicit consent. It must be applied TOGETHER WITH C2b in the SAME approval window,
-- immediately AFTER this file (C2b's guard requires this file), so no member who is served today is cut off (00-README.md section 2 gives the order; mail held for the few
-- seconds between the two is not lost: it stays in the queue and is sent after C2b). Nothing here changes before ZURIEL approves.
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
                and p.proname in ('fn_notification_channel_allowed_v1', 'notification_email_targets_v1', 'fn_user_notification_email_gate_v1', 'fn_notification_continuity_basis_v1', 'fn_continuity_decision_append_only_v1', 'notification_channel_sending_v1')
                and coalesce(obj_description(p.oid, 'pg_proc'), '') not like 'C2-email-gate v2%') then
    raise exception 'C2 guard: a function with one of this proposal''s names already exists and is not this proposal''s: stop';
  end if;
  if to_regclass('public.notification_continuity_decision') is not null
     and coalesce(obj_description(to_regclass('public.notification_continuity_decision'), 'pg_class'), '') not like 'C2-email-gate v2%' then
    raise exception 'C2 guard: public.notification_continuity_decision exists and is not this proposal''s table: stop';
  end if;
end $$;

-- (a) the operator's continuity decisions: NOT consent, NOT in the member's ledger. Append-only; written only by the reviewed migration C2b.
create table if not exists public.notification_continuity_decision (
  id          bigint generated always as identity primary key,
  user_id     uuid        not null references public.users (id) on delete cascade,
  channel     text        not null check (channel = 'email'),
  action      text        not null check (action in ('decide', 'withdraw')),
  basis       text        not null check (basis in ('member_saved_choice', 'service_continuity')),
  reason      text        not null check (reason ~ '^[a-z0-9][a-z0-9_-]{0,39}$'),   -- a short token naming the evidence class (prefs-email, mailpoet-active, signup-account), never free text
  decided_by  text        not null default 'ZURIEL' check (decided_by ~ '^[A-Za-z0-9_-]{1,40}$'),
  created_at  timestamptz not null default now()
);
comment on table public.notification_continuity_decision is 'C2-email-gate v2: operator decisions to keep an existing service running (NOT member consent, NOT in the consent ledger); written only by C2b';
create index if not exists notification_continuity_decision_user_idx on public.notification_continuity_decision (user_id, channel, id desc);
alter table public.notification_continuity_decision enable row level security;
revoke all on table public.notification_continuity_decision from public, anon, authenticated, service_role;   -- no policy and no privilege: only the owner (migrations, the definer functions below) touches it

create or replace function public.fn_continuity_decision_append_only_v1() returns trigger
language plpgsql set search_path = public, pg_temp
as $fn$
begin
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then return old; end if;   -- only the account-erasure FK cascade
  raise exception 'notification_continuity_decision is append-only' using errcode = '42501';
end $fn$;
comment on function public.fn_continuity_decision_append_only_v1() is 'C2-email-gate v2: refuses UPDATE and direct DELETE on the continuity decisions';
revoke all on function public.fn_continuity_decision_append_only_v1() from public, anon, authenticated, service_role;
drop trigger if exists trg_continuity_decision_append_only_v1 on public.notification_continuity_decision;
create trigger trg_continuity_decision_append_only_v1 before update or delete on public.notification_continuity_decision
  for each row execute function public.fn_continuity_decision_append_only_v1();

-- (b) the basis of an ACTIVE continuity decision (null if none): the latest decision row is 'decide', the member has not said no after it (a ledger revoke), and the basis' own condition holds.
create or replace function public.fn_notification_continuity_basis_v1(p_user uuid, p_channel text) returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  with d as (select c.action, c.basis, c.created_at from public.notification_continuity_decision c where c.user_id = p_user and c.channel = p_channel order by c.id desc limit 1)
  select d.basis from d
   where p_user is not null and d.action = 'decide'
     and not exists (select 1 from public.notification_channel_consent k where k.user_id = p_user and k.channel = p_channel and k.action = 'revoke' and k.created_at >= d.created_at)
     and (d.basis = 'service_continuity'
          or exists (select 1 from public.notification_prefs np where np.user_id = p_user and p_channel = any (coalesce(np.channels, '{}'::text[]))))
$fn$;
comment on function public.fn_notification_continuity_basis_v1(uuid, text) is 'C2-email-gate v2: the basis of an active continuity decision, or null';
revoke all on function public.fn_notification_continuity_basis_v1(uuid, text) from public, anon, authenticated, service_role;

-- (c) the single definition of "allowed": the member's explicit consent OR an active continuity decision, and not muted. STABLE, owner-only.
--     "Prospective" for explicit consent = the reply must be NEWER than the start of the CONTINUOUS explicit run (the first grant after the latest revoke, ordered by the ledger id).
create or replace function public.fn_notification_channel_allowed_v1(p_user uuid, p_channel text, p_created timestamptz default null)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  with led as (select k.id, k.action, k.created_at from public.notification_channel_consent k where k.user_id = p_user and k.channel = p_channel),
       last as (select * from led order by id desc limit 1),
       run as (select min(g.created_at) as since from led g
                where g.action = 'grant' and g.id > coalesce((select max(r.id) from led r where r.action = 'revoke'), 0)),
       prefs as (select np.channels, np.muted_until from public.notification_prefs np where np.user_id = p_user)
  select p_user is not null
     and not coalesce((select muted_until > now() from prefs), false)
     and (
       ( exists (select 1 from last where action = 'grant')
         and exists (select 1 from prefs where p_channel = any (coalesce(channels, '{}'::text[])))
         and (p_created is null or p_created >= (select since from run)) )
       or public.fn_notification_continuity_basis_v1(p_user, p_channel) is not null
     )
$fn$;
comment on function public.fn_notification_channel_allowed_v1(uuid, text, timestamptz) is 'C2-email-gate v2: explicit member consent (prospective) OR an active operator continuity decision; not muted';
revoke all on function public.fn_notification_channel_allowed_v1(uuid, text, timestamptz) from public, anon, authenticated, service_role;

-- (d) the DB-side gate on the claim PATCH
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

-- (e) the target list for stage 2 (service role only)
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

-- (f) what the server would do NOW for the caller's own channels. The personal area shows THIS, not the saved preference.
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
  v_cont text;
  v_cont_at timestamptz;
  v_explicit_active boolean;
  v_wa_last text;
  v_linked boolean;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'reason', 'auth_required'); end if;
  select np.channels, np.muted_until into v_prefs from public.notification_prefs np where np.user_id = v_uid;
  select k.action, k.source, k.created_at into v_email_last from public.notification_channel_consent k
   where k.user_id = v_uid and k.channel = 'email' order by k.created_at desc, k.id desc limit 1;
  v_cont := public.fn_notification_continuity_basis_v1(v_uid, 'email');
  select c.created_at into v_cont_at from public.notification_continuity_decision c where c.user_id = v_uid and c.channel = 'email' order by c.id desc limit 1;
  v_explicit_active := coalesce(v_email_last.action = 'grant', false) and ('email' = any (coalesce(v_prefs.channels, '{}'::text[])));
  select k.action into v_wa_last from public.notification_channel_consent k
   where k.user_id = v_uid and k.channel = 'whatsapp' order by k.created_at desc, k.id desc limit 1;
  v_linked := exists (select 1 from public.wa_account_links l where l.user_id = v_uid and l.verified_at is not null and coalesce(l.phone, '') ~ '^[0-9]{8,15}$');
  return jsonb_build_object(
    'ok', true, 'contract', 'notification_channel_sending_v1', 'generated_at', now(),
    'email', jsonb_build_object(
      'allowed', public.fn_notification_channel_allowed_v1(v_uid, 'email', null),
      'explicit_consent', coalesce(v_email_last.action = 'grant', false),      -- the member said yes (ledger); never inferred from a subscription or an old list
      'continuity', v_cont,                                                    -- member_saved_choice | service_continuity | null: an operator decision, NOT consent
      'basis', case when v_explicit_active then 'explicit' when v_cont is not null then v_cont else null end,
      'since', case when v_explicit_active then v_email_last.created_at when v_cont is not null then v_cont_at else null end),
    'whatsapp', jsonb_build_object(
      -- the rule of the EXISTING projection trigger (fn_user_notification_wa_project): channel in prefs, not muted, a verified number
      'allowed', ('whatsapp' = any (coalesce(v_prefs.channels, '{}'::text[]))) and (v_prefs.muted_until is null or v_prefs.muted_until <= now()) and v_linked,
      'explicit_consent', coalesce(v_wa_last = 'grant', false),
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
     or has_function_privilege('authenticated', 'public.fn_notification_continuity_basis_v1(uuid,text)', 'execute')
     or has_table_privilege('authenticated', 'public.notification_continuity_decision', 'select')
     or not has_function_privilege('authenticated', 'public.notification_channel_sending_v1()', 'execute')
     or not has_function_privilege('service_role', 'public.notification_email_targets_v1(integer)', 'execute') then
    raise exception 'C2 post-check: execute grants are not as designed: nothing is committed';
  end if;
end $$;

commit;
