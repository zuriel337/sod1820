-- QA proposal for project znxijmnxtwsiqojperhj, in one transaction.
-- Add the research and authenticated Community paths to the existing QA fixture.
-- Verify the project reference in the dashboard before execution.
begin;
set local lock_timeout = '5s';

do $guard$
begin
  if to_regprocedure('public.qa_337_page_view_receipt(uuid,uuid)') is null
     or to_regprocedure('public.qa_337_page_view_receipt(uuid,uuid,text)') is null
     or to_regclass('public.user_notes') is null then
    raise exception 'expected the existing hosted QA fixture';
  end if;
  if to_regclass('public.user_research') is not null
     or to_regclass('public.research_items') is not null
     or to_regprocedure('public.research_state_snapshot_v1(uuid)') is not null
     or to_regprocedure('public.research_state_apply_ops_v1(uuid,jsonb,bigint,uuid)') is not null then
    raise exception 'research schema already partly or fully installed; verify without replacing it';
  end if;
end;
$guard$;

create table public.user_research (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
create table public.research_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bucket text not null default 'library'
    check (bucket in ('cart','library','draft','favorite','pinned','searched','hint','handled')),
  entity_type text not null,
  entity_ref text,
  title text,
  link text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (user_id, bucket, entity_type, entity_ref)
);

alter table public.user_research enable row level security;
alter table public.research_items enable row level security;
revoke all on public.user_research, public.research_items from public, anon, authenticated;
grant select on public.research_items to authenticated;
create policy ri_select_own on public.research_items for select to authenticated
  using (user_id = (select auth.uid()));

-- Canonical definitions pinned to #1607's source tree. The apply function uses
-- the PT409 hotfix. All managed writes use these existing RPCs.

