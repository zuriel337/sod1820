-- C2b-legacy-consent-import.rollback.sql
-- ROLLBACK of C2b (not applied; proposal). The decisions table is append-only, so nothing is deleted: for every member whose LATEST email continuity row is still 'decide',
-- one 'withdraw' row is appended (decided_by ZURIEL). After this, those members get no reply email until they give explicit consent themselves (C2 v2 still applies).
begin;

do $$
begin
  if to_regclass('public.notification_continuity_decision') is null then raise exception 'C2b rollback: the continuity decisions table does not exist: stop'; end if;
end $$;

insert into public.notification_continuity_decision (user_id, channel, action, basis, reason, decided_by)
select l.user_id, 'email', 'withdraw', l.basis, 'c2b-rollback', 'ZURIEL'
  from (select distinct on (c.user_id) c.user_id, c.action, c.basis
          from public.notification_continuity_decision c where c.channel = 'email' order by c.user_id, c.id desc) l
 where l.action = 'decide';

commit;
