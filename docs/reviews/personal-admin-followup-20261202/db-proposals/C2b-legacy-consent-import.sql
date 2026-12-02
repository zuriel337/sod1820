-- C2b-legacy-consent-import.sql
-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026). A DATA change (rows in the consent ledger) to project linswmnnkjxvweumprav.
-- Needs ZURIEL's explicit approval of THIS exact file (sha256 in 00-README.md) AND of the counts it is written against (below), under 0.4.
-- REQUIRES C1 and C2 v2 to be applied first. Apply it IMMEDIATELY BEFORE C2 takes effect for these members, in the same approval window (README gives the order).
--
-- WHY (ZURIEL, 2.12.2026): "do not stop reply emails to the existing members only because they have no documented preference in the new mechanism;
-- check their prior sign-up and consents; keep continuity without unnecessary approvals and without ignoring their prior choice."
-- C2 v2 sends a reply email only with a documented grant in the ledger. Today 10 members are served without one. This file gives each of them the
-- documented basis they ALREADY have, once, and nothing else:
--
--   class A  legacy.prefs-email            3 members: they chose email themselves earlier (email in notification_prefs.channels). Row dated at their own
--                                          prefs.updated_at. Their saved channel stays the consent: removing it, or a revoke in the personal area, ends it.
--   class B  transitional.mailpoet-active  2 members: an active subscription imported from the old mailing list (subscribers.source 'mailpoet-import'), never unsubscribed.
--   class C  transitional.signup-active    4 members: an active subscription created when the account was created (subscribers.source 'site-signup': the account trigger handle_new_user
--                                          inserted it, general purpose, no consent timestamp), never unsubscribed. It is evidence of the account and of the list they were put on,
--                                          NOT an explicit consent to reply emails; that is why the token says 'transitional' and why the stop is one tap in the personal area.
--            (B and C: the service they already receive continues; they are NOT asked to approve again; a revoke in the personal area ends it at once,
--             and the reply email carries that link once the edge diff (stage 2) is deployed.)
--   HELD (not imported, nothing granted for them; they get no reply email until they choose it themselves, and the personal area offers it):
--   class D  inactive subscription          1 member: subscribers.active = false, never unsubscribed (imported list, flagged inactive): possibly a prior opt-out. DECISION for ZURIEL.
--   class E  no subscription row at all     0 members.            class F  unsubscribed (unsubscribed_at set)   0 members.
--   class X  active but from another source 0 members.
--
-- WHO IS A CANDIDATE: a member with an account email, who was sent a reply email in the last 90 days (evidence the service reached them), and who has NO row
-- in the ledger for email (so a choice they already made in the new mechanism is never overwritten). Subscription is matched by lower(email) (subscribers has no user id).
-- WHAT IT WRITES: one 'grant' row per imported member in notification_channel_consent (channel email, source = the class token above, no free text). Nothing else:
-- no prefs row, no subscribers row, no notification, no send. Reply emails are a PERSONAL track; this does not subscribe anyone to any mailing.
-- This is NOT consent to marketing or to the general mailing, and it does not carry the join greeting.
--
-- FAIL-CLOSED: the seven counts below are the ones read from production on 2.12.2026 (read-only). If the live counts differ at apply time, NOTHING is written
-- and the file stops with the live counts, so ZURIEL approves the new numbers instead of this file approving unseen members.
-- IDEMPOTENT: a second run finds no candidates and writes nothing. ROLLBACK: C2b-legacy-consent-import.rollback.sql (appends revoke rows, deletes nothing).
begin;

do $$
begin
  if to_regclass('public.notification_channel_consent') is null
     or coalesce(obj_description(to_regclass('public.notification_channel_consent'), 'pg_class'), '') not like 'C1-channel-consent v1%' then
    raise exception 'C2b guard: C1 (notification_channel_consent) is not applied: stop';
  end if;
  if to_regprocedure('public.fn_notification_consent_basis_v1(text)') is null
     or coalesce(obj_description(to_regprocedure('public.fn_notification_consent_basis_v1(text)'), 'pg_proc'), '') not like 'C2-email-gate v2%' then
    raise exception 'C2b guard: C2 v2 (fn_notification_consent_basis_v1) is not applied: stop';
  end if;
  if to_regclass('public.subscribers') is null or to_regclass('public.users') is null or to_regclass('public.notification_prefs') is null or to_regclass('public.user_notifications') is null then
    raise exception 'C2b guard: a required table is missing: stop';
  end if;
