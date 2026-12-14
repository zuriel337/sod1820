-- Proposal only. One user-approved call per operation. No implicit publication on install.
begin;
set local lock_timeout='3s';
set local search_path=pg_catalog,public;
do $guard$
begin
 if exists(select from pg_proc where pronamespace='public'::regnamespace and proname='sys_haet_notice_v1')
 or exists(select from public.channel_updates where ext_msg_id like 'haet337:%')
 or not exists(select from pg_index where indexrelid='public.channel_updates_ext_msg_id_uidx'::regclass and indisunique and indisvalid)
 or (select count(*) from pg_class where oid in ('public.channel_updates'::regclass,'public.work_log'::regclass) and relrowsecurity)<>2
 or not has_table_privilege('service_role','public.work_log','INSERT')
 or not has_table_privilege('service_role','public.work_log','SELECT')
 or not has_table_privilege('service_role','public.channel_updates','UPDATE')
 or not has_table_privilege('service_role','public.channel_updates','INSERT')
 or not has_table_privilege('service_role','public.channel_updates','SELECT')
 then raise exception 'haet_preflight_drift'; end if;
end $guard$;

create function public.sys_haet_notice_v1(
 p_request uuid, p_notice uuid, p_action text, p_expected uuid, p_patch jsonb
) returns jsonb language plpgsql security invoker
set search_path=pg_catalog
as $body$
declare
 c public.channel_updates%rowtype;
 prior public.work_log%rowtype;
 marker text := 'haet337:'||p_notice::text||':';
 label text := '337 HAET_NOTICE_V1 '||p_notice::text;
 args jsonb := jsonb_build_object('notice',p_notice,'action',p_action,'expected',p_expected,'patch',p_patch);
 old_state jsonb; receipt jsonb; next_text text; dest text; pr int;
 until_at timestamptz; stamp timestamptz; hours int;
