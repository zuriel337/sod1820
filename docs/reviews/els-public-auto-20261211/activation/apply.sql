-- Proposal only. Check the three current RPCs and the canonical gate before any DDL.
begin;
set local lock_timeout='5s';
do $guard$
begin
  if md5(pg_get_functiondef('public.els_publish_truth_gate_v1(text,text,integer,text,integer,text,boolean)'::regprocedure)) <> '12ef3b2b2892fc3535d9af0af353938b' then raise exception 'Unexpected els_publish_truth_gate_v1'; end if;
  if md5(pg_get_functiondef('public.moderate_els_matrix(uuid,text)'::regprocedure)) <> '8cdfee024cf2187dedc4822aa3c934c9' then raise exception 'Unexpected moderate_els_matrix'; end if;
  if md5(pg_get_functiondef('public.save_els_matrix(text,text,integer,text,jsonb,text,text,text,boolean,text,text,text,integer,jsonb)'::regprocedure)) <> '2f3b723db09ae18fb73a03a5d67c234c' then raise exception 'Unexpected save_els_matrix'; end if;
  if md5(pg_get_functiondef('public.self_publish_matrix(uuid,boolean)'::regprocedure)) <> 'a5191b367e93f490e18a42bed73b7a9c' then raise exception 'Unexpected self_publish_matrix'; end if;
  if (select count(*) from pg_trigger where tgrelid='public.els_records'::regclass and tgenabled='O'
      and (tgname,md5(pg_get_triggerdef(oid))) in
        (('trg_cipher_notify','a3da3aaf0e5e370ca63e82cb59063ca8'),
         ('trg_els_published_to_ticker','5469d3ddda5c50d471446c34f5980348'))) <> 2
  then raise exception 'Unexpected publication triggers'; end if;
end;
$guard$;

-- NULL distinguishes all pre-decision records (including curated evidence).
alter table public.els_records add column library_published_at timestamptz,
  add column auto_published boolean not null default false;

-- Library consent alone never opts into the existing broadcast or ticker.
create or replace trigger trg_cipher_notify after insert or update of status on public.els_records
  for each row when (not new.auto_published) execute function public.notify_on_cipher_publish();
create or replace trigger trg_els_published_to_ticker after insert or update of status on public.els_records
  for each row when (not new.auto_published) execute function public.els_published_to_ticker();

-- Internal predicate for both member entry points. Images, variant links, title and
-- rendering choices do not create a new finding. Keep authors and different findings distinct.
create function public.els_public_twin(p_owner uuid, p_corpus text, p_norm text, p_skip int, p_dir text,
  p_start int, p_positions jsonb, p_except uuid)
returns uuid language plpgsql security invoker set search_path='' as $f$
declare twin uuid; state text;
begin
  perform pg_advisory_xact_lock(hashtextextended(concat_ws(':','els_public',p_owner,p_corpus,p_norm,p_skip,p_dir,p_start),0));
  select r.id,r.status into twin,state from public.els_records r
   where r.owner_user_id=p_owner and r.id is distinct from p_except
     and r.corpus_id=p_corpus and r.term_norm=p_norm and r.skip_distance=p_skip
     and r.direction=p_dir and r.start_index=p_start
     and (r.status='hidden' or (r.visibility='public' and r.status='published'
       and coalesce(r.positions->'findings','[]'::jsonb)=coalesce(p_positions->'findings','[]'::jsonb)))
   order by (r.status='published') desc,r.created_at,r.id limit 1;
  if state='hidden' then raise exception 'els_withheld' using errcode='check_violation'; end if;
  return twin;
end
$f$;
revoke all on function public.els_public_twin(uuid,text,text,int,text,int,jsonb,uuid) from public,anon,authenticated;


-- Required named argument distinguishes the new PostgREST overload. Old calls
-- delegate with no library consent, including tabs still using the old worker.
CREATE FUNCTION public.save_els_matrix(p_term text, p_library_consent jsonb, p_scope text DEFAULT 'torah'::text, p_skip integer DEFAULT NULL::integer, p_direction text DEFAULT NULL::text, p_positions jsonb DEFAULT NULL::jsonb, p_image_url text DEFAULT NULL::text, p_title text DEFAULT NULL::text, p_note text DEFAULT NULL::text, p_public boolean DEFAULT false, p_from_topic text DEFAULT NULL::text, p_corpus_id text DEFAULT NULL::text, p_term_norm text DEFAULT NULL::text, p_start_index integer DEFAULT NULL::integer, p_engine_detail jsonb DEFAULT NULL::jsonb)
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
  elsif v_library then v_status:='published'; v_vis:='public';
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
    when not v_library then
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
    if not v_private and not v_library then return new_id; end if;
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
     v_corpus_id, v_term_norm, p_start_index, p_engine_detail, case when v_library then now() end, v_library and not v_admin)
  returning id into new_id;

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

revoke all on function public.save_els_matrix(text,jsonb,text,int,text,jsonb,text,text,text,boolean,text,text,text,int,jsonb) from public,anon;
grant execute on function public.save_els_matrix(text,jsonb,text,int,text,jsonb,text,text,text,boolean,text,text,text,int,jsonb) to authenticated;