end $$;

create temp table c2b_candidates on commit drop as
with served as (
  select n.user_id, count(*) as sends
    from public.user_notifications n
   where n.kind = 'reply' and 'email' = any (n.channels_sent) and n.user_id is not null
     and n.created_at > now() - interval '90 days'
   group by n.user_id),
j as (
  select s.user_id, s.sends,
         p.channels as pref_channels, p.updated_at as pref_at,
         b.source as sub_source, b.active as sub_active, b.unsubscribed_at as sub_unsub, (b.id is not null) as has_sub
    from served s
    join public.users u on u.id = s.user_id and nullif(btrim(coalesce(u.email, '')), '') is not null
    left join public.notification_prefs p on p.user_id = s.user_id
    left join public.subscribers b on lower(b.email) = lower(u.email)
   where not exists (select 1 from public.notification_channel_consent k where k.user_id = s.user_id and k.channel = 'email'))
select user_id, sends,
       case when 'email' = any (coalesce(pref_channels, '{}'::text[])) then 'A'
            when not has_sub then 'E'
            when sub_unsub is not null then 'F'
            when sub_active and sub_source = 'site-signup' then 'C'
            when sub_active and sub_source = 'mailpoet-import' then 'B'
            when not sub_active then 'D'
            else 'X' end as cls,
       case when 'email' = any (coalesce(pref_channels, '{}'::text[])) then 'legacy.prefs-email'
            when has_sub and sub_unsub is null and sub_active and sub_source = 'site-signup' then 'transitional.signup-active'
            when has_sub and sub_unsub is null and sub_active and sub_source = 'mailpoet-import' then 'transitional.mailpoet-active'
       end as token,
       least(coalesce(pref_at, now()), now()) as pref_at
  from j;

do $$
declare
  v_a int; v_b int; v_c int; v_d int; v_e int; v_f int; v_x int; v_have_import boolean; v_written int;
  -- the counts read from production on 2.12.2026 (read-only dry run): A=3, B=2, C=4, held D=1, E=0, F=0, X=0
  c_a constant int := 3; c_b constant int := 2; c_c constant int := 4; c_d constant int := 1; c_e constant int := 0; c_f constant int := 0; c_x constant int := 0;
begin
  select count(*) filter (where cls='A'), count(*) filter (where cls='B'), count(*) filter (where cls='C'), count(*) filter (where cls='D'),
         count(*) filter (where cls='E'), count(*) filter (where cls='F'), count(*) filter (where cls='X')
    into v_a, v_b, v_c, v_d, v_e, v_f, v_x from c2b_candidates;
  select exists (select 1 from public.notification_channel_consent where channel = 'email' and (source like 'legacy.%' or source like 'transitional.%')) into v_have_import;

  if v_a + v_b + v_c = 0 and v_have_import then
    raise notice 'C2b: already applied (no candidates left, import rows exist): nothing written';
    return;
  end if;
  if (v_a, v_b, v_c, v_d, v_e, v_f, v_x) is distinct from (c_a, c_b, c_c, c_d, c_e, c_f, c_x) then
    raise exception 'C2b guard: live counts A=%, B=%, C=%, held D=%, E=%, F=%, X=% differ from the approved A=3, B=2, C=4, D=1, E=0, F=0, X=0: nothing is written; present the new counts to ZURIEL',
      v_a, v_b, v_c, v_d, v_e, v_f, v_x;
  end if;

  insert into public.notification_channel_consent (user_id, channel, action, source, created_at)
    select user_id, 'email', 'grant', token, case when cls = 'A' then pref_at else now() end from c2b_candidates where token is not null;
  get diagnostics v_written = row_count;
  if v_written <> c_a + c_b + c_c then raise exception 'C2b post-check: wrote % rows, expected %: nothing is committed', v_written, c_a + c_b + c_c; end if;
  raise notice 'C2b: wrote % documented grants (A=%, B=%, C=%); held without a grant: D=%', v_written, v_a, v_b, v_c, v_d;
end $$;

commit;
