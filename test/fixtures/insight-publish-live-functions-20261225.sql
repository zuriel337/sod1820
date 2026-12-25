-- Read from the live database on 25.12.2026, unchanged. For the local test only: the publish action extends these.
CREATE OR REPLACE FUNCTION public.fn_letter_val(c text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE c
    WHEN 'א' THEN 1 WHEN 'ב' THEN 2 WHEN 'ג' THEN 3 WHEN 'ד' THEN 4
    WHEN 'ה' THEN 5 WHEN 'ו' THEN 6 WHEN 'ז' THEN 7 WHEN 'ח' THEN 8
    WHEN 'ט' THEN 9 WHEN 'י' THEN 10 WHEN 'כ' THEN 20 WHEN 'ך' THEN 20
    WHEN 'ל' THEN 30 WHEN 'מ' THEN 40 WHEN 'ם' THEN 40 WHEN 'נ' THEN 50
    WHEN 'ן' THEN 50 WHEN 'ס' THEN 60 WHEN 'ע' THEN 70 WHEN 'פ' THEN 80
    WHEN 'ף' THEN 80 WHEN 'צ' THEN 90 WHEN 'ץ' THEN 90 WHEN 'ק' THEN 100
    WHEN 'ר' THEN 200 WHEN 'ש' THEN 300 WHEN 'ת' THEN 400 ELSE 0 END;
$function$;
CREATE OR REPLACE FUNCTION public.fn_snapshot_research_object_revision()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_changed text[] := '{}';
  v_material boolean := false;
begin
  if TG_OP = 'UPDATE' then
    if NEW.kind is distinct from OLD.kind then v_changed := array_append(v_changed, 'kind'); end if;
    if NEW.statement is distinct from OLD.statement then v_changed := array_append(v_changed, 'statement'); end if;
    if NEW.value is distinct from OLD.value then v_changed := array_append(v_changed, 'value'); end if;
    if NEW.terms is distinct from OLD.terms then v_changed := array_append(v_changed, 'terms'); end if;
    if NEW.relates is distinct from OLD.relates then v_changed := array_append(v_changed, 'relates'); end if;
    if NEW.source is distinct from OLD.source then v_changed := array_append(v_changed, 'source'); end if;
    if NEW.source_ref is distinct from OLD.source_ref then v_changed := array_append(v_changed, 'source_ref'); end if;
    if NEW.contributor is distinct from OLD.contributor then v_changed := array_append(v_changed, 'contributor'); end if;
    if NEW.confidence is distinct from OLD.confidence then v_changed := array_append(v_changed, 'confidence'); end if;
    if NEW.engine_verified is distinct from OLD.engine_verified then v_changed := array_append(v_changed, 'engine_verified'); end if;
    if NEW.engine_detail is distinct from OLD.engine_detail then v_changed := array_append(v_changed, 'engine_detail'); end if;
    if NEW.evidence is distinct from OLD.evidence then v_changed := array_append(v_changed, 'evidence'); end if;
    if NEW.status is distinct from OLD.status then v_changed := array_append(v_changed, 'status'); end if;
    if NEW.promoted_node_id is distinct from OLD.promoted_node_id then v_changed := array_append(v_changed, 'promoted_node_id'); end if;
    if NEW.parent_id is distinct from OLD.parent_id then v_changed := array_append(v_changed, 'parent_id'); end if;
    if NEW.meta is distinct from OLD.meta then v_changed := array_append(v_changed, 'meta'); end if;
    if NEW.owner_person_id is distinct from OLD.owner_person_id then v_changed := array_append(v_changed, 'owner_person_id'); end if;
    if NEW.privacy_scope is distinct from OLD.privacy_scope then v_changed := array_append(v_changed, 'privacy_scope'); end if;

    if OLD.kind in ('fact','relation','observation') and OLD.status in ('approved','canonical') then
      if (NEW.statement is distinct from OLD.statement
            and public.fn_research_claim_uid(NEW.statement) is distinct from public.fn_research_claim_uid(OLD.statement))
         or NEW.value is distinct from OLD.value
         or NEW.terms is distinct from OLD.terms
         or NEW.relates is distinct from OLD.relates
      then
        v_material := true;
      end if;
    end if;

    if v_material and coalesce(current_setting('app.allow_claim_correction', true), '') is distinct from 'on' then
      raise exception 'material_change_requires_correction_rpc: an approved/canonical fact or relation''s statement/value/terms/relates cannot be updated directly (id=%). Use public.fn_research_object_correct() to create a governed successor instead.', OLD.id;
    end if;

    insert into public.research_object_revisions
      (research_object_id, research_object_source_uid, research_object_claim_uid,
       change_kind, changed_fields, before_snapshot, statement_before,
       actor, actor_fallback, occurred_at)
    values
      (OLD.id, public.fn_research_source_uid(OLD.source_ref), public.fn_research_claim_uid(OLD.statement),
       'update', v_changed, to_jsonb(OLD), OLD.statement,
       auth.uid(), session_user, now());

    return NEW;

  elsif TG_OP = 'DELETE' then
    insert into public.research_object_revisions
      (research_object_id, research_object_source_uid, research_object_claim_uid,
       change_kind, changed_fields, before_snapshot, statement_before,
       actor, actor_fallback, occurred_at)
    values
      (OLD.id, public.fn_research_source_uid(OLD.source_ref), public.fn_research_claim_uid(OLD.statement),
       'delete', '{}', to_jsonb(OLD), OLD.statement,
       auth.uid(), session_user, now());

    return OLD;
  end if;

  return null;
end;
$function$;
CREATE OR REPLACE FUNCTION public.sys_haet_notice_v1(p_request uuid, p_notice uuid, p_action text, p_expected uuid, p_patch jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'pg_catalog'
AS $function$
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
end $function$;
