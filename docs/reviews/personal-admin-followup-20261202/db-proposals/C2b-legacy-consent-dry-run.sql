-- C2b-legacy-consent-dry-run.sql  READ ONLY (a single SELECT; counts only, no member id, email or name). Safe to run on production before C1 exists.
-- Same candidate rule as C2b-legacy-consent-import.sql, except that it cannot exclude members who already have a ledger row (the ledger does not exist yet).
-- Result of 2.12.2026 (production, read-only): A=3, B=2, C=4, D=1 (held), E=0, F=0, X=0; sends in the last 90 days 6 / 25 / 39 / 2.
with served as (
  select n.user_id, count(*) as sends
    from public.user_notifications n
   where n.kind = 'reply' and 'email' = any (n.channels_sent) and n.user_id is not null and n.created_at > now() - interval '90 days'
   group by n.user_id),
j as (
  select s.user_id, s.sends, p.channels as pref_channels, b.source as sub_source, b.active as sub_active, b.unsubscribed_at as sub_unsub, (b.id is not null) as has_sub
    from served s
    join public.users u on u.id = s.user_id and nullif(btrim(coalesce(u.email, '')), '') is not null
    left join public.notification_prefs p on p.user_id = s.user_id
    left join public.subscribers b on lower(b.email) = lower(u.email)),
c as (
  select user_id, sends,
         case when 'email' = any (coalesce(pref_channels, '{}'::text[])) then 'A'
              when not has_sub then 'E'
              when sub_unsub is not null then 'F'
              when sub_active and sub_source = 'site-signup' then 'C'
              when sub_active and sub_source = 'mailpoet-import' then 'B'
              when not sub_active then 'D'
              else 'X' end as cls
    from j)
select cls, count(*) as members, sum(sends) as sends_90d,
       case cls when 'A' then 'continuity decision: member_saved_choice' when 'B' then 'continuity decision: service_continuity (old list)' when 'C' then 'continuity decision: service_continuity (account subscription)'
                else 'HELD: nothing written' end as action
  from c group by cls order by cls;