begin
 if current_user not in ('postgres','service_role') then raise insufficient_privilege; end if;
 if p_request is null or p_notice is null or p_action is null or p_action not in ('create','edit','extend','remove')
 or (p_expected is null)<>(p_action='create') or jsonb_typeof(p_patch) is distinct from 'object'
 or octet_length(p_patch::text)>4096 then raise exception 'bad_request'; end if;
 -- Serialize retries, check-and-write, and concurrent duplicate announcements.
 perform pg_advisory_xact_lock(hashtextextended('public.sys_haet_notice_v1',0));
 select * into prior from public.work_log where id=p_request;
 if found then
   if prior.topic is distinct from label or prior.status is distinct from 'HAET_NOTICE_V1'
     or prior.from_actor is distinct from 'GPT' or prior.to_actor is distinct from 'ZURIEL'
     then raise exception 'request_conflict'; end if;
   if prior.what_we_did::jsonb->'request' is distinct from args then raise exception 'request_conflict'; end if;
   return (prior.what_we_did::jsonb->'receipt') || '{"replayed":true}'::jsonb;
 end if;
 if (p_patch - case p_action when 'create' then array['text','priority','link','hours']
    when 'edit' then array['text','priority','link'] when 'extend' then array['hours']
    else array[]::text[] end) <> '{}'::jsonb
 or (p_action='edit' and p_patch='{}') then raise exception 'invalid_fields'; end if;
 select * into c from public.channel_updates where id=p_notice for update;
 stamp:=clock_timestamp();
 if p_action='create' then
   if found then raise exception 'notice_exists'; end if;
   pr:=50;
 else
   if c.id is null or c.ext_msg_id is distinct from marker||p_expected::text
     or c.channel is distinct from 'site-news' or c.source is distinct from 'admin'
     or c.status is distinct from 'live' or c.page_only is distinct from false
     or c.topics is distinct from array['העת הזאת']::text[]
     or c.group_source_intake_public is distinct from false or c.credit is not null
     or c.contributor_id is not null or c.image_url is not null or c.thumb_url is not null
     then raise exception 'not_owned_or_stale'; end if;
   old_state:=jsonb_build_object('text',c.text,'link',c.link_url,'priority',c.priority,'expires',extract(epoch from c.expires_at),'status',c.status);
   if not exists(select from public.work_log w where w.id=p_expected and w.topic=label and w.status='HAET_NOTICE_V1'
      and w.from_actor='GPT' and w.to_actor='ZURIEL' and w.what_we_did::jsonb->'after'=old_state)
     then raise exception 'history_conflict'; end if;
   if c.expires_at<=stamp and p_action<>'remove' then raise exception 'expired'; end if;
   next_text:=c.text; dest:=c.link_url; pr:=c.priority; until_at:=c.expires_at;
 end if;
 if p_action='create' or p_patch?'text' then
   next_text:=btrim(p_patch->>'text');
   if jsonb_typeof(p_patch->'text') is distinct from 'string' or length(next_text) not between 1 and 280
      or next_text !~ '[^[:space:]]' or next_text ~ '[[:cntrl:]<>]' or next_text ~* '(https?://|www[.]|@)'
      then raise exception 'invalid_text'; end if;
 end if;
 if p_patch?'priority' then
   if jsonb_typeof(p_patch->'priority')<>'number' or p_patch->>'priority' !~ '^(0|[1-9][0-9]?|100)$'
     then raise exception 'invalid_priority'; end if;
   pr:=(p_patch->>'priority')::int;
 end if;
 if p_patch?'link' then
   dest:=p_patch->>'link';
   if dest is not null and (jsonb_typeof(p_patch->'link')<>'string' or length(dest)>360 or
     dest !~ '^(/(post|topic)/[A-Za-z0-9א-ת_-]+|/number/[1-9][0-9]{0,8}|/or-geula/video/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}|/[?]p=[1-9][0-9]*)$')
     then raise exception 'invalid_link'; end if;
 end if;
 if p_action in ('create','extend') then
   if not (p_patch?'hours') or p_patch->'hours' not in ('24'::jsonb,'48'::jsonb,'168'::jsonb,'null'::jsonb)
     or (p_action='extend' and until_at is null) then raise exception 'invalid_duration'; end if;
   hours:=(p_patch->>'hours')::numeric::int;
   until_at:=coalesce(until_at,stamp)+hours*interval '1 hour';
 end if;
 if p_action<>'remove' and exists(select from public.channel_updates d where d.id<>p_notice
    and d.status='live' and d.channel='site-news' and d.page_only=false and d.topics @> array['העת הזאת']::text[]
    and (d.expires_at is null or d.expires_at>stamp)
    and regexp_replace(btrim(d.text),'[[:space:]]+',' ','g')=regexp_replace(next_text,'[[:space:]]+',' ','g')
    and d.link_url is not distinct from dest) then raise exception 'duplicate_notice'; end if;
 if p_action='create' then
   insert into public.channel_updates(id,channel,source,topics,status,page_only,text,link_url,priority,expires_at,ext_msg_id,created_at)
   values(p_notice,'site-news','admin',array['העת הזאת'],'live',false,next_text,dest,pr,until_at,marker||p_request::text,stamp)
   returning * into c;
 else
   update public.channel_updates set text=next_text,link_url=dest,priority=pr,expires_at=until_at,
     status=case when p_action='remove' then 'hidden' else 'live' end,ext_msg_id=marker||p_request::text
   where id=p_notice returning * into c;
 end if;
 if c.id is distinct from p_notice or c.page_only is distinct from false or c.text is distinct from next_text
    or c.ext_msg_id is distinct from marker||p_request::text or c.expires_at is distinct from until_at
    or c.priority is distinct from pr or c.link_url is distinct from dest
    or c.status is distinct from (case when p_action='remove' then 'hidden' else 'live' end)
    then raise exception 'notice_write_drift'; end if;
 receipt:=jsonb_build_object('id',c.id,'version',p_request,'expires_at',c.expires_at,'priority',c.priority,'status',c.status,'replayed',false);
 insert into public.work_log(id,topic,status,from_actor,to_actor,what_we_did)
 values(p_request,label,'HAET_NOTICE_V1','GPT','ZURIEL',jsonb_build_object('request',args,'before',old_state,
 'after',jsonb_build_object('text',c.text,'link',c.link_url,'priority',c.priority,'expires',extract(epoch from c.expires_at),'status',c.status),
 'receipt',receipt)::text) returning * into prior;
 if prior.id is distinct from p_request or prior.dispatch_kind is not null or prior.dispatch_state is not null
   then raise exception 'audit_failed'; end if;
 return receipt;
end $body$;
revoke all on function public.sys_haet_notice_v1(uuid,uuid,text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.sys_haet_notice_v1(uuid,uuid,text,uuid,jsonb) to service_role;
do $check$
declare f oid:='public.sys_haet_notice_v1(uuid,uuid,text,uuid,jsonb)'::regprocedure;
begin
 if has_function_privilege('anon',f,'execute') or has_function_privilege('authenticated',f,'execute')
 or not has_function_privilege('service_role',f,'execute') then raise exception 'acl_drift'; end if;
end $check$;
notify pgrst,'reload schema';
commit;
