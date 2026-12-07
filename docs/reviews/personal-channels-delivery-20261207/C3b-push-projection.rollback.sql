-- C3b rollback: drops the four functions only. Notifications already marked 'push' in channels_sent stay (history). Not run.
begin;
drop function if exists public.notification_push_release_v1(uuid);
drop function if exists public.notification_push_claim_v1(uuid);
drop function if exists public.notification_push_subscriptions_v1(uuid);
drop function if exists public.notification_push_targets_v1(integer);
commit;
