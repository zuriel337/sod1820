-- The five LIVE definitions this proposal replaces, verbatim from pg_get_functiondef on project linswmnnkjxvweumprav (read 5.12.2026).
-- md5(pg_get_functiondef) prefixes: add_contribution 004d7049 · community_edit_message bc5e26c8 · community_guest_unreviewed 95731640 · community_guest_review d4b85e2d · notify_on_contribution 1e9bbff3
CREATE OR REPLACE FUNCTION public.add_contribution(p_intent text, p_origin text, p_body text, p_target_type text DEFAULT NULL::text, p_target_id text DEFAULT NULL::text, p_parent_id uuid DEFAULT NULL::uuid, p_title text DEFAULT NULL::text, p_gematria_claim jsonb DEFAULT NULL::jsonb, p_author_name text DEFAULT NULL::text, p_image_url text DEFAULT NULL::text)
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
  v_ip text;
  v_recent int;
  v_trusted boolean := false;
  v_intent text := nullif(btrim(coalesce(p_intent,'')), '');
begin
  -- The post and chat composers store the same Community records.
  if (v_uid is null or coalesce(auth.jwt()->>'is_anonymous', 'false') = 'true')
    and (public.community_write_scope_v1(p_origin, p_parent_id)
      or (p_target_type = 'home' and p_target_id = 'community')) then
    raise exception 'community_account_required';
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
  else
    -- M0 (12.11.2026): the platform-set client address first (as add_guest_community_message); the first X-Forwarded-For hop is client-controlled.
    v_ip := coalesce(nullif(btrim(coalesce((current_setting('request.headers', true)::json)->>'cf-connecting-ip', '')), ''),
                     nullif(btrim(coalesce((current_setting('request.headers', true)::json)->>'x-real-ip', '')), ''),
                     split_part(coalesce((current_setting('request.headers', true)::json)->>'x-forwarded-for',''), ',', 1));
    v_ip := nullif(btrim(v_ip), '');
    -- Community network protection (26.11.2026): hash first, refuse a blocked network before any log write.
    v_ip := public.community_net_ref_v1(public.community_trusted_client_ip_v1());
    if v_ip is not null and public.community_write_scope_v1(p_origin, p_parent_id) and public.community_net_blocked_v1(v_ip) then raise exception 'community_write_blocked'; end if;
    -- No trusted address header = no reference: a guest write into the community (decided on the server: community origin, or an answer to a stored community message) fails closed, as add_guest_community_message already does; other writes are unchanged.
    if v_ip is null and public.community_write_scope_v1(p_origin, p_parent_id) then raise exception 'rate_limited'; end if;
    if v_ip is not null then
      select count(*) into v_recent
      from public.anon_contrib_log
      where ip in (v_ip, coalesce(public.community_trusted_client_ip_v1(), v_ip)) and created_at > now() - interval '1 hour';
      if v_recent >= 5 then raise exception 'rate_limited'; end if;
      insert into public.anon_contrib_log(ip) values (v_ip);
    end if;
    v_status := 'pending';
    v_state  := 'discussion';
    v_name := left(coalesce(nullif(btrim(p_author_name),''), 'אורח'), 40);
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
$function$
;

CREATE OR REPLACE FUNCTION public.community_edit_message(p_id uuid, p_body text)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_row public.research_contributions%rowtype;
  v_body text := btrim(coalesce(p_body,''));
  v_now timestamptz := now();
begin
  if v_uid is null then raise exception 'auth required' using errcode='42501'; end if;
  if length(v_body)=0 or length(v_body)>6000 then
    raise exception 'body must contain 1 to 6000 characters' using errcode='22023';
  end if;
  select * into v_row from public.research_contributions where id=p_id for update;
  if not found then raise exception 'not authorized' using errcode='42501'; end if;
  if v_row.author_contributor_id is not null then
    perform pg_advisory_xact_lock(hashtextextended('person_contributor:'||v_row.author_contributor_id::text,1820));
  end if;
  if not coalesce(public._community_message_owned_by_caller_v1(v_row),false) then
    raise exception 'not authorized' using errcode='42501';
  end if;
  if v_row.graph_node_id is not null or v_row.projected_insight_id is not null then
    raise exception 'source_requires_review' using errcode='55000';
  end if;
  if v_row.status is distinct from 'approved' or v_row.deleted_at is not null or v_row.thread_hidden_at is not null then
    raise exception 'not editable' using errcode='55000';
  end if;
  if btrim(coalesce(v_row.body,''))=v_body then return v_row.edited_at; end if;
  insert into public.research_contribution_edits(contribution_id,body,edited_by,edited_at)
  values(v_row.id,v_row.body,v_uid,v_now);
  update public.research_contributions set body=v_body,edited_at=v_now,updated_at=v_now where id=p_id;
  return v_now;
end $function$
;

