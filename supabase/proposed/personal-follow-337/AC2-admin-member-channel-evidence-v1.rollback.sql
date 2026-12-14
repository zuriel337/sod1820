-- AC2-admin-member-channel-evidence-v1.rollback.sql
-- ROLLBACK PROPOSAL for AC2-admin-member-channel-evidence-v1.sql: NOT APPLIED, NOT RUN AGAINST THE DATABASE (2.12.2026). Same approval rule.
-- AC2 added one read-only function and replaced nothing; admin_system_health (md5 e00bbb9401b8d8fcddef28f6c356d7bd), admin_command_center
-- (md5 299d51f7ae21bd9109a1a8bcc74e9f4a) and admin_notify_get (md5 7c0697969db92dac87afb789c75c5cb6) were never touched by the apply file.
begin;

do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public' and p.proname = 'admin_member_channel_evidence_v1'
                and coalesce(obj_description(p.oid, 'pg_proc'), '') not like 'AC2-admin-member-channel-evidence v1%') then
    raise exception 'AC2 rollback guard: public.admin_member_channel_evidence_v1 is not this proposal''s: stop';
  end if;
end $$;

drop function if exists public.admin_member_channel_evidence_v1();

do $$
begin
  if to_regprocedure('public.admin_member_channel_evidence_v1()') is not null then
    raise exception 'AC2 rollback post-check: the function remains: nothing is committed';
  end if;
end $$;

commit;
