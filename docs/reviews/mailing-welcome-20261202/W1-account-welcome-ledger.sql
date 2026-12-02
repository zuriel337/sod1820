-- W1-account-welcome-ledger.sql
-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026). A SCHEMA + FUNCTION change to project linswmnnkjxvweumprav.
-- Needs ZURIEL's explicit approval of THIS exact file (sha256 is in 00-README.md) under 0.4 (DB / SQL / migrations / grants).
--
-- INTENT. Give the JOIN GREETING (a one-time service message about a new, verified account) a database-enforced "at most once" rule,
-- kept apart from the newsletter pipeline. The greeting is NOT marketing: creating an account is not treated as marketing consent here,
-- and nothing in this file reads, writes or changes a subscription. Objects:
--   (a) public.account_welcome_ledger          one row per account (PK = user_id, idempotency key 'welcome:account:<user_id>'), the state of its greeting
--   (b) public.account_welcome_cutoff_v1()     the activation instant (accounts created before it are never greeted; option A = no backfill)
--   (c) public.fn_account_welcome_verdicts_v1  the ONE definition of "who is eligible and why not" (used by the claim and by the dry run)
--   (d) public.account_welcome_claim_v1        claim-then-send: the INSERT of the ledger row IS the claim (service_role only)
--   (e) public.account_welcome_finish_v1       record the outcome of one attempt: sent | transient | permanent (service_role only)
--   (f) public.account_welcome_dry_run_v1      counts per verdict, no addresses (service_role only)
--   (g) public.account_welcome_status_v1       counts per ledger status, no addresses (service_role only)
--
-- WHAT IT DOES NOT DO. It replaces NO existing object. It does not touch subscribers, email_events rows that exist, handle_new_user, any
-- trigger, cron job, edge function, policy or grant of an existing table. It sends nothing. It does not greet any account that exists today
-- (cutoff = the moment this file is applied). Unsubscribed newsletter addresses are NOT blocked from the one-time service greeting (rule in DESIGN.md §6).
--
-- IDEMPOTENT: re-applying re-creates the same objects after re-checking the guards; the cutoff literal is preserved byte-for-byte.
-- ROLLBACK: W1-account-welcome-ledger.rollback.sql (refuses to drop a ledger that has rows unless sod.allow_ledger_drop='yes').
begin;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 0. GUARDS. The whole transaction aborts unless production is what this file was written against (read 2.12.2026, PostgreSQL 17.6).
-- ---------------------------------------------------------------------------------------------------------------------------
do $$
declare
  v text;
  r record;