CREATE OR REPLACE FUNCTION public.community_guest_unreviewed(p_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS TABLE(id uuid, author_name text, body text, created_at timestamp with time zone, path uuid[])
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select r.id, r.author_name, r.body, g.created_at,
         (with recursive up as (
            select c.id, c.parent_id, array[c.id] as chain, 1 as depth
            from public.research_contributions c where c.id = r.id
            union all
            select p.id, p.parent_id, p.id || up.chain, up.depth + 1
            from public.research_contributions p join up on p.id = up.parent_id
            where up.depth < 30
          )
          select chain from up where parent_id is null limit 1) as path
  from public.community_guest_posts g
  join public.research_contributions r on r.id = g.contribution_id
  where public.community_can_moderate_guests()
    and g.reviewed_at is null
    and r.status = 'approved' and r.deleted_at is null
    and (p_ids is null or g.contribution_id = any(p_ids))
  order by g.created_at desc
  limit 200
$function$
;

CREATE OR REPLACE FUNCTION public.community_guest_review(p_id uuid, p_action text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.community_can_moderate_guests() then raise exception 'not authorized'; end if;
  if p_action not in ('approve', 'hide') then raise exception 'bad action'; end if;
  if not exists (select 1 from public.community_guest_posts where contribution_id = p_id) then raise exception 'not_guest_post'; end if;
  if p_action = 'hide' then
    update public.research_contributions set status = 'hidden', updated_at = now() where id = p_id;
  end if;
  update public.community_guest_posts set reviewed_at = now(), reviewed_by = auth.uid() where contribution_id = p_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.notify_on_contribution()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_parent public.research_contributions;
  v_parent_owner uuid;
  v_path uuid[]; v_visible boolean; v_root uuid; v_source text; v_link text;
begin

  if NEW.origin='community_2029' and NEW.parent_id is not null then
    if NEW.created_at < '2026-11-04 13:52:37.850713+00'::timestamptz then return NEW; end if;
    if coalesce(NEW.status,'') <> 'approved' or NEW.deleted_at is not null or NEW.thread_hidden_at is not null then return NEW; end if;
    if TG_OP='UPDATE' and OLD.status='approved' then return NEW; end if;
    select array_agg(c.id order by c.ordinality), bool_and(not c.is_deleted)
      into v_path,v_visible from public.community_message_context(NEW.id) with ordinality c;
    if not coalesce(v_visible,false) or coalesce(array_length(v_path,1),0)<2 then return NEW; end if;
    perform 1 from public.research_contributions r where r.id=any(v_path) order by r.id for share;
    select array_agg(c.id order by c.ordinality), bool_and(not c.is_deleted)
      into v_path,v_visible from public.community_message_context(NEW.id) with ordinality c;
    if not coalesce(v_visible,false) or coalesce(array_length(v_path,1),0)<2 then return NEW; end if;
    v_root:=v_path[1];
    v_source:='community:'||NEW.id::text;
    v_link:='/community/chat?thread='||v_root::text||'&reply='||NEW.id::text||'&path='||array_to_string(v_path,',');
    perform public.notify_topic('thread:'||v_root::text, 'תגובה חדשה בשרשור',
      coalesce(nullif(NEW.author_name,''),'חבר הקהילה')||' הוסיף תגובה לשרשור',
      v_link,'reply',v_source,NEW.author_user_id);
    select * into v_parent from public.research_contributions where id=NEW.parent_id;
    if found then
      v_parent_owner := coalesce(v_parent.author_user_id,
        (select c.user_id from public.contributors c where c.id = v_parent.author_contributor_id));
    else
      v_parent_owner := null;
    end if;
    if v_parent_owner is not null and v_parent_owner is distinct from NEW.author_user_id then
      insert into public.user_notifications
        (user_id,email,kind,title,body,link,source_topic,source_ref,channels_sent,dedupe_key)
      select u.id,lower(u.email),'reply','תגובה חדשה לתרומה שלך',
        coalesce(nullif(NEW.author_name,''),'חבר הקהילה')||' הגיב להודעה שלך',
        v_link,'thread:'||v_root::text,v_source,array['in_app'],u.id::text||'|reply|'||v_source
      from public.users u where u.id=v_parent_owner
        and not exists(select 1 from public.notification_prefs np where np.user_id=u.id and np.muted_until>now())
      on conflict(dedupe_key) where dedupe_key is not null do nothing;
    end if;
    return NEW;
  end if;
  if TG_OP <> 'INSERT' then return NEW; end if;
  if NEW.parent_id is not null and coalesce(NEW.status,'') not in ('hidden','rejected') then
    select * into v_parent from public.research_contributions where id = NEW.parent_id;
    if found then
      v_parent_owner := coalesce(v_parent.author_user_id,
        (select c.user_id from public.contributors c where c.id = v_parent.author_contributor_id));
    else
      v_parent_owner := null;
    end if;
    if v_parent_owner is not null and v_parent_owner is distinct from NEW.author_user_id then
      insert into public.user_notifications (user_id, email, kind, title, body, link)
      select v_parent_owner, lower(u.email), 'reply',
             'תגובה חדשה לתרומה שלך 💬',
             format('%s הגיב: %s', coalesce(nullif(NEW.author_name,''),'חבר הקהילה'), left(coalesce(NEW.body,''),70)),
             case when NEW.origin = 'community_2029' then '/community/chat?message=' || NEW.id::text
                  else '/forum/' || v_parent.id::text end
      from public.users u where u.id = v_parent_owner;
    end if;
  end if;

  if NEW.parent_id is null and NEW.author_user_id is not null
     and coalesce(NEW.status,'') = 'approved'
     and coalesce(NEW.intent,'') <> 'תגובה'
     and coalesce(NEW.origin,'') <> 'broadcast' then
    insert into public.user_notifications (user_id, email, kind, title, body, link)
    select np.user_id, lower(u.email), 'writer_post',
           'כתב שאתה עוקב פרסם ✍️',
           format('%s פרסם: «%s»', coalesce(nullif(NEW.author_name,''),'כתב'),
                  coalesce(nullif(NEW.title,''), left(coalesce(NEW.body,''),50))),
           '/forum/' || NEW.id::text
    from public.notification_prefs np
    join public.users u on u.id = np.user_id
    where np.user_id is not null
      and np.user_id is distinct from NEW.author_user_id
      and ('author:' || NEW.author_name) = any(np.topics);
  end if;

  return NEW;
end $function$
;