CREATE OR REPLACE FUNCTION public.save_els_matrix(p_term text, p_scope text DEFAULT 'torah'::text, p_skip integer DEFAULT NULL::integer, p_direction text DEFAULT NULL::text, p_positions jsonb DEFAULT NULL::jsonb, p_image_url text DEFAULT NULL::text, p_title text DEFAULT NULL::text, p_note text DEFAULT NULL::text, p_public boolean DEFAULT false, p_from_topic text DEFAULT NULL::text, p_corpus_id text DEFAULT NULL::text, p_term_norm text DEFAULT NULL::text, p_start_index integer DEFAULT NULL::integer, p_engine_detail jsonb DEFAULT NULL::jsonb)
 returns uuid language sql security invoker set search_path = '' as $legacy$
  select public.save_els_matrix(p_term,null::jsonb,p_scope,p_skip,p_direction,p_positions,p_image_url,
    p_title,p_note,p_public,p_from_topic,p_corpus_id,p_term_norm,p_start_index,p_engine_detail)
$legacy$;

CREATE FUNCTION public.self_publish_matrix(p_id uuid, p_on boolean, p_library_consent jsonb)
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

revoke all on function public.self_publish_matrix(uuid,boolean,jsonb) from public,anon;
grant execute on function public.self_publish_matrix(uuid,boolean,jsonb) to authenticated;

CREATE OR REPLACE FUNCTION public.self_publish_matrix(p_id uuid, p_on boolean DEFAULT NULL::boolean)
 returns jsonb language sql security invoker set search_path = '' as $legacy$
  select public.self_publish_matrix(p_id,p_on,null::jsonb)
$legacy$;

CREATE OR REPLACE FUNCTION public.moderate_els_matrix(p_id uuid, p_status text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.els_records; v_gate text;
begin
  if not exists (select 1 from public.users u where u.id=auth.uid() and u.role='admin') then raise exception 'not authorized'; end if;
  if p_status is null or p_status not in ('published','pending','hidden','draft') then raise exception 'bad status'; end if;   -- 'draft' = decline: back to the owner's page, never silent deletion
  select * into strict r from public.els_records where id=p_id for update;
  if p_status='published' then
    -- A private row is never admitted to the central library; it must first be published by its owner.
    if r.visibility is distinct from 'public' then raise exception 'private rows are not publishable' using errcode = 'check_violation'; end if;
    if r.status='published' then return; end if;
    -- A public page or a quality recommendation is not an owner's library request.
    -- Preserve the old explicit owner-request queue for manual decisions.
    if r.owner_user_id is not null and (r.source='community' or r.self_published) and
        (r.status is distinct from 'pending' or r.self_published is not true or not exists (
          select from public.system_suggestions s
          where s.detector='els_library_request' and s.status in ('pending','later')
            and s.observed->>'source'='owner_request' and s.observed->>'els_record_id'=r.id::text
            and s.observed->>'owner_user_id'=r.owner_user_id::text
        )) then
      raise exception 'owner_library_request_required' using errcode='check_violation';
    end if;
    v_gate := public.els_publish_truth_gate_v1(r.search_term, r.scope, r.skip_distance, r.direction, r.start_index, r.corpus_id, true);
    if v_gate is distinct from 'MATCH' then
      raise exception 'els_publish_gate: % (incomplete/unverified occurrence; re-anchor the finding before publishing)', v_gate using errcode = 'check_violation';
    end if;
  end if;
  update public.els_records
    set status = p_status, auto_published=false,
        visibility = case when p_status='hidden' then 'private' else visibility end,
        self_published = case when p_status='hidden' then false else self_published end,
        library_published_at = case when p_status='published' then now() end
    where id = p_id returning * into r;
  if p_status in ('published','draft','hidden') then
    perform public.els_resolve_suggestions(p_id, case when p_status = 'published' then 'accepted' else 'rejected' end);
  end if;
  if p_status='published' and r.owner_user_id is not null then
    insert into public.user_notifications (user_id, email, kind, title, body, link)
    select r.owner_user_id, lower(u.email), 'matrix_approved', 'הצופן שלך אושר! 🔠',
           format('הצופן «%s» ששמרת אושר ומופיע עכשיו בספריית-הצפנים.', coalesce(nullif(r.title,''), r.search_term)),
           '/codes/' || coalesce(r.slug, '')
    from public.users u where u.id=r.owner_user_id;
  end if;
end; $function$;

-- Activation supplement 337. Preserve existing column-only access and RLS.
grant select (library_published_at) on public.els_records to anon, authenticated;
grant select (auto_published) on public.els_records to authenticated;
do $read_guard$
declare r text;
begin
  if not (select relrowsecurity from pg_class where oid = 'public.els_records'::regclass)
     or has_column_privilege('anon','public.els_records','auto_published','SELECT')
  then raise exception 'Unexpected RLS or anonymous metadata access'; end if;
  foreach r in array array['anon','authenticated'] loop
    if has_table_privilege(r,'public.els_records','SELECT')
       or has_column_privilege(r,'public.els_records','visitor_id','SELECT')
       or has_any_column_privilege(r,'public.els_records','INSERT,UPDATE')
       or has_table_privilege(r,'public.els_records','DELETE,TRUNCATE')
       or not has_column_privilege(r,'public.els_records','library_published_at','SELECT')
       or (r='authenticated' and not has_column_privilege(r,'public.els_records','auto_published','SELECT'))
    then raise exception 'Unexpected access for %',r; end if;
  end loop;
end
$read_guard$;

notify pgrst, 'reload schema';
commit;
