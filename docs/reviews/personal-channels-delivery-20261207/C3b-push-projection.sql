-- C3b-push-projection.sql  — applicable version of the C3 draft (7.12.2026). NOT APPLIED. Needs ZURIEL's exact-hash approval.
-- Requires C1 and C2 (calls public.fn_notification_channel_allowed_v1). Adds four service_role-only functions; no table, no policy, no data change.
-- The spec-only guard of C3 was removed; bodies are otherwise identical to the reviewed draft. dm body is never returned (title only).
-- Rollback: C3b-push-projection.rollback.sql
begin;


-- Requires C1 and C2 (calls fn_notification_channel_allowed_v1). Dry-run in a rolled-back transaction before approval (see README).
create or replace function public.notification_push_targets_v1(p_limit integer default 50)
returns table (id uuid, user_id uuid, kind text, title text, body text, link text)
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select n.id, n.user_id, n.kind, n.title,
         case when n.kind = 'dm' then null else n.body end,     -- never put a private-message body into a push payload
         n.link
    from public.user_notifications n
   where n.user_id is not null
     and not ('push' = any (n.channels_sent))
     and n.created_at > now() - interval '6 hours'              -- a push that arrives a day late is noise
     and exists (select 1 from public.push_subscriptions s where s.user_id = n.user_id)
     and public.fn_notification_channel_allowed_v1(n.user_id, 'push', n.created_at)
   order by n.created_at asc
   limit least(greatest(coalesce(p_limit, 50), 1), 200)
$fn$;
comment on function public.notification_push_targets_v1(integer) is 'C3b-push-projection: notifications that may be pushed now (service role only)';
revoke all on function public.notification_push_targets_v1(integer) from public, anon, authenticated, service_role;
grant execute on function public.notification_push_targets_v1(integer) to service_role;

create or replace function public.notification_push_subscriptions_v1(p_user uuid)
returns table (endpoint text, p256dh text, auth text)
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select s.endpoint, s.p256dh, s.auth from public.push_subscriptions s where s.user_id = p_user
$fn$;
comment on function public.notification_push_subscriptions_v1(uuid) is 'C3b-push-projection: one member''s own subscription keys (service role only)';
revoke all on function public.notification_push_subscriptions_v1(uuid) from public, anon, authenticated, service_role;
grant execute on function public.notification_push_subscriptions_v1(uuid) to service_role;

create or replace function public.notification_push_claim_v1(p_id uuid) returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare v_n integer;
begin
  update public.user_notifications n
     set channels_sent = array_append(n.channels_sent, 'push')
   where n.id = p_id and not ('push' = any (n.channels_sent))
     and n.user_id is not null
     and public.fn_notification_channel_allowed_v1(n.user_id, 'push', n.created_at);
  get diagnostics v_n = row_count;
  return v_n = 1;
end $fn$;
comment on function public.notification_push_claim_v1(uuid) is 'C3b-push-projection: record a push send for a notification if the member still allows it (service role only)';
revoke all on function public.notification_push_claim_v1(uuid) from public, anon, authenticated, service_role;
grant execute on function public.notification_push_claim_v1(uuid) to service_role;

create or replace function public.notification_push_release_v1(p_id uuid) returns void
language sql
security definer
set search_path = public, pg_temp
as $fn$
  update public.user_notifications set channels_sent = array_remove(channels_sent, 'push') where id = p_id
$fn$;
comment on function public.notification_push_release_v1(uuid) is 'C3b-push-projection: undo a push claim when no subscription accepted the send (service role only)';
revoke all on function public.notification_push_release_v1(uuid) from public, anon, authenticated, service_role;
grant execute on function public.notification_push_release_v1(uuid) to service_role;

commit;