begin
  -- tables and columns this file reads
  for r in select * from (values
      ('public','users','id'),
      ('public','subscribers','email'), ('public','subscribers','active'), ('public','subscribers','unsubscribed_at'),
      ('public','email_events','email'), ('public','email_events','campaign'), ('public','email_events','event'), ('public','email_events','created_at'),
      ('auth','users','id'), ('auth','users','email'), ('auth','users','created_at'), ('auth','users','email_confirmed_at'),
      ('auth','users','is_anonymous'), ('auth','users','deleted_at'), ('auth','users','banned_until')
    ) t(s, tbl, col) loop
    if not exists (select 1 from information_schema.columns c where c.table_schema = r.s and c.table_name = r.tbl and c.column_name = r.col) then
      raise exception 'W1 guard: %.%.% is missing: stop, nothing is changed', r.s, r.tbl, r.col;
    end if;
  end loop;

  -- email_events.email must stay nullable (the greeting logs a count, not an address) and the existing per-(address,campaign) 'sent' index must be what we read
  select c.is_nullable into v from information_schema.columns c where c.table_schema = 'public' and c.table_name = 'email_events' and c.column_name = 'email';
  if v is distinct from 'YES' then raise exception 'W1 guard: email_events.email is not nullable: stop'; end if;
  select i.indexdef into v from pg_indexes i where i.schemaname = 'public' and i.indexname = 'email_events_sent_unique';
  if v is distinct from 'CREATE UNIQUE INDEX email_events_sent_unique ON public.email_events USING btree (lower(email), campaign) WHERE (event = ''sent''::text)' then
    raise exception 'W1 guard: email_events_sent_unique differs from what this proposal was written against (%): stop', coalesce(v, '<missing>');
  end if;
  select i.indexdef into v from pg_indexes i where i.schemaname = 'public' and i.indexname = 'subscribers_email_uniq';
  if v is distinct from 'CREATE UNIQUE INDEX subscribers_email_uniq ON public.subscribers USING btree (lower(email))' then
    raise exception 'W1 guard: subscribers_email_uniq differs from what this proposal was written against (%): stop', coalesce(v, '<missing>');
  end if;

  -- name collisions: anything already carrying one of our names must be OUR object (marker comment), never someone else's
  if to_regclass('public.account_welcome_ledger') is not null
     and coalesce(obj_description(to_regclass('public.account_welcome_ledger'), 'pg_class'), '') not like 'W1-account-welcome v1%' then
    raise exception 'W1 guard: public.account_welcome_ledger exists and is not this proposal''s table: stop';
  end if;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public'
                and p.proname in ('account_welcome_cutoff_v1', 'fn_account_welcome_verdicts_v1', 'account_welcome_claim_v1',
                                  'account_welcome_finish_v1', 'account_welcome_dry_run_v1', 'account_welcome_status_v1')
                and coalesce(obj_description(p.oid, 'pg_proc'), '') not like 'W1-account-welcome v1%') then
    raise exception 'W1 guard: a function with one of this proposal''s names already exists and is not this proposal''s: stop';
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 1. THE LEDGER. One row per account. Holds the address only while the account exists: the FK cascade of account erasure
--    (delete_my_account deletes public.users) removes the row. Nothing here is readable or writable by any client role.
-- ---------------------------------------------------------------------------------------------------------------------------
create table if not exists public.account_welcome_ledger (
  user_id             uuid        primary key references public.users (id) on delete cascade,
  idem_key            text        not null,
  email_norm          text        not null,
  status              text        not null,
  reason              text,
  attempts            integer     not null default 0,
  newsletter_state    text,
  last_http           integer,
  provider_message_id text,
  created_at          timestamptz not null default now(),
  claimed_at          timestamptz,
  next_attempt_at     timestamptz,
  finished_at         timestamptz,
  constraint account_welcome_ledger_status_chk check (status in ('claimed', 'sent', 'retry', 'failed_final', 'unknown', 'skipped')),
  constraint account_welcome_ledger_idem_chk   check (idem_key = 'welcome:account:' || user_id::text),
  constraint account_welcome_ledger_state_chk  check (newsletter_state is null or newsletter_state in ('none', 'subscribed', 'unsubscribed')),
  constraint account_welcome_ledger_attempts_chk check (attempts between 0 and 3),
  constraint account_welcome_ledger_email_chk  check (email_norm = lower(btrim(email_norm)) and email_norm ~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  constraint account_welcome_ledger_reason_chk check (reason is null or reason ~ '^[a-z0-9_]{1,40}$')
);
comment on table public.account_welcome_ledger is 'W1-account-welcome v1: one-time join greeting state per account (service message, not newsletter); address kept only while the account exists';

-- the account-level idempotency key, and the address-level rule: one live greeting per address even if two accounts ever share it
create unique index if not exists account_welcome_ledger_idem_uidx      on public.account_welcome_ledger (idem_key);
create unique index if not exists account_welcome_ledger_addr_once_uidx on public.account_welcome_ledger (email_norm) where status in ('claimed', 'sent', 'retry', 'unknown');
create index        if not exists account_welcome_ledger_due_idx        on public.account_welcome_ledger (next_attempt_at) where status = 'retry';

alter table public.account_welcome_ledger enable row level security;
-- No policy exists for any client role AND the privileges are removed (two independent locks). service_role bypasses RLS and keeps its default grants.
revoke all on table public.account_welcome_ledger from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 2. THE ACTIVATION INSTANT. Captured once, here, at apply time; preserved byte-for-byte when the file is applied again.
--    Option A (default) = no backfill. Options B/C (greeting for existing accounts) need a SEPARATE approved statement that
--    re-creates this one function with an earlier instant (exact statement in DESIGN.md §9); nothing in this file can do that.
-- ---------------------------------------------------------------------------------------------------------------------------
do $$
declare
  v_cut timestamptz;
begin
  if to_regprocedure('public.account_welcome_cutoff_v1()') is null then
    -- sod.account_welcome_cutoff exists only so the isolated test can fix the instant; on production it is unset and the instant is now()
    v_cut := coalesce(nullif(current_setting('sod.account_welcome_cutoff', true), '')::timestamptz, clock_timestamp());
    -- (the two closing dollar tags are on separate lines on purpose: written back to back they would form an empty tag and end the enclosing DO block early)
    execute format($f$create function public.account_welcome_cutoff_v1() returns timestamptz language sql immutable as $b$select %L::timestamptz$b$
                   $f$,
                   to_char(v_cut at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'));
    comment on function public.account_welcome_cutoff_v1() is 'W1-account-welcome v1: activation instant; accounts created before it are never greeted';
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------------------------------------
-- 3. THE RULE. One definition of eligibility; the claim and the dry run both call it. The verdict is the FIRST matching line.
--    The newsletter state is reported honestly and is never an input to eligibility (an unsubscribed address still gets the one service greeting).
-- ---------------------------------------------------------------------------------------------------------------------------
create or replace function public.fn_account_welcome_verdicts_v1(p_cutoff timestamptz default null)
returns table (v_user_id uuid, v_email_norm text, v_created_at timestamptz, v_verdict text, v_newsletter_state text)
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  with cut as (select coalesce(p_cutoff, public.account_welcome_cutoff_v1()) as c),
  a as (
    select u.id, nullif(lower(btrim(u.email)), '') as e, u.created_at, u.email_confirmed_at,
           coalesce(u.is_anonymous, false) as anon, u.deleted_at, u.banned_until
      from auth.users u
  )
  select a.id, a.e, a.created_at,
    case
      when exists (select 1 from public.account_welcome_ledger l where l.user_id = a.id)                              then 'has_ledger'
      when a.created_at < (select c from cut)                                                                         then 'before_cutoff'
      when a.anon                                                                                                      then 'anonymous'
      when a.deleted_at is not null or (a.banned_until is not null and a.banned_until > now())                         then 'deleted_or_banned'
      when a.e is null or a.e !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'                                                       then 'bad_email'
      when a.email_confirmed_at is null                                                                                then 'not_verified'
      when a.email_confirmed_at > now() - interval '2 minutes'                                                         then 'confirmation_too_fresh'
      when exists (select 1 from public.account_welcome_ledger l
                    where l.email_norm = a.e and l.user_id <> a.id and l.status in ('claimed', 'sent', 'retry', 'unknown')) then 'address_already_greeted'
      when exists (select 1 from public.email_events ev where lower(ev.email) = a.e and ev.event in ('bounced', 'complained')) then 'address_suppressed'
      when exists (select 1 from public.email_events ev
                    where ev.campaign = 'welcome' and ev.event = 'sent' and lower(ev.email) = a.e
                      and ev.created_at >= a.created_at - interval '1 minute')                                         then 'legacy_welcome_sent'
      else 'eligible'
    end,
    coalesce((select case when s.active and s.unsubscribed_at is null then 'subscribed' else 'unsubscribed' end
                from public.subscribers s where lower(s.email) = a.e limit 1), 'none')
  from a
$fn$;
comment on function public.fn_account_welcome_verdicts_v1(timestamptz) is 'W1-account-welcome v1: the single eligibility rule for the join greeting (internal)';

-- ---------------------------------------------------------------------------------------------------------------------------
-- 4. CLAIM-THEN-SEND. Returns the rows the caller may now send, each exactly once per attempt. The INSERT/UPDATE of the ledger row
--    is the claim; two concurrent callers cannot both get the same account (PK / idempotency key / one-live-greeting-per-address indexes).
--    A claimed row that is never finished becomes 'unknown' after 30 minutes and is NEVER sent again by this code (at-most-once).
-- ---------------------------------------------------------------------------------------------------------------------------
create or replace function public.account_welcome_claim_v1(p_limit integer default 20)
returns table (o_user_id uuid, o_email text, o_idem_key text, o_attempt integer, o_newsletter_state text)
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  r     record;
  v_lim integer := least(greatest(coalesce(p_limit, 20), 1), 100);
  v_n   integer := 0;
begin
  -- 1. a claim nobody finished is an unknown outcome: never auto-retried
  update public.account_welcome_ledger l
     set status = 'unknown', reason = 'stale_claim', finished_at = now()
   where l.status = 'claimed' and l.claimed_at < now() - interval '30 minutes';

  -- 2. an address that bounced or complained since the last attempt is not retried
  update public.account_welcome_ledger l
     set status = 'failed_final', reason = 'address_suppressed', next_attempt_at = null, finished_at = now()
   where l.status = 'retry'
     and exists (select 1 from public.email_events ev where lower(ev.email) = l.email_norm and ev.event in ('bounced', 'complained'));

  -- 3. due retries (attempt 2 and 3), claimed atomically; rows another worker holds are skipped, not waited for
  for r in
    update public.account_welcome_ledger l
       set status = 'claimed', attempts = l.attempts + 1, claimed_at = now(), next_attempt_at = null,
           newsletter_state = coalesce((select case when s.active and s.unsubscribed_at is null then 'subscribed' else 'unsubscribed' end
                                          from public.subscribers s where lower(s.email) = l.email_norm limit 1), 'none')
     where l.status = 'retry'
       and l.user_id in (select d.user_id from public.account_welcome_ledger d
                          where d.status = 'retry' and d.next_attempt_at <= now()
                          order by d.next_attempt_at limit v_lim for update skip locked)
    returning l.user_id as uid, l.email_norm as e, l.idem_key as k, l.attempts as att, l.newsletter_state as ns
  loop
    o_user_id := r.uid; o_email := r.e; o_idem_key := r.k; o_attempt := r.att; o_newsletter_state := r.ns;
    v_n := v_n + 1;
    return next;
  end loop;

  -- 4. first attempts: the INSERT is the claim
  for r in
    select v.v_user_id as uid, v.v_email_norm as e, v.v_newsletter_state as ns
      from public.fn_account_welcome_verdicts_v1(null) v
     where v.v_verdict = 'eligible'
     order by v.v_created_at, v.v_user_id
     limit greatest(v_lim - v_n, 0)
  loop
    begin
      insert into public.account_welcome_ledger (user_id, idem_key, email_norm, status, attempts, newsletter_state, claimed_at)
      values (r.uid, 'welcome:account:' || r.uid::text, r.e, 'claimed', 1, r.ns, now());
      o_user_id := r.uid; o_email := r.e; o_idem_key := 'welcome:account:' || r.uid::text; o_attempt := 1; o_newsletter_state := r.ns;
      return next;
    exception when unique_violation then
      -- either another worker claimed this very account first (its row exists: nothing to do), or the ADDRESS is already greeted
      -- under another account: record that, so the account is not re-evaluated on every run and the skip is visible
      if not exists (select 1 from public.account_welcome_ledger x where x.user_id = r.uid) then
        insert into public.account_welcome_ledger (user_id, idem_key, email_norm, status, reason)
        values (r.uid, 'welcome:account:' || r.uid::text, r.e, 'skipped', 'address_already_greeted')
        on conflict do nothing;
      end if;
    end;
  end loop;
  return;
end $fn$;
comment on function public.account_welcome_claim_v1(integer) is 'W1-account-welcome v1: claim-then-send for the join greeting (service_role only)';

-- ---------------------------------------------------------------------------------------------------------------------------
-- 5. OUTCOME of one attempt. 'sent' = the provider accepted the request. 'transient' = not accepted or unknown, retry allowed (max 3
--    attempts, 30 min then 2 h apart, none after 20 h so a provider idempotency key stays valid). 'permanent' = rejected: never retried.
--    'release' = nothing was sent because OUR provider credentials/configuration were refused: the attempt is handed back (30 min), not consumed.
--    The count row in email_events (campaign account_welcome) carries NO address and no body.
-- ---------------------------------------------------------------------------------------------------------------------------
create or replace function public.account_welcome_finish_v1(p_user_id uuid, p_outcome text, p_http integer default null, p_provider_id text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  l public.account_welcome_ledger%rowtype;
begin
  if p_outcome is null or p_outcome not in ('sent', 'transient', 'permanent', 'release') then
    return jsonb_build_object('ok', false, 'reason', 'bad_outcome');
  end if;
  select * into l from public.account_welcome_ledger where user_id = p_user_id for update;
  if not found or l.status <> 'claimed' then
    return jsonb_build_object('ok', false, 'reason', 'not_claimed');
  end if;

  if p_outcome = 'sent' then
    update public.account_welcome_ledger
       set status = 'sent', reason = null, finished_at = now(), next_attempt_at = null, last_http = p_http, provider_message_id = left(p_provider_id, 100)
     where user_id = p_user_id;
    begin insert into public.email_events (email, campaign, event) values (null, 'account_welcome', 'sent'); exception when others then null; end;
    return jsonb_build_object('ok', true, 'status', 'sent');
  elsif p_outcome = 'release' then
    -- nothing was sent and the recipient is not at fault (the sender's own provider credentials/configuration were refused): the attempt is handed back, not consumed
    update public.account_welcome_ledger
       set status = 'retry', reason = 'released_not_sent', attempts = greatest(l.attempts - 1, 0), last_http = p_http, next_attempt_at = now() + interval '30 minutes'
     where user_id = p_user_id;
    return jsonb_build_object('ok', true, 'status', 'retry');
  elsif p_outcome = 'permanent' then
    update public.account_welcome_ledger
       set status = 'failed_final', reason = 'provider_rejected', finished_at = now(), next_attempt_at = null, last_http = p_http
     where user_id = p_user_id;
    begin insert into public.email_events (email, campaign, event) values (null, 'account_welcome', 'failed'); exception when others then null; end;
    return jsonb_build_object('ok', true, 'status', 'failed_final');
  elsif l.attempts >= 3 then
    update public.account_welcome_ledger
       set status = 'failed_final', reason = 'retries_exhausted', finished_at = now(), next_attempt_at = null, last_http = p_http
     where user_id = p_user_id;
    begin insert into public.email_events (email, campaign, event) values (null, 'account_welcome', 'failed'); exception when others then null; end;
    return jsonb_build_object('ok', true, 'status', 'failed_final');
  elsif now() - l.created_at > interval '20 hours' then
    update public.account_welcome_ledger
       set status = 'failed_final', reason = 'retry_window_closed', finished_at = now(), next_attempt_at = null, last_http = p_http
     where user_id = p_user_id;
    begin insert into public.email_events (email, campaign, event) values (null, 'account_welcome', 'failed'); exception when others then null; end;
    return jsonb_build_object('ok', true, 'status', 'failed_final');
  else
    update public.account_welcome_ledger
       set status = 'retry', reason = null, last_http = p_http,
           next_attempt_at = now() + case l.attempts when 1 then interval '30 minutes' else interval '2 hours' end
     where user_id = p_user_id;
    return jsonb_build_object('ok', true, 'status', 'retry');
  end if;
end $fn$;
comment on function public.account_welcome_finish_v1(uuid, text, integer, text) is 'W1-account-welcome v1: record the outcome of one join-greeting attempt (service_role only)';

-- ---------------------------------------------------------------------------------------------------------------------------
-- 6. COUNTS ONLY (no address, no user id).
-- ---------------------------------------------------------------------------------------------------------------------------
create or replace function public.account_welcome_dry_run_v1(p_cutoff timestamptz default null)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select jsonb_build_object(
    'cutoff', coalesce(p_cutoff, public.account_welcome_cutoff_v1()),
    'would_send_now', (select count(*) from public.fn_account_welcome_verdicts_v1(p_cutoff) where v_verdict = 'eligible'),
    'by_verdict', coalesce((select jsonb_object_agg(v_verdict, n) from (select v_verdict, count(*) as n from public.fn_account_welcome_verdicts_v1(p_cutoff) group by 1) t), '{}'::jsonb),
    'eligible_by_newsletter_state', coalesce((select jsonb_object_agg(v_newsletter_state, n)
                                                from (select v_newsletter_state, count(*) as n from public.fn_account_welcome_verdicts_v1(p_cutoff) where v_verdict = 'eligible' group by 1) t), '{}'::jsonb));
$fn$;
comment on function public.account_welcome_dry_run_v1(timestamptz) is 'W1-account-welcome v1: counts per verdict, optionally for a simulated cutoff (service_role only)';

create or replace function public.account_welcome_status_v1()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select jsonb_build_object(
    'by_status', coalesce((select jsonb_object_agg(status, n) from (select status, count(*) as n from public.account_welcome_ledger group by 1) t), '{}'::jsonb),
    'unknown_needs_review', (select count(*) from public.account_welcome_ledger where status = 'unknown'),
    'retry_waiting', (select count(*) from public.account_welcome_ledger where status = 'retry'),
    'oldest_claimed_minutes', (select floor(extract(epoch from now() - min(claimed_at)) / 60)::int from public.account_welcome_ledger where status = 'claimed'));
$fn$;
comment on function public.account_welcome_status_v1() is 'W1-account-welcome v1: ledger counts per status (service_role only)';

-- ---------------------------------------------------------------------------------------------------------------------------
-- 7. GRANTS. Supabase default privileges open every new function to anon/authenticated/service_role: close them, then open the one role needed.
-- ---------------------------------------------------------------------------------------------------------------------------
revoke all on function public.account_welcome_cutoff_v1()                                   from public, anon, authenticated, service_role;
revoke all on function public.fn_account_welcome_verdicts_v1(timestamptz)                   from public, anon, authenticated, service_role;
revoke all on function public.account_welcome_claim_v1(integer)                              from public, anon, authenticated;
revoke all on function public.account_welcome_finish_v1(uuid, text, integer, text)           from public, anon, authenticated;
revoke all on function public.account_welcome_dry_run_v1(timestamptz)                        from public, anon, authenticated;
revoke all on function public.account_welcome_status_v1()                                    from public, anon, authenticated;
grant execute on function public.account_welcome_claim_v1(integer)                           to service_role;
grant execute on function public.account_welcome_finish_v1(uuid, text, integer, text)        to service_role;
grant execute on function public.account_welcome_dry_run_v1(timestamptz)                     to service_role;
grant execute on function public.account_welcome_status_v1()                                 to service_role;

commit;
