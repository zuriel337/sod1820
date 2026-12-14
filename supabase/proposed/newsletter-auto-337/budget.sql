-- Review candidate. The one budget row lives in the existing private send ledger.
begin;
alter table public.newsletter_sends add column if not exists quota_state jsonb,
  add column if not exists auto_payload jsonb;
create or replace function public.reserve_mail_slot_337(p_kind text,p_usage jsonb)
returns boolean language plpgsql security invoker set search_path='' as $$
declare
 d jsonb := p_usage->'daily'; m jsonb := p_usage->'monthly'; old jsonb;
 dr timestamptz := (d->>'resets_at')::timestamptz; mr timestamptz := (m->>'resets_at')::timestamptz;
 du integer; mu integer; nl integer; ts timestamptz:=clock_timestamp();
begin
 if p_kind not in ('newsletter','personal') or p_kind is null
    or dr is null or mr is null or dr <= ts + interval '15 seconds' or mr <= ts + interval '15 seconds'
    or dr > ts + interval '25 hours' or mr > ts + interval '32 days'
    or not coalesce((d->>'used') ~ '^\d+$' and (m->>'used') ~ '^\d+$'
      and (d->>'limit') ~ '^\d+$' and (m->>'limit') ~ '^\d+$',false) then return false; end if;
 insert into public.newsletter_sends(campaign,email,status,error)
 values ('_mail_budget','~quota-control','released','control') on conflict(campaign,email) do nothing;
 select quota_state into old from public.newsletter_sends where campaign='_mail_budget' and email='~quota-control' for update;
 if (old->>'dr')::timestamptz > dr or (old->>'mr')::timestamptz > mr then return false; end if;
 du := (d->>'used')::int; mu := (m->>'used')::int;
 if (old->>'dr')::timestamptz=dr then
   du:=greatest(du,(old->>'du')::int); nl:=(old->>'nl')::int;
 else
   -- Include recipients accepted or of uncertain outcome before the first reservation, including a mid-day rollout.
   select count(*) into nl from public.newsletter_sends where email not like '~%' and
    ((sent_at>=dr-interval '1 day' and sent_at<dr) or (status in ('sending','uncertain') and queued_at>=dr-interval '1 day' and queued_at<dr));
 end if;
 if (old->>'mr')::timestamptz=mr then mu:=greatest(mu,(old->>'mu')::int); end if;
 if (p_kind='newsletter' and nl>=80) or du>=least((d->>'limit')::int,100)-20 or mu>=(m->>'limit')::int-20 then return false; end if;
 update public.newsletter_sends set quota_state=jsonb_build_object('dr',dr,'mr',mr,'du',du+1,'mu',mu+1,'nl',nl+(p_kind='newsletter')::int)
 where campaign='_mail_budget' and email='~quota-control';
 return true;
end $$;
revoke all on function public.reserve_mail_slot_337(text,jsonb) from public,anon,authenticated;
grant execute on function public.reserve_mail_slot_337(text,jsonb) to service_role;
commit;
