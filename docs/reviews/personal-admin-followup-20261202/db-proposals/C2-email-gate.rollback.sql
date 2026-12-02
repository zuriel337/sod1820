-- C2-email-gate.rollback.sql
-- ROLLBACK PROPOSAL for C2-email-gate.sql: NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026). Same approval rule as the apply file.
-- (The continuity decisions table stays, as evidence.) After this file the claim PATCH of notify-reply-email is no longer gated in the database: the original (consent-blind) behaviour returns
-- exactly as it was. If the stage-2 edge diff was deployed, redeploy the as-read source first (evidence/notify-reply-email.index.ts.as-read),
-- because the stage-2 function calls notification_email_targets_v1, which this file removes.
begin;

do $$
declare k text; v text; v_trg text;
  v_expect constant jsonb := jsonb_build_object(
    'fn_user_notification_wa_project()', '935373b5ec737523b9e45b7930687046',
    'outbox_mark_system(text,text,text)', '45c3bcec90e9e2c6bdf184a539a3d62d');
begin
  for k in select jsonb_object_keys(v_expect) loop
    select md5(pg_get_functiondef(to_regprocedure('public.' || k))) into v;
    if v is distinct from (v_expect ->> k) then raise exception 'C2 rollback guard: public.% has md5 % (expected %): stop', k, coalesce(v, '<missing>'), (v_expect ->> k); end if;
  end loop;
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public'
                and p.proname in ('fn_notification_channel_allowed_v1', 'notification_email_targets_v1', 'fn_user_notification_email_gate_v1', 'fn_notification_continuity_basis_v1', 'fn_continuity_decision_append_only_v1', 'notification_channel_sending_v1')
                and coalesce(obj_description(p.oid, 'pg_proc'), '') not like 'C2-email-gate v2%') then
    raise exception 'C2 rollback guard: a function with this proposal''s name is not this proposal''s: stop';
  end if;
end $$;

drop trigger if exists trg_user_notification_email_gate_v1 on public.user_notifications;
drop function if exists public.fn_user_notification_email_gate_v1();
drop function if exists public.notification_email_targets_v1(integer);
drop function if exists public.notification_channel_sending_v1();
drop function if exists public.fn_notification_channel_allowed_v1(uuid, text, timestamptz);
drop function if exists public.fn_notification_continuity_basis_v1(uuid, text);
-- The table notification_continuity_decision and its append-only function are LEFT in place on purpose: they are the record of the operator's decisions (append-only,
-- no client privilege). Re-applying C2 re-uses them; withdraw the decisions with C2b's rollback first if they should stop applying.

do $$
declare v_trg text;
begin
  select string_agg(tgname, ',' order by tgname) into v_trg from pg_trigger where tgrelid = 'public.user_notifications'::regclass and not tgisinternal;
  if v_trg is distinct from 'trg_user_notification_wa_project' then
    raise exception 'C2 rollback post-check: trigger set on user_notifications is % (expected only the whatsapp projection): nothing is committed', coalesce(v_trg, '<none>');
  end if;
  if md5(pg_get_functiondef(to_regprocedure('public.fn_user_notification_wa_project()'))) is distinct from '935373b5ec737523b9e45b7930687046' then
    raise exception 'C2 rollback post-check: fn_user_notification_wa_project changed: nothing is committed';
  end if;
end $$;

commit;
