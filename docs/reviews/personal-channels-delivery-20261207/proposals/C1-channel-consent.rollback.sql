-- C1-channel-consent.rollback.sql
-- ROLLBACK PROPOSAL for C1-channel-consent.sql: NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026). Same approval rule as the apply file.
-- C1 replaced no existing object, so "restoring the original md5s" means: remove only what C1 added, and prove the three relied-on
-- originals are unchanged before and after. Apply the rollbacks in reverse order: AC2, then C2, then C1.
--
-- EVIDENCE IS PRESERVED: if the ledger holds rows, this file REFUSES to drop it. To drop it anyway (after archiving the rows),
-- the operator must first run, in the same session:   set sod.allow_ledger_drop = 'yes';
-- Prefs changes made through notification_channel_set_v1 stay in notification_prefs (they are the member's own settings).
begin;

do $$
declare k text; v text; n bigint;
  v_expect constant jsonb := jsonb_build_object(
    'fn_user_notification_wa_project()',                             '935373b5ec737523b9e45b7930687046',
    'push_subscription_upsert_v1(text,text,text,text[],text,text)',  '3ea7bc8be3266300e8f66b964f719b18',
    'verify_wa_link_code(text,text)',                                '2ca92dcc7aeef1d2b6fe99ca96fe8959');
begin
  for k in select jsonb_object_keys(v_expect) loop
    select md5(pg_get_functiondef(to_regprocedure('public.' || k))) into v;
    if v is distinct from (v_expect ->> k) then raise exception 'C1 rollback guard: public.% has md5 % (expected %): stop', k, coalesce(v, '<missing>'), (v_expect ->> k); end if;
  end loop;

  -- later layers must be removed first
  if to_regprocedure('public.notification_email_targets_v1(integer)') is not null
     or to_regprocedure('public.fn_notification_channel_allowed_v1(uuid,text,timestamptz)') is not null then
    raise exception 'C1 rollback guard: C2 objects still exist (they read the ledger): roll back C2 first';
  end if;
  if to_regprocedure('public.admin_member_channel_evidence_v1()') is not null then
    raise exception 'C1 rollback guard: AC2 still exists (it reads the ledger): roll back AC2 first';
  end if;

  -- only ever drop objects that carry this proposal's marker
  if to_regclass('public.notification_channel_consent') is not null then
    if coalesce(obj_description(to_regclass('public.notification_channel_consent'), 'pg_class'), '') not like 'C1-channel-consent v1%' then
      raise exception 'C1 rollback guard: the ledger table is not this proposal''s: stop';
    end if;
    execute 'select count(*) from public.notification_channel_consent' into n;
    if n > 0 and coalesce(current_setting('sod.allow_ledger_drop', true), '') <> 'yes' then
      raise exception 'C1 rollback guard: the consent ledger holds % row(s). Archive them, then run: set sod.allow_ledger_drop = ''yes''; and re-run this file', n;
    end if;
  end if;
  if exists (select 1 from pg_proc p join pg_namespace n2 on n2.oid = p.pronamespace
              where n2.nspname = 'public'
                and p.proname in ('notification_channel_set_v1', 'notification_channel_state_v1', 'fn_notification_consent_append_only_v1')
                and coalesce(obj_description(p.oid, 'pg_proc'), '') not like 'C1-channel-consent v1%') then
    raise exception 'C1 rollback guard: a function with this proposal''s name is not this proposal''s: stop';
  end if;
end $$;

drop function if exists public.notification_channel_set_v1(text, boolean, text);
drop function if exists public.notification_channel_state_v1();
drop trigger if exists trg_notification_consent_append_only_v1 on public.notification_channel_consent;
drop table if exists public.notification_channel_consent;
drop function if exists public.fn_notification_consent_append_only_v1();

do $$
declare k text; v text;
  v_expect constant jsonb := jsonb_build_object(
    'fn_user_notification_wa_project()',                             '935373b5ec737523b9e45b7930687046',
    'push_subscription_upsert_v1(text,text,text,text[],text,text)',  '3ea7bc8be3266300e8f66b964f719b18',
    'verify_wa_link_code(text,text)',                                '2ca92dcc7aeef1d2b6fe99ca96fe8959');
begin
  for k in select jsonb_object_keys(v_expect) loop
    select md5(pg_get_functiondef(to_regprocedure('public.' || k))) into v;
    if v is distinct from (v_expect ->> k) then raise exception 'C1 rollback post-check: public.% changed: nothing is committed', k; end if;
  end loop;
  if to_regclass('public.notification_channel_consent') is not null
     or to_regprocedure('public.notification_channel_set_v1(text,boolean,text)') is not null
     or to_regprocedure('public.notification_channel_state_v1()') is not null then
    raise exception 'C1 rollback post-check: objects remain: nothing is committed';
  end if;
end $$;

commit;