-- 20260916141000_g3_personal_research_sync_hardening_v1.sql
create function public.research_state_snapshot_v1(p_expected_user_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $function$
declare
  u uuid := auth.uid(); d jsonb; items jsonb; result jsonb;
begin
  if u is null or p_expected_user_id is distinct from u then
    raise exception 'RESEARCH_PRINCIPAL_MISMATCH' using errcode = '42501';
  end if;
  -- Same lock as apply, including the first-write/no-user_research-row case.
  perform pg_advisory_xact_lock(hashtextextended('research-sync:' || u::text, 0));
  select data into d from public.user_research where user_id=u;
  d := coalesce(d, '{}'::jsonb);
  if jsonb_typeof(d) is distinct from 'object' then
    raise exception 'RESEARCH_STORED_STATE_INVALID' using errcode='22023';
  end if;
  result := jsonb_build_object('revision',coalesce((d#>>'{_research_sync_v1,revision}')::bigint,0),
    'history',coalesce(d->'history','[]'::jsonb),'collections',coalesce(d->'collections','[]'::jsonb),
    'journeys',coalesce(d->'journeys','[]'::jsonb),'context',d->'context');
  select coalesce(jsonb_object_agg(bucket, payload),'{}'::jsonb) into items from (
    select bucket, jsonb_agg(
      (case when jsonb_typeof(metadata)='object' then metadata else '{}'::jsonb end) ||
      jsonb_strip_nulls(jsonb_build_object('type',entity_type,'ref',entity_ref,
        'id',coalesce(nullif(metadata->>'id',''),entity_ref,id::text),'title',title,'link',link))
      order by created_at desc,id) as payload
    from public.research_items where user_id=u and bucket in ('cart','library','pinned') group by bucket
  ) q;
  return result || jsonb_build_object('cart',coalesce(items->'cart','[]'::jsonb),
    'saved',coalesce(items->'library','[]'::jsonb),'pinned',coalesce(items->'pinned','[]'::jsonb));
end;
$function$;

-- 20260929123500_research_sync_40001_retry_storm_hotfix_v1.sql
create function public.research_state_apply_ops_v1(
  p_expected_user_id uuid, p_ops jsonb, p_expected_revision bigint, p_batch_id uuid
) returns jsonb language plpgsql security definer set search_path = public, pg_temp
as $function$
declare
  u uuid := auth.uid(); d jsonb; rev bigint; receipt jsonb; receipts jsonb;
  fingerprint text; op jsonb; kind text; bucket_name text; e jsonb; typ text; ref text;
  eid text; patch jsonb; arr jsonb; fld text; coll text; changed integer := 0;
begin
  if u is null or p_expected_user_id is distinct from u then
    raise exception 'RESEARCH_PRINCIPAL_MISMATCH' using errcode='42501';
  end if;
  if p_batch_id is null or p_expected_revision is null or p_expected_revision < 0 then
    raise exception 'RESEARCH_BATCH_IDENTITY_REQUIRED' using errcode='22023';
  end if;
  if jsonb_typeof(p_ops) is distinct from 'array' then
    raise exception 'RESEARCH_OPS_NOT_ARRAY' using errcode='22023';
  end if;
  if jsonb_array_length(p_ops) not between 1 and 100 or octet_length(p_ops::text)>524288 then
    raise exception 'RESEARCH_OPS_BATCH_TOO_LARGE' using errcode='22023';
  end if;
  fingerprint := encode(sha256(convert_to(p_ops::text,'UTF8')),'hex');
  perform pg_advisory_xact_lock(hashtextextended('research-sync:' || u::text,0));
  insert into public.user_research(user_id,data) values(u,'{}'::jsonb) on conflict(user_id) do nothing;
  select data into d from public.user_research where user_id=u for update;
  if jsonb_typeof(d) is distinct from 'object' then
    raise exception 'RESEARCH_STORED_STATE_INVALID' using errcode='22023';
  end if;
  rev := coalesce((d#>>'{_research_sync_v1,revision}')::bigint,0);
  receipts := coalesce(d#>'{_research_sync_v1,receipts}','[]'::jsonb);
  select value into receipt from jsonb_array_elements(receipts) where value->>'id'=p_batch_id::text;
  if receipt is not null then
    if receipt->>'hash' is distinct from fingerprint then
      raise exception 'RESEARCH_BATCH_PAYLOAD_MISMATCH' using errcode='22023';
    end if;
    return jsonb_build_object('ok',true,'replayed',true,'batch_id',p_batch_id,
      'applied_revision',(receipt->>'revision')::bigint,'snapshot',public.research_state_snapshot_v1(u));
  end if;
  if rev<>p_expected_revision then
    raise exception 'RESEARCH_SYNC_CONFLICT' using errcode='PT409';
  end if;

  for op in select value from jsonb_array_elements(p_ops) loop
    if jsonb_typeof(op) is distinct from 'object' or nullif(op->>'op_id','') is null then
      raise exception 'RESEARCH_OP_ID_REQUIRED' using errcode='22023';
    end if;
    kind := op->>'kind';
    if kind in ('item_upsert','item_delete','item_clear_bucket') then
      bucket_name := op->>'bucket';
      if bucket_name is null or bucket_name not in ('cart','library','pinned') then
        raise exception 'RESEARCH_BAD_BUCKET' using errcode='22023';
      end if;
      if kind='item_clear_bucket' then
        delete from public.research_items where user_id=u and bucket=bucket_name;
      elsif kind='item_delete' then
        typ := nullif(btrim(op->>'entity_type'),''); ref := nullif(btrim(op->>'entity_ref'),'');
        if typ is null or ref is null then raise exception 'RESEARCH_DELETE_IDENTITY_REQUIRED' using errcode='22023'; end if;
        delete from public.research_items where user_id=u and bucket=bucket_name and entity_type=typ and entity_ref=ref;
      else
        e:=op->'entity';
        if jsonb_typeof(e) is distinct from 'object' then raise exception 'RESEARCH_BAD_ENTITY' using errcode='22023'; end if;
        typ:=nullif(btrim(e->>'type'),''); ref:=nullif(btrim(coalesce(e->>'ref',e->>'id',e->>'title')),'');
        if typ is null or ref is null then raise exception 'RESEARCH_ENTITY_IDENTITY_REQUIRED' using errcode='22023'; end if;
        insert into public.research_items(user_id,bucket,entity_type,entity_ref,title,link,metadata)
          values(u,bucket_name,typ,ref,e->>'title',e->>'link',e)
          on conflict(user_id,bucket,entity_type,entity_ref) do update
          set title=coalesce(excluded.title,research_items.title),link=coalesce(excluded.link,research_items.link),
            metadata=research_items.metadata || excluded.metadata;
      end if;
    elsif kind in ('history_add','history_clear','collection_add','collection_update','collection_remove','journey_add','journey_remove','journey_clear') then
      fld:=case when kind like 'history_%' then 'history' when kind like 'collection_%' then 'collections' else 'journeys' end;
      arr:=coalesce(d->fld,'[]'::jsonb);
      if jsonb_typeof(arr) is distinct from 'array' then raise exception 'RESEARCH_STORED_ARRAY_INVALID' using errcode='22023'; end if;
      if kind in ('history_clear','journey_clear') then arr:='[]'::jsonb;
      elsif kind in ('history_add','collection_add','journey_add') then
        e:=op->case kind when 'history_add' then 'entity' when 'collection_add' then 'collection' else 'journey' end;
        eid:=nullif(e->>'id','');
        if jsonb_typeof(e) is distinct from 'object' or eid is null then raise exception 'RESEARCH_ID_REQUIRED' using errcode='22023'; end if;
        if kind='journey_add' and nullif(e->>'root','') is null then raise exception 'RESEARCH_JOURNEY_ROOT_REQUIRED' using errcode='22023'; end if;
        select coalesce(jsonb_agg(q.value order by q.ord),'[]'::jsonb) into arr from (
          select value,ord from jsonb_array_elements(arr) with ordinality a(value,ord)
          where case when kind='journey_add' then value->>'root' is distinct from e->>'root' else value->>'id' is distinct from eid end
          order by ord limit case when kind='history_add' then 49 when kind='journey_add' then 29 else 2147483647 end
        ) q;
        arr:=case when kind='collection_add' then arr||jsonb_build_array(e) else jsonb_build_array(e)||arr end;
      else
        eid:=nullif(op->>'id','');
        if eid is null then raise exception 'RESEARCH_ID_REQUIRED' using errcode='22023'; end if;
        if kind='collection_update' then
          patch:=op->'patch';
          if jsonb_typeof(patch) is distinct from 'object' or (patch ? 'id' and patch->>'id' is distinct from eid) then
            raise exception 'RESEARCH_COLLECTION_PATCH_INVALID' using errcode='22023';
          end if;
          select coalesce(jsonb_agg(case when value->>'id'=eid then value||patch else value end order by ord),'[]'::jsonb)
            into arr from jsonb_array_elements(arr) with ordinality a(value,ord);
        else
          select coalesce(jsonb_agg(value order by ord),'[]'::jsonb) into arr
            from jsonb_array_elements(arr) with ordinality a(value,ord) where value->>'id' is distinct from eid;
          if kind='collection_remove' then
            update public.research_items set metadata=metadata-'coll' where user_id=u and bucket='library' and metadata->>'coll'=eid;
          end if;
        end if;
      end if;
      d:=jsonb_set(d,array[fld],arr,true);
    elsif kind='collection_assign' then
      typ:=nullif(btrim(op->>'entity_type'),''); ref:=nullif(btrim(op->>'entity_ref'),''); coll:=nullif(op->>'coll_id','');
      if typ is null or ref is null then raise exception 'RESEARCH_ASSIGN_IDENTITY_REQUIRED' using errcode='22023'; end if;
      update public.research_items set metadata=case when coll is null then metadata-'coll' else jsonb_set(metadata,'{coll}',to_jsonb(coll)) end
        where user_id=u and bucket='library' and entity_type=typ and entity_ref=ref;
    elsif kind='context_set' then
      e:=coalesce(op->'context','null'::jsonb);
      if jsonb_typeof(e) not in ('null','object') then raise exception 'RESEARCH_CONTEXT_INVALID' using errcode='22023'; end if;
      d:=jsonb_set(d,'{context}',e,true);
    else raise exception 'RESEARCH_UNKNOWN_OP' using errcode='22023';
    end if;
    changed:=changed+1;
  end loop;
  rev:=rev+1;
  select coalesce(jsonb_agg(q.value order by q.ord),'[]'::jsonb) into receipts
    from (select value,ord from jsonb_array_elements(receipts) with ordinality a(value,ord) order by ord desc limit 127) q;
  receipts:=receipts||jsonb_build_array(jsonb_build_object('id',p_batch_id,'hash',fingerprint,'revision',rev));
  d:=jsonb_set(d,'{_research_sync_v1}',jsonb_build_object('revision',rev,'receipts',receipts),true);
  update public.user_research set data=d,updated_at=now() where user_id=u;
  return jsonb_build_object('ok',true,'replayed',false,'applied',changed,'batch_id',p_batch_id,
    'applied_revision',rev,'snapshot',public.research_state_snapshot_v1(u));
end;
$function$;

revoke all on function public.research_state_snapshot_v1(uuid) from public, anon;
revoke all on function public.research_state_apply_ops_v1(uuid,jsonb,bigint,uuid) from public, anon;
grant execute on function public.research_state_snapshot_v1(uuid) to authenticated;
grant execute on function public.research_state_apply_ops_v1(uuid,jsonb,bigint,uuid) to authenticated;

-- Community: only the objects exercised by the signed-in reply acceptance.
-- The reader definitions came from the canonical signatures on 30.11.2026.
-- The signed-in writer retains the canonical insert and contribution event.
-- Its QA entry is restricted to the synthetic marker and one seeded thread.
do $guard$
begin
  if exists (
    select 1 from pg_class where relnamespace = 'public'::regnamespace
      and relname in ('contributors', 'research_contributions', 'contribution_events')
  ) or exists (
    select 1 from pg_proc where pronamespace = 'public'::regnamespace
      and proname in ('community_has_live_descendant', 'rc_unique_contributor_for_user_v1',
        'contribution_weight', 'add_contribution', 'community_feed_page',
        'community_reply_counts', 'community_feed_page_v2', 'community_message_context',
        'community_replies_page')
  ) then
    raise exception 'community schema already partly or fully installed; verify without replacing it';
  end if;
end;
$guard$;

create table public.contributors (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  user_id uuid references public.users(id),
  avatar_url text,
  active boolean not null default true,
  merged_into text,
  trusted boolean not null default false
);
create table public.research_contributions (
  id uuid primary key default gen_random_uuid(),
  author_user_id uuid references auth.users(id) on delete set null,
  author_contributor_id uuid references public.contributors(id) on delete set null,
  author_name text,
  intent text not null default 'תגובה',
  origin text not null default 'beit_midrash',
  research_state text not null default 'idea',
  status text not null default 'pending',
  target_type text,
  target_id text,
  parent_id uuid references public.research_contributions(id),
  title text,
  body text,
  gematria_claim jsonb,
  reactions jsonb not null default '{}',
  created_at timestamptz not null default now(),
  last_activity_at timestamptz default now(),
  image_url text,
  edited_at timestamptz,
  deleted_at timestamptz,
  thread_hidden_at timestamptz,
  thread_bumped_at timestamptz
);
create index qa_337_contributions_parent on public.research_contributions(parent_id);
create unique index qa_337_community_run_marker
  on public.research_contributions(parent_id, body)
  where parent_id = '33700000-0000-4000-8000-000000000001'::uuid;
create table public.contribution_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id),
  kind text not null,
  ref text,
  value bigint,
  source text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.contributors enable row level security;
alter table public.research_contributions enable row level security;
alter table public.contribution_events enable row level security;
revoke all on public.contributors, public.research_contributions, public.contribution_events
  from public, anon, authenticated;
CREATE FUNCTION public.community_has_live_descendant(p_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with recursive d(id, deleted, live, depth) as (
    select c.id,
           c.deleted_at is not null and c.thread_hidden_at is null,
           c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null
             and c.origin in ('openweb','community_2029') and nullif(btrim(c.body), '') is not null,
           1
    from public.research_contributions c
    where c.parent_id = p_id
    union all
    select c.id,
           c.deleted_at is not null and c.thread_hidden_at is null,
           c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null
             and c.origin in ('openweb','community_2029') and nullif(btrim(c.body), '') is not null,
           d.depth + 1
    from public.research_contributions c
    join d on c.parent_id = d.id
    where d.deleted and d.depth < 64
  )
  select exists (select 1 from d where live);
$function$;

CREATE FUNCTION public.rc_unique_contributor_for_user_v1(p_user uuid)
 RETURNS TABLE(id uuid, trusted boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH m AS (SELECT c.id, coalesce(c.trusted, false) AS trusted FROM public.contributors c WHERE c.user_id = p_user AND c.active AND c.merged_into IS NULL)
SELECT m.id, m.trusted FROM m WHERE (SELECT count(*) FROM m) = 1;
$function$;

CREATE FUNCTION public.contribution_weight(p_intent text, p_verified boolean, p_promoted boolean, p_onsite boolean DEFAULT false)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select (case p_intent
    when 'חידוש' then 10 when 'צופן' then 8 when 'גימטריה' then 8 when 'השערה' then 6
    when 'תצפית' then 5 when 'מקור' then 5 when 'תיקון' then 4 when 'קשר' then 3
    when 'שאלה' then 2 else 1 end)
  + case when p_verified then 5 else 0 end
  + case when p_promoted then 5 else 0 end
  + case when p_onsite   then 3 else 0 end;   -- 🏆 עדיפות לכותב-האתר (רשום, לא-משודר)
$function$;

CREATE FUNCTION public.add_contribution(p_intent text, p_origin text, p_body text, p_target_type text DEFAULT NULL::text, p_target_id text DEFAULT NULL::text, p_parent_id uuid DEFAULT NULL::uuid, p_title text DEFAULT NULL::text, p_gematria_claim jsonb DEFAULT NULL::jsonb, p_author_name text DEFAULT NULL::text, p_image_url text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_cid uuid;
  v_name text;
  v_status text;
  v_state text;
  new_id uuid;
  v_trusted boolean := false;
  v_intent text := nullif(btrim(coalesce(p_intent,'')), '');
begin
  if v_uid is null or p_intent is distinct from 'תגובה' or p_origin is distinct from 'community_2029'
     or p_parent_id is distinct from '33700000-0000-4000-8000-000000000001'::uuid
     or p_body is null or p_body !~ '^QA337-[0-9a-f]{32}$'
     or p_target_type is distinct from 'home' or p_target_id is distinct from 'community'
     or p_title is not null or p_gematria_claim is not null or p_image_url is not null then
    raise exception 'qa_community_reply_refused' using errcode = '42501';
  end if;
  if p_body is null or length(btrim(p_body)) = 0 then raise exception 'empty body'; end if;

  if v_intent is null or not (v_intent = any(array[
    'תגובה','חידוש','שאלה','תיקון','תצפית','השערה','מקור','צופן','גימטריה','קשר'
  ]::text[])) then
    raise exception 'invalid intent';
  end if;

  if v_uid is not null then
    select u.id, u.trusted
      into v_cid, v_trusted
    from public.rc_unique_contributor_for_user_v1(v_uid) u;
    v_trusted := coalesce(v_trusted, false);

    v_status := case when v_intent = 'תגובה' then 'approved' else 'pending' end;
    v_state  := case
      when v_intent = 'תגובה' then 'discussion'
      when v_trusted then 'validated'
      else 'idea'
    end;

    select coalesce(nullif(display_name,''), nullif(username,''))
      into v_name
    from public.users
    where id = v_uid
    limit 1;
  end if;

  insert into public.research_contributions
    (author_user_id, author_contributor_id, author_name, intent, origin, research_state, status,
     target_type, target_id, parent_id, title, body, gematria_claim, image_url)
  values
    (v_uid, v_cid, v_name, v_intent, coalesce(nullif(p_origin,''),'beit_midrash'),
     v_state, v_status, p_target_type, p_target_id, p_parent_id, p_title,
     left(p_body, 6000), p_gematria_claim, nullif(btrim(p_image_url), ''))
  returning id into new_id;

  if p_parent_id is not null then
    update public.research_contributions
       set last_activity_at = now()
     where id = p_parent_id;
  end if;

  if v_uid is not null and v_status = 'approved' then
    insert into public.contribution_events (user_id, kind, ref, value, source, metadata)
    values (
      v_uid,
      'contribution_posted',
      new_id::text,
      public.contribution_weight(v_intent, false, false, coalesce(nullif(p_origin,''),'beit_midrash') <> 'broadcast'),
      coalesce(nullif(p_origin,''),'beit_midrash'),
      jsonb_build_object('intent', v_intent, 'parent_id', p_parent_id, 'auto', true)
    );
  end if;

  return new_id;
end;
$function$;

CREATE FUNCTION public.community_feed_page(p_offset integer DEFAULT 0, p_limit integer DEFAULT 40, p_sort text DEFAULT 'newest'::text)
 RETURNS TABLE(id uuid, parent_id uuid, author_name text, author_user_id uuid, author_contributor_id uuid, title text, body text, reactions jsonb, origin text, created_at timestamp with time zone, edited_at timestamp with time zone, is_deleted boolean, contributor_id uuid, contributor_user_id uuid, contributor_display_name text, contributor_avatar_url text, total_count bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  declare
    v_offset integer := greatest(coalesce(p_offset, 0), 0);
      v_limit integer := least(greatest(coalesce(p_limit, 40), 1), 100);
        v_asc boolean := p_sort = 'oldest';
        begin
          return query
            with v as (
                select r.id, r.created_at, coalesce(r.thread_bumped_at, r.created_at) as bump, false as tomb
                    from public.research_contributions r
                        where r.parent_id is null and r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null
                              and r.origin in ('openweb','community_2029') and nullif(btrim(r.body), '') is not null
                                  union all
                                      select r.id, r.created_at, coalesce(r.thread_bumped_at, r.created_at), true
                                          from public.research_contributions r
                                              where r.parent_id is null and r.deleted_at is not null and r.thread_hidden_at is null
                                                    and r.origin in ('openweb','community_2029') and public.community_has_live_descendant(r.id)
                                                      ), page as (
                                                          select v.*, case when v_offset = 0 then count(*) over () else null end as total
                                                              from v
                                                                  order by case when v_asc then v.created_at end asc, case when v_asc then v.id end asc,
                                                                               case when not v_asc then v.bump end desc, case when not v_asc then v.id end desc
                                                                                   offset v_offset limit v_limit
                                                                                     )
                                                                                       select r.id, r.parent_id,
                                                                                                case when p.tomb then null else r.author_name end,
                                                                                                         case when p.tomb then null else r.author_user_id end,
                                                                                                                  case when p.tomb then null else r.author_contributor_id end,
                                                                                                                           case when p.tomb then null else r.title end,
                                                                                                                                    case when p.tomb then null else r.body end,
                                                                                                                                             case when p.tomb then '{}'::jsonb else r.reactions end,
                                                                                                                                                      r.origin, r.created_at,
                                                                                                                                                               case when p.tomb then null else r.edited_at end,
                                                                                                                                                                        p.tomb,
                                                                                                                                                                                 case when p.tomb then null else c.id end,
                                                                                                                                                                                          case when p.tomb then null else c.user_id end,
                                                                                                                                                                                                   case when p.tomb then null else c.display_name end,
                                                                                                                                                                                                            case when p.tomb then null else c.avatar_url end,
                                                                                                                                                                                                                     p.total
                                                                                                                                                                                                                       from page p
                                                                                                                                                                                                                         join public.research_contributions r on r.id = p.id
                                                                                                                                                                                                                           left join public.contributors c on c.id = r.author_contributor_id
                                                                                                                                                                                                                             order by case when v_asc then r.created_at end asc, case when v_asc then r.id end asc,
                                                                                                                                                                                                                                        case when not v_asc then p.bump end desc, case when not v_asc then r.id end desc;
                                                                                                                                                                                                                                        end;
                                                                                                                                                                                                                                        $function$;

CREATE FUNCTION public.community_reply_counts(p_ids uuid[])
 RETURNS TABLE(parent_id uuid, reply_count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select c.parent_id, count(*)::bigint
  from public.research_contributions c
  where c.parent_id = any (p_ids[1:200])
    and c.origin in ('openweb','community_2029')
    and c.thread_hidden_at is null
    and (
      (c.status = 'approved' and c.deleted_at is null and nullif(btrim(c.body), '') is not null)
      or (c.deleted_at is not null and public.community_has_live_descendant(c.id))
    )
  group by c.parent_id;
$function$;

CREATE FUNCTION public.community_feed_page_v2(p_offset integer DEFAULT 0, p_limit integer DEFAULT 40, p_sort text DEFAULT 'newest'::text)
 RETURNS TABLE(id uuid, parent_id uuid, author_name text, author_user_id uuid, author_contributor_id uuid, title text, body text, reactions jsonb, origin text, created_at timestamp with time zone, edited_at timestamp with time zone, is_deleted boolean, contributor_id uuid, contributor_user_id uuid, contributor_display_name text, contributor_avatar_url text, total_count bigint, reply_count bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  with page as (
    select f.*, f.ordinality as page_order
    from public.community_feed_page(p_offset, p_limit, p_sort) with ordinality as f
  ), counts as (
    select c.parent_id, c.reply_count from public.community_reply_counts((select coalesce(array_agg(page.id), '{}'::uuid[]) from page)) c
  )
  select page.id, page.parent_id, page.author_name, page.author_user_id, page.author_contributor_id, page.title, page.body, page.reactions, page.origin,
         page.created_at, page.edited_at, page.is_deleted, page.contributor_id, page.contributor_user_id, page.contributor_display_name,
         page.contributor_avatar_url, page.total_count, coalesce(counts.reply_count, 0)::bigint
  from page left join counts on counts.parent_id = page.id
  order by page.page_order;
$function$;

CREATE FUNCTION public.community_message_context(p_id uuid)
 RETURNS TABLE(id uuid, parent_id uuid, author_name text, author_user_id uuid, author_contributor_id uuid, title text, body text, reactions jsonb, origin text, created_at timestamp with time zone, edited_at timestamp with time zone, is_deleted boolean, contributor_id uuid, contributor_user_id uuid, contributor_display_name text, contributor_avatar_url text, total_count bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  return query
  with recursive up(rid, pid, depth, tomb) as (
    select r.id, r.parent_id, 1,
           case when r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null
                     and r.origin in ('openweb','community_2029') and nullif(btrim(r.body), '') is not null then false
                when r.deleted_at is not null and r.thread_hidden_at is null and r.origin in ('openweb','community_2029') then true
                else null end
    from public.research_contributions r where r.id = p_id
    union all
    select r.id, r.parent_id, up.depth + 1,
           case when r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null
                     and r.origin in ('openweb','community_2029') and nullif(btrim(r.body), '') is not null then false
                when r.deleted_at is not null and r.thread_hidden_at is null and r.origin in ('openweb','community_2029') then true
                else null end
    from public.research_contributions r join up on r.id = up.pid
    where up.tomb is not null and up.depth < 30
  ), chain as (
    select * from up where tomb is not null
  )
  select r.id, r.parent_id,
         case when c.tomb then null else r.author_name end,
         case when c.tomb then null else r.author_user_id end,
         case when c.tomb then null else r.author_contributor_id end,
         case when c.tomb then null else r.title end,
         case when c.tomb then null else r.body end,
         case when c.tomb then '{}'::jsonb else r.reactions end,
         r.origin, r.created_at,
         case when c.tomb then null else r.edited_at end,
         c.tomb,
         case when c.tomb then null else ct.id end,
         case when c.tomb then null else ct.user_id end,
         case when c.tomb then null else ct.display_name end,
         case when c.tomb then null else ct.avatar_url end,
         null::bigint
  from chain c
  join public.research_contributions r on r.id = c.rid
  left join public.contributors ct on ct.id = r.author_contributor_id
  -- the target itself must be visible; ancestors stop at the first invisible one
  where exists (select 1 from chain t where t.rid = p_id)
    and exists (select 1 from chain t where t.pid is null)
  order by c.depth desc;
end;
$function$;

CREATE FUNCTION public.community_replies_page(p_parent uuid, p_offset integer DEFAULT 0, p_limit integer DEFAULT 20)
 RETURNS TABLE(id uuid, parent_id uuid, author_name text, author_user_id uuid, author_contributor_id uuid, title text, body text, reactions jsonb, origin text, created_at timestamp with time zone, edited_at timestamp with time zone, is_deleted boolean, contributor_id uuid, contributor_user_id uuid, contributor_display_name text, contributor_avatar_url text, total_count bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 100);
begin
  return query
  with v as (
    select r.id, r.created_at, false as tomb
    from public.research_contributions r
    where r.parent_id = p_parent and r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null
      and r.origin in ('openweb','community_2029') and nullif(btrim(r.body), '') is not null
    union all
    select r.id, r.created_at, true
    from public.research_contributions r
    where r.parent_id = p_parent and r.deleted_at is not null and r.thread_hidden_at is null
      and r.origin in ('openweb','community_2029') and public.community_has_live_descendant(r.id)
  ), page as (
    select v.*, count(*) over () as total
    from v
    order by v.created_at asc, v.id asc
    offset v_offset limit v_limit
  )
  select r.id, r.parent_id,
         case when p.tomb then null else r.author_name end,
         case when p.tomb then null else r.author_user_id end,
         case when p.tomb then null else r.author_contributor_id end,
         case when p.tomb then null else r.title end,
         case when p.tomb then null else r.body end,
         case when p.tomb then '{}'::jsonb else r.reactions end,
         r.origin, r.created_at,
         case when p.tomb then null else r.edited_at end,
         p.tomb,
         case when p.tomb then null else c.id end,
         case when p.tomb then null else c.user_id end,
         case when p.tomb then null else c.display_name end,
         case when p.tomb then null else c.avatar_url end,
         p.total
  from page p
  join public.research_contributions r on r.id = p.id
  left join public.contributors c on c.id = r.author_contributor_id
  order by r.created_at asc, r.id asc;
end;
$function$;


revoke all on function public.community_has_live_descendant(uuid),
  public.rc_unique_contributor_for_user_v1(uuid),
  public.contribution_weight(text,boolean,boolean,boolean),
  public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text),
  public.community_feed_page(integer,integer,text), public.community_reply_counts(uuid[]),
  public.community_feed_page_v2(integer,integer,text),
  public.community_message_context(uuid), public.community_replies_page(uuid,integer,integer)
  from public, anon, authenticated;

grant execute on function public.community_feed_page(integer,integer,text),
  public.community_reply_counts(uuid[]), public.community_feed_page_v2(integer,integer,text),
  public.community_message_context(uuid), public.community_replies_page(uuid,integer,integer)
  to anon, authenticated;
grant execute on function public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text)
  to authenticated;

insert into public.research_contributions(id, intent, origin, status, research_state, author_name, body)
values ('33700000-0000-4000-8000-000000000001', 'תגובה', 'community_2029', 'approved',
  'discussion', 'QA 337', 'שרשור סינתטי לבדיקות קבלה');

notify pgrst, 'reload schema';
commit;
