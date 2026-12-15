-- Proposal only. Separate approval required. No changes to historical rows or RLS.
begin;
set local lock_timeout='5s';
do $guard$
begin
  if (select md5(prosrc) from pg_proc where oid='public.save_els_matrix(text,jsonb,text,int,text,jsonb,text,text,text,boolean,text,text,text,int,jsonb)'::regprocedure) is distinct from 'f9982f1de686c48b5c02c83d6828533c' then raise exception 'Drift: save_els_matrix'; end if;
  if (select md5(prosrc) from pg_proc where oid='public.self_publish_matrix(uuid,boolean,jsonb)'::regprocedure) is distinct from 'cd3fd956d4448aa933001f029f6178ff' then raise exception 'Drift: self_publish_matrix'; end if;
  if (select md5(prosrc) from pg_proc where oid='public.request_els_library_review(uuid,boolean)'::regprocedure) is distinct from '4c611a54191696b814baca989f75facc' then raise exception 'Drift: request_els_library_review'; end if;
  if (select md5(prosrc) from pg_proc where oid='public.moderate_els_matrix(uuid,text)'::regprocedure) is distinct from '0414973372fa6d1fb920b6e35d76ccc9' then raise exception 'Drift: moderate_els_matrix'; end if;
end
$guard$;

CREATE OR REPLACE FUNCTION public.save_els_matrix(p_term text, p_library_consent jsonb, p_scope text DEFAULT 'torah'::text, p_skip integer DEFAULT NULL::integer, p_direction text DEFAULT NULL::text, p_positions jsonb DEFAULT NULL::jsonb, p_image_url text DEFAULT NULL::text, p_title text DEFAULT NULL::text, p_note text DEFAULT NULL::text, p_public boolean DEFAULT false, p_from_topic text DEFAULT NULL::text, p_corpus_id text DEFAULT NULL::text, p_term_norm text DEFAULT NULL::text, p_start_index integer DEFAULT NULL::integer, p_engine_detail jsonb DEFAULT NULL::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid(); v_admin boolean; v_name text; new_id uuid;
        v_status text; v_vis text; v_base text; v_slug text; v_i int := 1;
        v_topic_slug text; v_node uuid;
        v_corpus_id text; v_term_norm text; v_gate text; v_existing_status text; v_private boolean; v_library boolean;
begin
  if v_uid is null then raise exception 'must be logged in'; end if;
  if coalesce(nullif(p_term,''),'') = '' then raise exception 'missing term'; end if;
  v_admin := exists (select 1 from public.users u where u.id=v_uid and u.role='admin');
  select coalesce(nullif(display_name,''), nullif(username,'')) into v_name from public.users where id=v_uid;
  if p_public is true and not found then raise exception 'missing account'; end if;
  v_private := p_public is not true;
  if p_library_consent is not null and (p_library_consent <> '{"central_library":"v1"}'::jsonb or v_private) then
    raise exception 'invalid_library_consent' using errcode='check_violation';
  end if;
  v_library := not v_private and p_library_consent is not null;
  if v_private then v_status:='draft'; v_vis:='private';          -- private: owner and administrators only
  elsif v_library and v_admin then v_status:='published'; v_vis:='public';
  else v_status:='draft'; v_vis:='public';
  end if;

  v_term_norm := public.fn_els_term_norm(p_term);
  v_corpus_id := public.fn_els_corpus_id(p_scope);

  -- Serialize saves competing for the same slug, including retries by different devices.
  v_base := public.els_slugify(p_term, p_skip);
  perform pg_advisory_xact_lock(hashtextextended('save_els_matrix:' || v_base, 0));

  if v_vis = 'public' then
    v_gate := public.els_publish_truth_gate_v1(p_term, p_scope, p_skip, p_direction, p_start_index, v_corpus_id, true);
    if v_gate is distinct from 'MATCH' then
      raise exception 'els_publish_gate: %', v_gate using errcode = 'check_violation';
    end if;
  end if;

  if not v_private and (not v_admin or not v_library) then
    new_id := public.els_public_twin(v_uid,v_corpus_id,v_term_norm,p_skip,p_direction,p_start_index,p_positions,null);
    if new_id is not null then return new_id; end if;
  end if;

  select id,status into new_id,v_existing_status from public.els_records
    where (case when v_private then
      owner_user_id = v_uid and visibility = 'private' and not coalesce(self_published,false)
      and status in ('draft','pending')
    when not v_library or not v_admin then
      owner_user_id=v_uid and visibility='public' and self_published
      and status in ('draft','pending') and not coalesce(home_hidden,false)
      and corpus_id=v_corpus_id and title is not distinct from p_title
      and description is not distinct from p_note and engine_detail is not distinct from p_engine_detail
      and (positions - 'shapeUrl') is not distinct from (p_positions - 'shapeUrl')
    else v_admin and owner_user_id=v_uid and status='published' and visibility='public'
    end)
      and search_term = p_term
      and coalesce(skip_distance,-1) = coalesce(p_skip,-1)
      and coalesce(nullif(scope,''),'torah') = coalesce(nullif(p_scope,''),'torah')
      and coalesce(direction,'') = coalesce(p_direction,'')
      and coalesce(start_index,-1) = coalesce(p_start_index,-1)
    order by created_at desc, id limit 1 for update;

  if new_id is not null then
    if not v_private and (not v_library or not v_admin) then
      if v_library then
        if (public.request_els_library_review(new_id,true)->>'status') is distinct from 'pending' then
          raise exception 'review_request_failed';
        end if;
      end if;
      return new_id;
    end if;
    if v_existing_status = 'published' then
      if not v_admin then return new_id; end if;
      select public.els_publish_truth_gate_v1(
        search_term, scope, skip_distance, direction, start_index, corpus_id, true
      ) into v_gate from public.els_records where id = new_id;
      if v_gate is distinct from 'MATCH' then
        raise exception 'els_publish_gate: % (published row must be re-anchored before edit)', v_gate using errcode = 'check_violation';
      end if;
    end if;
    update public.els_records set
        direction  = p_direction,
        positions  = coalesce(p_positions, positions),
        image_url  = coalesce(p_image_url, image_url),
        title      = coalesce(nullif(p_title,''), title),
        description= coalesce(p_note, description),
        engine_detail = coalesce(p_engine_detail, engine_detail)
      where id = new_id;
    return new_id;
  end if;

  v_slug := v_base;
  while exists(select 1 from public.els_records where slug = v_slug) loop
    v_i := v_i + 1; v_slug := v_base || '-' || v_i;
  end loop;
  insert into public.els_records
    (owner_user_id, author_name, search_term, scope, skip_distance, direction, positions,
     image_url, title, description, source, status, visibility, slug, self_published,
     corpus_id, term_norm, start_index, engine_detail, library_published_at, auto_published)
  values
    (v_uid, v_name, p_term, coalesce(nullif(p_scope,''),'torah'), p_skip, p_direction, p_positions,
     p_image_url, p_title, p_note,
     case when v_admin then 'admin' else 'community' end, v_status, v_vis, v_slug, (not v_private),
     v_corpus_id, v_term_norm, p_start_index, p_engine_detail, case when v_library and v_admin then now() end, false)
  returning id into new_id;

  -- Explicit consent is a review request. Only moderation may promote it.
  if v_library and not v_admin then
    if (public.request_els_library_review(new_id,true)->>'status') is distinct from 'pending' then
      raise exception 'review_request_failed';
    end if;
  end if;

  if p_public is true and coalesce(nullif(p_from_topic,''),'') <> '' then
    v_topic_slug := regexp_replace(p_from_topic, '^topic:', '');
    select node_id into v_node from public.topic_cards where slug = v_topic_slug limit 1;
    insert into public.research_contributions
      (author_user_id, author_name, intent, origin, research_state, status,
       target_type, target_id, title, body, gematria_claim, graph_node_id)
    values
      (v_uid, v_name, 'מקור', 'els',
       case when v_admin then 'validated' else 'discussion' end,
       case when v_admin then 'approved' else 'pending' end,
       'topic', v_topic_slug,
       coalesce(nullif(p_title,''), p_term),
       'צופן דילוג «' || p_term || '» בדילוג ' || coalesce(p_skip::text,'?') ||
         ' ב' || case when p_scope='tanakh' then 'תנ״ך' else 'תורה' end ||
         ' — /codes/' || v_slug,
       p_term || ' · דילוג ' || coalesce(p_skip::text,'?'),
       v_node);
  end if;
  return new_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.self_publish_matrix(p_id uuid, p_on boolean, p_library_consent jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid(); r public.els_records%rowtype; v_gate text;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'not_authenticated'); end if;
  select * into r from public.els_records where id = p_id for update;
  if not found or r.owner_user_id is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if r.owner_user_id <> v_uid then return jsonb_build_object('ok', false, 'error', 'not_owner'); end if;
  if p_on is null then return jsonb_build_object('ok',false,'error','missing_choice'); end if;
  if p_library_consent is not null and (p_library_consent <> '{"central_library":"v1"}'::jsonb or not p_on) then
    return jsonb_build_object('ok',false,'error','invalid_library_consent');
  end if;
  if p_on then
    if not exists(select from public.users where id=v_uid) then
      return jsonb_build_object('ok',false,'error','not_authenticated');
    end if;
    if r.status='published' and r.visibility='public' then
      return jsonb_build_object('ok',true,'id',p_id,'status',r.status,'self_published',r.self_published,'visibility',r.visibility);
    end if;
    if r.status not in ('draft','pending') or r.status is null or r.home_hidden is true
       or r.visibility not in ('private','public') or r.visibility is null
       or (r.visibility='public' and r.self_published is not true) then
      return jsonb_build_object('ok',false,'error','withheld');
    end if;
    v_gate := public.els_publish_truth_gate_v1(r.search_term,r.scope,r.skip_distance,r.direction,r.start_index,r.corpus_id,true);
    if v_gate is distinct from 'MATCH' or r.term_norm is distinct from public.fn_els_term_norm(r.search_term) then
      raise exception 'els_publish_gate: %',v_gate using errcode='check_violation';
    end if;
    if public.els_public_twin(v_uid,r.corpus_id,r.term_norm,r.skip_distance,r.direction,r.start_index,r.positions,p_id) is not null then
      return jsonb_build_object('ok',false,'error','already_in_library');
    end if;
    if p_library_consent is null then
      -- No status change, queue resolution, publication clock or announcements.
      update public.els_records set self_published=true, visibility='public' where id=p_id;
      return jsonb_build_object('ok',true,'id',p_id,'self_published',true,'visibility','public','status',r.status);
    end if;
    if not exists(select from public.users where id=v_uid and role='admin') then
      update public.els_records set self_published=true,visibility='public' where id=p_id;
      if (public.request_els_library_review(p_id,true)->>'status') is distinct from 'pending' then
        raise exception 'review_request_failed';
      end if;
      return jsonb_build_object('ok',true,'id',p_id,'status','pending','visibility','public','self_published',true);
    end if;
    update public.els_records set status='published',self_published=true,visibility='public',library_published_at=now(),auto_published=true
      where id=p_id returning * into r;
    perform public.els_resolve_suggestions(p_id,'accepted');
  else
    -- Preserve administrator-curated evidence. An automatic publication remains revocable.
    if r.status='published' and (not r.auto_published or r.self_published is not true) then
      return jsonb_build_object('ok',false,'error','published_locked');
    end if;
    update public.els_records set self_published=false,visibility='private',library_published_at=null,auto_published=false,
      status=case when status in ('published','pending') then 'draft' else status end
      where id=p_id returning * into r;
    perform public.els_resolve_suggestions(p_id,'rejected');
  end if;
  return jsonb_build_object('ok',true,'id',p_id,'self_published',r.self_published,'visibility',r.visibility,'status',r.status);
end
$function$;

-- Existing personal inbox, one row per public cipher and administrator.
create function public.els_review_notice_337() returns trigger
language plpgsql security definer set search_path='' as $notice$
begin
  if new.source is distinct from 'community' or new.visibility is distinct from 'public'
    or new.self_published is not true or new.status is null or new.status not in ('draft','pending')
    or new.owner_user_id is distinct from auth.uid() or new.owner_user_id is null
    or new.home_hidden is true or nullif(new.slug,'') is null then return new; end if;
  if tg_op='UPDATE' and old.visibility='public' and old.self_published then return new; end if;
  insert into public.user_notifications(user_id,email,kind,title,body,link,source_topic,source_ref,dedupe_key)
  select u.id, lower(u.email),'cipher_shared','צופן חדש בתיק חוקר',
    format('נוסף צופן בתיק הציבורי של %s · %s',coalesce(nullif(new.author_name,''),'חוקר'),left(coalesce(nullif(new.title,''),new.search_term),120)),
    '/codes/'||new.slug,'admin:cipher_review',new.id::text,'cipher_shared:'||new.id::text||':'||u.id::text
  from public.users u where u.role='admin' and u.id<>new.owner_user_id and nullif(u.email,'') is not null
  on conflict (dedupe_key) where dedupe_key is not null do nothing;
  return new;
end
$notice$;
revoke all on function public.els_review_notice_337() from public, anon, authenticated;
create trigger els_review_notice_337 after insert or update of visibility,self_published on public.els_records
  for each row execute function public.els_review_notice_337();
commit;
