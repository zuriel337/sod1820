-- RELEASE ONLY, after deploying the replacement of the old reply sender. One cutover clock for UI and worker.
begin;
lock table public.user_notifications,public.bot_outbox in share row exclusive mode;
do $$ begin
 if exists(select 1 from public.bot_outbox where bot='system' and done_key like 'un-wa:%' and status='sending') then raise exception 'personal WhatsApp delivery in flight'; end if;
end $$;
-- Cut over only the per-notification projection. OTP and unrelated system queues retain their existing worker.
drop trigger if exists trg_user_notification_wa_project on public.user_notifications;
update public.bot_outbox set status='expired',last_at=now() where bot='system' and done_key like 'un-wa:%' and status='pending';
alter table public.user_notifications alter column external_digest set default '{"whatsapp":{"state":"pending"},"push":{"state":"pending"}}'::jsonb;
do $activate$
begin
 if public.personal_mail_active_since_337() is null then
   execute format('create or replace function public.personal_mail_active_since_337() returns timestamptz language sql stable set search_path='''' as %L',
     'select '||quote_literal(clock_timestamp())||'::timestamptz');
 end if;
end $activate$;
alter table public.user_notifications alter column mail_state set default 'pending';
commit;
