-- After pausing the scheduled pulse, stop new deliveries and retain receipts and the original snapshot.
begin;
lock table public.user_notifications, public.newsletter_sends in share row exclusive mode;
do $$
begin
 if exists(select 1 from public.personal_delivery_337 where state='sending' and claimed_at>now()-interval '20 minutes')
  or exists(select 1 from public.newsletter_sends where campaign='etat-hazot-20261212-1a26c091' and email='~campaign-lock' and status='locked')
 then raise exception 'wait for in-flight results before pausing'; end if;
end $$;
create or replace function public.personal_mail_active_since_337() returns timestamptz language sql stable set search_path='' as $$select null::timestamptz$$;
alter table public.user_notifications alter column mail_state drop default, alter column external_digest drop default;
update public.newsletter_sends set auto_payload=null where campaign='etat-hazot-20261212-1a26c091' and email='~campaign-lock';
commit;
