-- Apply after C1 and AC2, before enabling the candidate sender. No backfill.
begin;
alter table public.user_notifications add column if not exists mail_state text,
  add column if not exists mail_batch uuid, add column if not exists mail_claimed_at timestamptz;
-- Opt-in selection begins only at the separately approved cutover.
create index if not exists personal_mail_pending_337 on public.user_notifications(created_at,user_id) where mail_state='pending';
create index if not exists personal_mail_batch_337 on public.user_notifications(mail_batch) where mail_batch is not null;
create index if not exists personal_mail_cadence_337 on public.user_notifications(user_id,mail_claimed_at) where mail_batch is not null;

-- A single private activation boundary also drives the member's channel status.
do $bootstrap$
begin
 if to_regprocedure('public.personal_mail_active_since_337()') is null then
  execute 'create function public.personal_mail_active_since_337() returns timestamptz language sql stable set search_path='''' as ''select null::timestamptz''';
 end if;
end $bootstrap$;
revoke all on function public.personal_mail_active_since_337() from public,anon,authenticated;

-- Bind the affirmative action to the then-verified destination. A changed address needs a new grant.
alter table public.notification_channel_consent add column if not exists mail_identity bytea;
create or replace function public.notification_bind_mail_337() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.channel='email' and new.action='grant' then
  select sha256(convert_to(lower(trim(a.email)), 'UTF8')) into new.mail_identity
  from auth.users a join public.users u on u.id=a.id
  where a.id=new.user_id and lower(trim(a.email))=lower(trim(u.email)) and a.email_confirmed_at is not null;
  if new.mail_identity is null then raise exception 'verified email required'; end if;
 end if;
 return new;
end $$;
revoke all on function public.notification_bind_mail_337() from public,anon,authenticated;
drop trigger if exists notification_bind_mail_337 on public.notification_channel_consent;
create trigger notification_bind_mail_337 before insert on public.notification_channel_consent for each row execute function public.notification_bind_mail_337();

-- Older preference screens can also remove email. Preserve that decision if an old client adds a channel later.
create or replace function public.personal_mail_preference_removed_337() returns trigger
language plpgsql security definer set search_path='' as $$
declare ch text;
begin
 foreach ch in array array['email','whatsapp','push'] loop
 if old.user_id is null or not (ch=any(coalesce(old.channels,'{}'::text[]))) then continue; end if;
 if tg_op='UPDATE' and new.user_id=old.user_id and ch=any(coalesce(new.channels,'{}'::text[])) then continue; end if;
 if exists(select 1 from public.users where id=old.user_id) and
    (select action from public.notification_channel_consent where user_id=old.user_id and channel=ch order by created_at desc,id desc limit 1)='grant' then
   insert into public.notification_channel_consent(user_id,channel,action,source) values(old.user_id,ch,'revoke','preference-removal');
 end if;
 end loop;
 return null;
end $$;
revoke all on function public.personal_mail_preference_removed_337() from public,anon,authenticated;
drop trigger if exists personal_mail_preference_removed_337 on public.notification_prefs;
create constraint trigger personal_mail_preference_removed_337 after update or delete on public.notification_prefs
 deferrable initially deferred for each row execute function public.personal_mail_preference_removed_337();

-- Phone grants bind to the verified link; device grants bind to the subscription and its current key pair.
create or replace view public.personal_channel_dest_337 with (security_barrier=true) as
select w.user_id,'whatsapp'::text channel, null::text device_key,
 encode(sha256(convert_to(concat_ws('|',w.id,w.phone,extract(epoch from w.verified_at)),'UTF8')),'hex') binding,
 jsonb_build_object('phone',w.phone) dest
from public.wa_account_links w where w.verified_at is not null and w.phone ~ '^[0-9]{8,15}$'
union all
select s.user_id,'push',encode(sha256(convert_to(s.endpoint,'UTF8')),'hex'),
 encode(sha256(convert_to(concat_ws('|',s.id,s.endpoint,s.p256dh,s.auth),'UTF8')),'hex'),
 jsonb_build_object('endpoint',s.endpoint,'keys',jsonb_build_object('p256dh',s.p256dh,'auth',s.auth))
from public.push_subscriptions s where s.user_id is not null and s.auth<>'' and s.p256dh<>'';
revoke all on public.personal_channel_dest_337 from public,anon,authenticated,service_role;
create or replace view public.personal_mail_member_337 with (security_barrier=true) as
select p.user_id, lower(trim(a.email)) as email,p.topics,g.created_at as granted_at,p.muted_until,
 case when p.intensity='low' then interval '7 days' else interval '1 day' end as cadence
