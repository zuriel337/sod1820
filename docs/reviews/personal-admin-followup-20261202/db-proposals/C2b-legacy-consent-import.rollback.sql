-- C2b-legacy-consent-import.rollback.sql
-- ROLLBACK of C2b (not applied; proposal). The ledger is append-only, so nothing is deleted: for every member whose LATEST email ledger action is still
-- the grant written by C2b (token legacy.* or transitional.*), one 'revoke' row is appended (source 'c2b-rollback'). Members who changed their own
-- choice after the import (a later row) are untouched. After this, those members get no reply email until they choose it themselves (C2 v2 still applies).
begin;

do $$
begin
  if to_regclass('public.notification_channel_consent') is null then raise exception 'C2b rollback: the ledger does not exist: stop'; end if;
end $$;

insert into public.notification_channel_consent (user_id, channel, action, source)
select l.user_id, 'email', 'revoke', 'c2b-rollback'
  from (select distinct on (k.user_id) k.user_id, k.action, k.source
          from public.notification_channel_consent k where k.channel = 'email' order by k.user_id, k.id desc) l
 where l.action = 'grant' and (l.source like 'legacy.%' or l.source like 'transitional.%');

commit;