from public.notification_prefs p join public.users u on u.id=p.user_id join auth.users a on a.id=u.id
cross join lateral (select c.* from public.notification_channel_consent c where c.user_id=p.user_id and c.channel='email' order by c.created_at desc,c.id desc limit 1) g
where a.is_anonymous is not true and (a.email_confirmed_at is not null or a.phone_confirmed_at is not null) and public.personal_mail_active_since_337() is not null and g.action='grant' and 'email'=any(p.channels) and a.email_confirmed_at is not null
 and g.mail_identity=sha256(convert_to(lower(trim(a.email)), 'UTF8'))
 and lower(trim(a.email))=lower(trim(u.email))
 and (nullif(trim(p.email),'') is null or lower(trim(p.email))=lower(trim(a.email)))
 and (p.muted_until is null or p.muted_until<=now()) and p.intensity in ('normal','high','low')
 and not exists (select 1 from public.subscribers s where lower(trim(s.email))=lower(trim(a.email)) and (s.unsubscribed_at is not null or s.active is false));
revoke all on public.personal_mail_member_337 from public,anon,authenticated,service_role;

create or replace view public.personal_members_337 with (security_barrier=true) as
select user_id,'email'::text channel,jsonb_build_object('email',email) dest,topics,granted_at,muted_until,cadence from public.personal_mail_member_337
union all
select d.user_id,d.channel,d.dest,p.topics,g.created_at,p.muted_until,case when p.intensity='low' then interval '7 days' else interval '1 day' end
from public.personal_channel_dest_337 d join public.notification_prefs p using(user_id) join auth.users a on a.id=d.user_id
cross join lateral (select c.* from public.notification_channel_consent c where c.user_id=d.user_id and c.channel=d.channel order by c.created_at desc,c.id desc limit 1) g
where a.is_anonymous is not true and (a.email_confirmed_at is not null or a.phone_confirmed_at is not null) and public.personal_mail_active_since_337() is not null and g.action='grant' and g.binding=d.binding and d.channel=any(p.channels)
 and (p.muted_until is null or p.muted_until<=now()) and p.intensity in ('normal','high','low');
revoke all on public.personal_members_337 from public,anon,authenticated,service_role;

alter table public.user_notifications add column if not exists external_digest jsonb;
create or replace view public.personal_delivery_337 with (security_barrier=true) as
select n.id,n.user_id,n.created_at,n.kind,n.source_ref,n.source_topic,n.channels_sent,n.email,v.* from public.user_notifications n
cross join lateral (values ('email',n.mail_state,n.mail_batch,n.mail_claimed_at),
 ('push',n.external_digest#>>'{push,state}',(n.external_digest#>>'{push,batch}')::uuid,(n.external_digest#>>'{push,at}')::timestamptz),
 ('whatsapp',n.external_digest#>>'{whatsapp,state}',(n.external_digest#>>'{whatsapp,batch}')::uuid,(n.external_digest#>>'{whatsapp,at}')::timestamptz)
 ) v(channel,state,batch,claimed_at) where v.state is not null;
revoke all on public.personal_delivery_337 from public,anon,authenticated,service_role;
create or replace view public.personal_eligible_337 with (security_barrier=true) as
select n.id,n.user_id,m.dest,n.channel,n.created_at,n.state,n.batch,m.cadence,n.kind
from public.personal_delivery_337 n join public.personal_members_337 m using(user_id,channel)
where n.state in ('pending','claimed') and n.created_at>=public.personal_mail_active_since_337() and n.created_at>=m.granted_at and n.created_at>=coalesce(m.muted_until,'-infinity'::timestamptz)
 and (n.channel<>'email' or lower(trim(n.email))=m.dest->>'email') and not (n.channel=any(coalesce(n.channels_sent,'{}'::text[])))
 and ((n.kind='reply' and (n.source_topic is null or (n.source_topic=any(m.topics) or m.topics && public.follow_topic_aliases(n.source_topic)) or exists (
  select 1 from public.research_contributions child join public.research_contributions parent on parent.id=child.parent_id
  left join public.contributors c on c.id=parent.author_contributor_id
  where n.source_ref='community:'||child.id::text and coalesce(parent.author_user_id,c.user_id)=n.user_id
    and child.origin='community_2029' and child.status is distinct from 'hidden' and child.status is distinct from 'rejected'
  ))) or (n.kind in ('code_new','post_new','writer_post','reality_new','topic_update','or_geula_new','candidate_decided','knowledge_updated') and (n.source_topic=any(m.topics) or m.topics && public.follow_topic_aliases(n.source_topic))));
revoke all on public.personal_eligible_337 from public,anon,authenticated,service_role;

-- All three adapters use the same claim, last-minute eligibility check and terminal outcome writer.
create or replace function public.personal_delivery_write_337(p_ch text,p_ids uuid[],p_from text,p_to text,p_batch uuid,p_at timestamptz) returns integer
language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 if p_ch not in ('email','whatsapp','push') or p_ch is null then raise exception 'invalid channel'; end if;
 update public.user_notifications x set
 mail_state=case when p_ch='email' then p_to else x.mail_state end,
 mail_batch=case when p_ch='email' then p_batch else x.mail_batch end,
 mail_claimed_at=case when p_ch='email' then p_at else x.mail_claimed_at end,
 external_digest=case when p_ch='email' then x.external_digest else
    jsonb_set(x.external_digest,array[p_ch],jsonb_build_object('state',p_to,'batch',p_batch,'at',p_at)) end,
 channels_sent=case when p_to='accepted' and not (p_ch=any(coalesce(x.channels_sent,'{}'::text[])))
    then array_append(coalesce(x.channels_sent,'{}'::text[]),p_ch) else x.channels_sent end
 where x.id=any(p_ids) and (case when p_ch='email' then x.mail_state else x.external_digest#>>array[p_ch,'state'] end)=p_from;
 get diagnostics n=row_count; return n;
end $$;
revoke all on function public.personal_delivery_write_337(text,uuid[],text,text,uuid,timestamptz) from public,anon,authenticated,service_role;

create or replace function public.personal_digest_claim_337(p_ch text,p_dry boolean default false) returns jsonb
language plpgsql security definer set search_path='' as $$
declare member uuid; b uuid:=gen_random_uuid(); ids uuid[]; stale record;
begin
 if p_ch not in ('email','whatsapp','push') or public.personal_mail_active_since_337() is null then return null; end if;
 if not p_dry then
  perform pg_advisory_xact_lock(337,hashtext(p_ch));
  for stale in select x.batch,x.state,x.claimed_at,array_agg(x.id) ids from public.personal_delivery_337 x
    where x.channel=p_ch and x.state in ('claimed','sending') and x.claimed_at<now()-interval '20 minutes' group by x.batch,x.state,x.claimed_at loop
    if stale.state='claimed' then perform public.personal_delivery_write_337(p_ch,stale.ids,'claimed','pending',null,null);
    else perform public.personal_delivery_write_337(p_ch,stale.ids,'sending','uncertain',stale.batch,stale.claimed_at); end if;
  end loop;
 end if;
 select e.user_id into member from public.personal_eligible_337 e where e.channel=p_ch and e.state='pending' and e.created_at<=now()-e.cadence
 and not exists(select 1 from public.personal_delivery_337 x where x.channel=p_ch and x.user_id=e.user_id and x.batch is not null and x.claimed_at>now()-e.cadence)
 order by e.created_at,e.id limit 1;
 if member is null then return null; end if;
 if p_dry then return jsonb_build_object('available',true); end if;
 select array(select id from public.personal_eligible_337 where channel=p_ch and user_id=member and state='pending' order by created_at,id limit 1000) into ids;
 if public.personal_delivery_write_337(p_ch,ids,'pending','claimed',b,now())=0 then return null; end if;
 return jsonb_build_object('batch',b);
end $$;
create or replace function public.personal_digest_prepare_337(p_ch text,p_batch uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare good uuid[]; bad uuid[]; dest jsonb; groups jsonb; ts timestamptz;
begin
 perform pg_advisory_xact_lock(337,hashtext(p_ch));
 select x.claimed_at into ts from public.personal_delivery_337 x where x.channel=p_ch and x.batch=p_batch and x.state='claimed' limit 1;
 if ts is null then return null; end if;
 with eligible as materialized(select * from public.personal_eligible_337 where channel=p_ch and batch=p_batch and state='claimed')
 select array(select id from eligible), (select e.dest from eligible e limit 1),
 (select jsonb_object_agg(g.kind,g.n) from (select kind,count(*) n from eligible group by kind) g) into good,dest,groups;
 select array(select id from public.personal_delivery_337 where channel=p_ch and batch=p_batch and state='claimed' and not(id=any(good))) into bad;
 perform public.personal_delivery_write_337(p_ch,bad,'claimed','suppressed',p_batch,ts);
 if public.personal_delivery_write_337(p_ch,good,'claimed','sending',p_batch,ts)=0 then return null; end if;
 return dest||jsonb_build_object('groups',groups);
end $$;
create or replace function public.personal_digest_finish_337(p_ch text,p_batch uuid,p_state text) returns void
language plpgsql security definer set search_path='' as $$
declare ids uuid[]; ts timestamptz; src text;
begin
 if p_state not in ('accepted','rejected','uncertain','deferred','throttled') then raise exception 'invalid result'; end if;
 perform pg_advisory_xact_lock(337,hashtext(p_ch));
 src:=case when p_state='deferred' then 'claimed' else 'sending' end;
 select array_agg(id),min(claimed_at) into ids,ts from public.personal_delivery_337 where channel=p_ch and batch=p_batch and state=src;
 if p_state in ('deferred','throttled') then perform public.personal_delivery_write_337(p_ch,ids,src,'pending',null,null);
 else perform public.personal_delivery_write_337(p_ch,ids,src,p_state,p_batch,ts); end if;
end $$;
revoke all on function public.personal_digest_claim_337(text,boolean),public.personal_digest_prepare_337(text,uuid),public.personal_digest_finish_337(text,uuid,text) from public,anon,authenticated;
grant execute on function public.personal_digest_claim_337(text,boolean),public.personal_digest_prepare_337(text,uuid),public.personal_digest_finish_337(text,uuid,text) to service_role;
create or replace function public.notification_channel_sending_v1()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_uid uuid := auth.uid();
  v_prefs record;
  v_email_last record;
  v_cont text;
  v_cont_at timestamptz;
  v_explicit_active boolean;
  v_wa_last text;
  v_linked boolean;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'reason', 'auth_required'); end if;
  select np.channels, np.muted_until into v_prefs from public.notification_prefs np where np.user_id = v_uid;
  select k.action, k.source, k.created_at into v_email_last from public.notification_channel_consent k
   where k.user_id = v_uid and k.channel = 'email' order by k.created_at desc, k.id desc limit 1;
  v_explicit_active := coalesce(v_email_last.action = 'grant', false) and ('email' = any (coalesce(v_prefs.channels, '{}'::text[])));
  select k.action into v_wa_last from public.notification_channel_consent k
   where k.user_id = v_uid and k.channel = 'whatsapp' order by k.created_at desc, k.id desc limit 1;
  v_linked := (select count(*)>0 from public.personal_channel_dest_337 where channel='whatsapp' and user_id=v_uid);
  return jsonb_build_object(
    'ok', true, 'contract', 'notification_channel_sending_v1', 'generated_at', now(),
    'email', jsonb_build_object(
      'allowed', exists(select 1 from public.personal_mail_member_337 where user_id=v_uid),
      'explicit_consent', coalesce(v_email_last.action = 'grant', false),      -- the member said yes (ledger); never inferred from a subscription or an old list
      'continuity', v_cont,                                                    -- member_saved_choice | service_continuity | null: an operator decision, NOT consent
      'basis', case when v_explicit_active then 'explicit' when v_cont is not null then v_cont else null end,
      'since', case when v_explicit_active then v_email_last.created_at when v_cont is not null then v_cont_at else null end),
    'whatsapp', jsonb_build_object('destinations',(select jsonb_agg(jsonb_build_object('id',binding,'last4',right(dest->>'phone',4)) order by binding) from public.personal_channel_dest_337 where user_id=v_uid and channel='whatsapp'), 'can_start', public.personal_mail_active_since_337() is not null,
      -- the rule of the EXISTING projection trigger (fn_user_notification_wa_project): channel in prefs, not muted, a verified number
      'allowed', exists(select 1 from public.personal_members_337 where user_id=v_uid and channel='whatsapp'),
      'explicit_consent', coalesce(v_wa_last = 'grant', false),
      'linked', v_linked),
    'push', jsonb_build_object('device_key',(select c.device_key from public.notification_channel_consent c where user_id=v_uid and channel='push' order by created_at desc,id desc limit 1),'allowed', exists(select 1 from public.personal_members_337 where user_id=v_uid and channel='push'), 'delivery_path',public.personal_mail_active_since_337() is not null, 'explicit_consent',coalesce((select action='grant' from public.notification_channel_consent where user_id=v_uid and channel='push' order by created_at desc,id desc limit 1),false)));
end $fn$;
comment on function public.notification_channel_sending_v1() is 'C2-email-gate v2: what the server would send now, per channel, for the caller only; no address, number or endpoint';
revoke all on function public.notification_channel_sending_v1() from public, anon, authenticated, service_role;
grant execute on function public.notification_channel_sending_v1() to authenticated;
commit;
