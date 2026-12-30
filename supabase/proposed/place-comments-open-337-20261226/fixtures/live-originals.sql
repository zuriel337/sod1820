-- Verbatim live definitions read on 26.12.2026 (pg_get_functiondef). Loaded on a throwaway database with check_function_bodies=off.
set check_function_bodies = off;

-- _community_message_owned_by_caller_v1(p_row research_contributions)  live md5 8fd80681da74eb95566c9637764fd0a3
CREATE OR REPLACE FUNCTION public._community_message_owned_by_caller_v1(p_row research_contributions)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  select (select auth.uid()) is not null
    and (p_row).origin in ('openweb', 'community_2029')
    and case
      -- An explicit current author cannot be superseded by a conflicting alias.
      when (p_row).author_user_id is not null then
        (p_row).author_user_id = (select auth.uid())
      else exists (
        select 1 from public.contributors c
        where c.id = (p_row).author_contributor_id
          and (
            c.user_id = (select auth.uid())
            or (
              c.user_id is null
              and exists (
                select 1 from public.identity_edges e
                join public.persons p on p.person_id = e.person_id
                where e.kind = 'legacy_seed'
                  and e.legacy_id = 'contributor:' || c.id::text
                  and e.confidence = 100
                  and e.meta->'human_gate' = 'true'::jsonb
                  and p.account_user_id = (select auth.uid())
              )
              and not exists (
                select 1 from public.identity_edges other
                left join public.persons p on p.person_id = other.person_id
                where other.kind = 'legacy_seed'
                  and other.legacy_id = 'contributor:' || c.id::text
                  and p.account_user_id is distinct from (select auth.uid())
              )
            )
          )
      )
    end;
$function$;

-- add_contribution(p_intent text, p_origin text, p_body text, p_target_type text, p_target_id text, p_parent_id uuid, p_title text, p_gematria_claim jsonb, p_author_name text, p_image_url text)  live md5 8657d4a45fea813be9f993c7b1ce39c4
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
  v_decision jsonb;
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

    if public.community_write_scope_v1(p_origin, p_parent_id) or (p_target_type = 'home' and p_target_id = 'community') then
      v_decision := public.community_trust_gate_v1(v_uid, p_body, p_parent_id, 'create', null, v_intent = 'תגובה');
      if v_decision->>'decision' = 'duplicate' then return (v_decision->>'existing_id')::uuid; end if;
    end if;
    v_status := case when v_intent = 'תגובה' and coalesce(v_decision->>'decision', 'approve') = 'approve' then 'approved' else 'pending' end;
    perform set_config('community.account_hold', case when v_decision->>'decision' = 'hold' then '1' else '' end, true);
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

  perform set_config('community.account_hold', '', true);
  if v_decision is not null then perform public.community_trust_record_v1(v_uid, new_id, v_decision, 'create', v_intent = 'תגובה'); end if;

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

-- community_can_moderate_guests()  live md5 ce7a467125488d4a614bc22e424c6352
CREATE OR REPLACE FUNCTION public.community_can_moderate_guests()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.users where id = auth.uid() and (role = 'admin' or community_moderator)
  )
$function$;

-- community_edit_message(p_id uuid, p_body text)  live md5 91450fda6fb00b74996f0df1c952802b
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
  v_decision jsonb;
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
  v_decision := public.community_trust_gate_v1(v_uid, v_body, v_row.parent_id, 'edit', v_row.id, true);
  if v_decision->>'decision' = 'duplicate' then return v_row.edited_at; end if;
  insert into public.research_contribution_edits(contribution_id,body,edited_by,edited_at)
  values(v_row.id,v_row.body,v_uid,v_now);
  update public.research_contributions set body=v_body,edited_at=v_now,updated_at=v_now,status=case when v_decision->>'decision'='hold' then 'pending' else status end where id=p_id;
  perform public.community_trust_record_v1(v_uid, p_id, v_decision, 'edit', true);
  return v_now;
end $function$;

-- community_link_text_v1(p text)  live md5 645a0f84c470aca17f693f63077ba88c
CREATE OR REPLACE FUNCTION public.community_link_text_v1(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
  select regexp_replace(regexp_replace(regexp_replace(lower(normalize(coalesce(p, ''), NFKC)), '[­​-‏‪-‮⁠-⁤﻿]', '', 'g'), '\[\.\]|\(\.\)|\[dot\]|\(dot\)', '.', 'g'), 'hxxp', 'http', 'g')
$function$;

-- community_net_blocked_v1(p_ref text)  live md5 b8fcfeeba65f163a5813aa631aa68838
CREATE OR REPLACE FUNCTION public.community_net_blocked_v1(p_ref text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select p_ref is not null and exists (select 1 from public.community_net_blocks b
    where b.net_ref = p_ref and b.lifted_at is null and (b.expires_at is null or b.expires_at > now()))
$function$;

-- community_net_ref_v1(p_ip text)  live md5 0da51a58482140e8665a648638730767
CREATE OR REPLACE FUNCTION public.community_net_ref_v1(p_ip text)
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_norm text; v_key bytea;
begin
  if p_ip is null or btrim(p_ip) = '' then return null; end if;
  begin
    v_norm := case when family(btrim(p_ip)::inet) = 6 then host(network(set_masklen(btrim(p_ip)::inet, 64))) else host(btrim(p_ip)::inet) end;
  exception when others then return null;
  end;
  select key into v_key from public.community_net_key where singleton;
  if v_key is null then return null; end if;
  return encode(sha256(v_key || convert_to(v_norm, 'UTF8')), 'hex');
end $function$;

-- community_place_public_v2(p_type text, p_id text)  live md5 6bd429bebcb24d25134533271bf3ce54
CREATE OR REPLACE FUNCTION public.community_place_public_v2(p_type text, p_id text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select case p_type
    when 'post' then case when p_id ~ '^[1-9][0-9]{0,9}$' then exists (
      select 1 from public.posts p where p.id::text = p_id and (p.tags is null or not (p.tags && array['טיוטה','פורום']::text[]))) else false end
    when 'number' then case when p_id ~ '^[1-9][0-9]{0,6}$' then public.is_number_indexable(p_id::integer) else false end
    when 'topic' then exists (select 1 from public.topic_cards_public t where t.slug = p_id)
    else false          -- book, journey: no reader bound yet, so closed
  end
$function$;

-- community_standing_v1(p_uid uuid)  live md5 ccc9776391d0494e834d23618b53659c
CREATE OR REPLACE FUNCTION public.community_standing_v1(p_uid uuid)
 RETURNS community_account_standing_v1
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  s public.community_account_standing_v1;
  pol jsonb := public.community_trust_policy_v1();
  v_clean int; v_distinct int; v_first timestamptz; v_noise int;
begin
  select * into s from public.community_account_standing_v1 where user_id = p_uid for update;
  if not found then
    select count(*), count(distinct public.community_text_norm_v1(body)), min(created_at) into v_clean, v_distinct, v_first
      from public.research_contributions where author_user_id = p_uid and status = 'approved' and deleted_at is null and origin in ('openweb','community_2029') and created_at < now() - interval '1 day';
    select count(*) into v_noise from public.community_reports c join public.research_contributions r on r.id = c.message_id where r.author_user_id = p_uid and c.status = 'open';
    insert into public.community_account_standing_v1(user_id, state, clean_count)
    values (p_uid, case when v_clean >= (pol->'promote'->>'clean_messages')::int and v_distinct >= (pol->'promote'->>'distinct_bodies')::int and v_clean <= 4 * v_distinct and v_noise = 0 and (select u.created_at from public.users u where u.id = p_uid) <= now() - make_interval(days => (pol->'promote'->>'min_account_days')::int) then 'trusted' else 'probation' end, coalesce(v_clean, 0))
    returning * into s;
    perform public.community_trust_log_v1(p_uid, 'state_change', null, array['seeded_' || s.state], jsonb_build_object('clean', v_clean, 'distinct', v_distinct));
  end if;
  if s.state = 'suspended' and s.suspended_until is not null and s.suspended_until <= now() then
    update public.community_account_standing_v1 set state = 'probation', suspended_until = null, suspend_reason = null, updated_at = now() where user_id = p_uid returning * into s;
    perform public.community_trust_log_v1(p_uid, 'state_change', null, array['suspension_expired']);
  end if;
  if s.state = 'probation' and s.clean_count >= (pol->'promote'->>'clean_messages')::int then
    select count(distinct public.community_text_norm_v1(body)), min(created_at) into v_distinct, v_first from public.research_contributions
      where author_user_id = p_uid and status = 'approved' and deleted_at is null and origin in ('openweb','community_2029');
    select count(*) into v_noise from public.community_account_events_v1 where user_id = p_uid and at > now() - make_interval(days => (pol->'promote'->>'quiet_days_without_hold_or_strike')::int) and kind in ('hold','staff_hide','reject_duplicate','suspend');
    if v_distinct >= (pol->'promote'->>'distinct_bodies')::int and v_noise = 0 and v_first <= now() - make_interval(hours => (pol->'promote'->>'min_hours_since_first_clean')::int)
       and (select u.created_at from public.users u where u.id = p_uid) <= now() - make_interval(days => (pol->'promote'->>'min_account_days')::int) then
      update public.community_account_standing_v1 set state = 'trusted', updated_at = now() where user_id = p_uid returning * into s;
      perform public.community_trust_log_v1(p_uid, 'state_change', null, array['promoted_by_behaviour']);
    end if;
  end if;
  return s;
end $function$;

-- community_suspend_v1(p_uid uuid, p_reason text, p_hours integer)  live md5 e362e8f6e96a115a96d3b3e438bad579
CREATE OR REPLACE FUNCTION public.community_suspend_v1(p_uid uuid, p_reason text, p_hours integer DEFAULT NULL::integer)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare pol jsonb := public.community_trust_policy_v1(); v_prior int; v_h int; v_until timestamptz;
begin
  select count(*) into v_prior from public.community_account_events_v1 where user_id = p_uid and kind = 'suspend' and at > now() - make_interval(days => (pol->'suspend'->>'ladder_lookback_days')::int);
  v_h := least(coalesce(p_hours, (pol->'suspend'->'ladder_hours'->>(least(v_prior, 2)))::int), 168);
  v_until := now() + make_interval(hours => v_h);
  update public.community_account_standing_v1 set state = 'suspended', suspended_until = v_until, suspend_reason = left(p_reason, 80), updated_at = now() where user_id = p_uid;
  perform public.community_trust_log_v1(p_uid, 'suspend', null, array[p_reason], jsonb_build_object('hours', v_h, 'until', v_until));
  return v_until;
end $function$;

-- community_text_norm_v1(p text)  live md5 93fd442dba48f32579c5649c6a93802d
CREATE OR REPLACE FUNCTION public.community_text_norm_v1(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
  select regexp_replace(regexp_replace(regexp_replace(lower(normalize(coalesce(p, ''), NFKC)), '[­​-‏‪-‮⁠-⁤﻿]', '', 'g'), '[֑-ׇ]', '', 'g'), '[^[:alnum:]]+', '', 'g')
$function$;

-- community_trust_gate_v1(p_uid uuid, p_body text, p_parent uuid, p_action text, p_contribution uuid, p_auto boolean)  live md5 d6d3edafc1eda5efd0c97e13f46bb1d5
CREATE OR REPLACE FUNCTION public.community_trust_gate_v1(p_uid uuid, p_body text, p_parent uuid, p_action text, p_contribution uuid, p_auto boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  pol jsonb := public.community_trust_policy_v1();
  s public.community_account_standing_v1;
  v_norm text := public.community_text_norm_v1(p_body);
  v_len int := char_length(coalesce(p_body, ''));
  lim jsonb; n10 int; n60 int; n24 int; v_coord int; v_spread int; v_dup uuid; v_rej int;
  v_reasons text[] := '{}'; v_created timestamptz; v_old text; v_ver boolean;
begin
  -- Staff are never gated by their own tool (the existing moderator predicate; it reads auth.uid(), the caller in every path here).
  if coalesce(public.community_can_moderate_guests(), false) then return jsonb_build_object('decision', 'approve', 'reasons', '[]'::jsonb); end if;
  perform pg_advisory_xact_lock(hashtextextended('community_trust:' || p_uid::text, 1821));
  s := public.community_standing_v1(p_uid);
  if s.state = 'suspended' then
    raise exception 'community_write_suspended' using detail = coalesce(s.suspended_until::text, ''), errcode = 'P0001';
  end if;
  -- verified by an admin (v4): publishes at once; ONLY flood and duplicate protection remain (verified rate caps (10 per 10 min, 40 per hour, 60 per day: ZURIEL 6.12.2026), same-place duplicate, own spread, flood suspension)
  v_ver := s.verified_at is not null;
  if p_action = 'edit' then
    select count(*) filter (where edited_at > now() - interval '10 minutes'), count(*) filter (where edited_at > now() - interval '1 hour') into n10, n60
      from public.research_contribution_edits where edited_by = p_uid;
    if n10 >= (pol->'edit_rate'->>'per_10min')::int or n60 >= (pol->'edit_rate'->>'per_hour')::int then raise exception 'rate_limited' using errcode = 'P0001'; end if;
  else
    lim := pol->'rate'->(case when v_ver then 'verified' when s.state in ('trusted','review') then s.state else 'probation' end);
    select count(*) filter (where created_at > now() - interval '10 minutes'), count(*) filter (where created_at > now() - interval '1 hour'), count(*)
      into n10, n60, n24 from public.research_contributions where author_user_id = p_uid and created_at > now() - interval '1 day';
    if n10 >= (lim->>'per_10min')::int or n60 >= (lim->>'per_hour')::int or n24 >= (lim->>'per_day')::int then raise exception 'rate_limited' using errcode = 'P0001'; end if;
  end if;
  if v_norm <> '' and char_length(v_norm) >= (pol->'duplicate'->>'min_chars')::int then
    -- exact repeat of the account's own live message in the SAME place (double submit, retry loop, flood of one text): answered with the existing message
    select r.id into v_dup from public.research_contributions r
      where r.author_user_id = p_uid and r.deleted_at is null and r.status in ('approved','pending') and r.id is distinct from p_contribution
        and r.parent_id is not distinct from p_parent and r.created_at > now() - make_interval(hours => (pol->'duplicate'->>'own_window_hours')::int)
        and public.community_text_norm_v1(r.body) = v_norm order by r.created_at limit 1;
    if v_dup is not null then
      perform public.community_trust_log_v1(p_uid, 'reject_duplicate', v_dup, array['duplicate_same_place']);
      select count(*) into v_rej from public.community_account_events_v1 where user_id = p_uid and kind = 'reject_duplicate' and at > now() - interval '24 hours';
      if v_rej >= (pol->'suspend'->>'duplicate_repeats_in_24h')::int then perform public.community_suspend_v1(p_uid, 'duplicate_flood'); end if;
      return jsonb_build_object('decision', 'duplicate', 'reasons', '["duplicate_same_place"]'::jsonb, 'existing_id', v_dup);
    end if;
    -- the same text spread over several different places by one account
    select count(distinct r.parent_id) into v_spread from public.research_contributions r
      where r.author_user_id = p_uid and r.deleted_at is null and r.id is distinct from p_contribution and r.parent_id is distinct from p_parent
        and r.created_at > now() - make_interval(hours => (pol->'duplicate'->>'own_window_hours')::int) and public.community_text_norm_v1(r.body) = v_norm;
    if v_spread >= (case when s.state = 'trusted' or v_ver then (pol->'duplicate'->>'spread_places_trusted')::int else (pol->'duplicate'->>'spread_places')::int end) then v_reasons := array_append(v_reasons, 'repeat_spread'::text); end if;
    -- the same text from other accounts inside an hour
    select count(distinct r.author_user_id) into v_coord from public.research_contributions r
      where r.author_user_id is not null and r.author_user_id <> p_uid and r.deleted_at is null
        and r.created_at > now() - make_interval(mins => (pol->'duplicate'->>'coordinated_window_minutes')::int) and public.community_text_norm_v1(r.body) = v_norm;
    if char_length(v_norm) >= (pol->'duplicate'->>'coordinated_min_chars')::int and v_coord >= (pol->'duplicate'->>'coordinated_accounts')::int and not v_ver then v_reasons := array_append(v_reasons, 'coordinated_duplicate'::text); end if;
  end if;
  if not p_auto then return jsonb_build_object('decision', 'approve', 'reasons', to_jsonb(v_reasons)); end if;
  -- Owner moderation: newly created accounts require manual account verification before automatic publication.
  if not v_ver then
    select created_at into v_created from public.users where id = p_uid;
    if v_created is null or v_created >= timestamptz '2026-12-07 21:50:00+00' then
      v_reasons := array_append(v_reasons, 'new_account_owner_review');
    end if;
  end if;
  if p_action = 'edit' then select body into v_old from public.research_contributions where id = p_contribution; end if;
  if s.state <> 'trusted' and not v_ver then
    if s.state = 'review' then v_reasons := array_append(v_reasons, 'review_state'::text); end if;
    if public.community_link_text_v1(p_body) ~ '(https?:|www\.|(t|wa)\.me/|bit\.ly|[a-z0-9-]+\.(com|co\.il|org\.il|org|net|il|io|me|ly|tv|ru|info|xyz|app|dev|gl|be|to|shop|site|online|store|click|top|cc|tk|ws|co|us|uk|de|fr|biz|live|pro|vip|club|link|page|cloud|digital|space|website|tech)(/|(?![a-z0-9-])))' or p_body ~ '📎' then v_reasons := array_append(v_reasons, 'link'::text); end if;
    if v_len > (pol->'hold_signals'->>'long_chars')::int then v_reasons := array_append(v_reasons, 'long'::text); end if;
    if v_len >= (pol->'hold_signals'->>'low_diversity_min_len')::int
       and (select count(distinct ch)::numeric from regexp_split_to_table(v_norm, '') ch) / greatest(char_length(v_norm), 1) < (pol->'hold_signals'->>'low_diversity_ratio')::numeric then
      v_reasons := array_append(v_reasons, 'low_diversity'::text);
    end if;
    select created_at into v_created from public.users where id = p_uid;
    if p_action = 'create' and not exists (select 1 from public.research_contributions where author_user_id = p_uid)
       and v_created > now() - make_interval(secs => (pol->'hold_signals'->>'fast_start_seconds')::int) then v_reasons := array_append(v_reasons, 'fast_start'::text); end if;
  end if;
  if p_action = 'edit' and not v_ver and v_len > (pol->'hold_signals'->>'edit_growth_min_len')::int and v_len > char_length(coalesce(v_old, '')) * (pol->'hold_signals'->>'edit_growth_factor')::int then
    v_reasons := array_append(v_reasons, 'edit_growth'::text);
  end if;
  return jsonb_build_object('decision', case when cardinality(v_reasons) = 0 then 'approve' else 'hold' end, 'reasons', to_jsonb(v_reasons));
end $function$;

-- community_trust_log_v1(p_uid uuid, p_kind text, p_contribution uuid, p_reasons text[], p_detail jsonb)  live md5 2b8dc36d1c992429e982efd26057486c
CREATE OR REPLACE FUNCTION public.community_trust_log_v1(p_uid uuid, p_kind text, p_contribution uuid, p_reasons text[], p_detail jsonb DEFAULT '{}'::jsonb)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  insert into public.community_account_events_v1(user_id, kind, contribution_id, reasons, detail) values (p_uid, p_kind, p_contribution, coalesce(p_reasons, '{}'), coalesce(p_detail, '{}'::jsonb))
$function$;

-- community_trust_policy_v1()  live md5 7329f712515d41bae9005a7f1588b35a
CREATE OR REPLACE FUNCTION public.community_trust_policy_v1()
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
  select jsonb_build_object(
    'version', 4,
    'promote', jsonb_build_object('clean_messages', 5, 'distinct_bodies', 3, 'min_hours_since_first_clean', 24, 'min_account_days', 3, 'quiet_days_without_hold_or_strike', 14),
    'rate', jsonb_build_object(
      'probation', jsonb_build_object('per_10min', 3, 'per_hour', 8, 'per_day', 20),
      'trusted',   jsonb_build_object('per_10min', 10, 'per_hour', 40, 'per_day', 150),
      'verified',  jsonb_build_object('per_10min', 10, 'per_hour', 40, 'per_day', 60),
      'review',    jsonb_build_object('per_10min', 2, 'per_hour', 4, 'per_day', 10)),
    'edit_rate', jsonb_build_object('per_10min', 5, 'per_hour', 20),
    'duplicate', jsonb_build_object('min_chars', 10, 'own_window_hours', 24, 'spread_places', 1, 'spread_places_trusted', 2, 'coordinated_accounts', 2, 'coordinated_window_minutes', 60, 'coordinated_min_chars', 40),
    'hold_signals', jsonb_build_object('long_chars', 1500, 'low_diversity_min_len', 20, 'low_diversity_ratio', 0.15, 'fast_start_seconds', 30, 'edit_growth_factor', 3, 'edit_growth_min_len', 500),
    'suspend', jsonb_build_object('cap_touches_in_24h', 2, 'duplicate_repeats_in_24h', 3, 'ladder_hours', jsonb_build_array(1, 24, 168), 'ladder_lookback_days', 30),
    'review', jsonb_build_object('strikes_to_review', 2, 'reporters', 3, 'reported_messages', 2, 'report_window_hours', 24, 'staff_releases_to_leave', 2, 'reporter_min_messages', 3, 'reporter_min_age_hours', 24, 'reporter_min_account_days', 7, 'report_corroborating_events', 2))
$function$;

-- community_trust_record_v1(p_uid uuid, p_contribution uuid, p_decision jsonb, p_action text, p_auto boolean)  live md5 de411aae1f93322d4c16027b4e690079
CREATE OR REPLACE FUNCTION public.community_trust_record_v1(p_uid uuid, p_contribution uuid, p_decision jsonb, p_action text, p_auto boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_reasons text[] := coalesce(array(select jsonb_array_elements_text(p_decision->'reasons')), '{}');
  pol jsonb := public.community_trust_policy_v1(); s public.community_account_standing_v1; lim jsonb; n60 int; v_touch int;
begin
  if coalesce(public.community_can_moderate_guests(), false) then return; end if;
  if p_decision->>'decision' = 'hold' then
    insert into public.community_guest_posts(contribution_id, kind, risk_codes) values (p_contribution, 'account_hold', v_reasons)
      on conflict (contribution_id) do update set kind = 'account_hold', risk_codes = excluded.risk_codes, reviewed_at = null, reviewed_by = null, created_at = now();
    perform public.community_trust_log_v1(p_uid, case when p_action = 'edit' then 'edit_hold' else 'hold' end, p_contribution, v_reasons);
  elsif p_action = 'create' and p_auto then
    update public.community_account_standing_v1 set clean_count = clean_count + 1, updated_at = now() where user_id = p_uid;
    perform public.community_trust_log_v1(p_uid, 'auto_approve', p_contribution, '{}');
  end if;
  if p_action = 'create' then
    select * into s from public.community_account_standing_v1 where user_id = p_uid;
    lim := pol->'rate'->(case when s.verified_at is not null then 'verified' when s.state in ('trusted','review') then s.state else 'probation' end);
    select count(*) into n60 from public.research_contributions where author_user_id = p_uid and created_at > now() - interval '1 hour';
    if n60 >= (lim->>'per_hour')::int then
      perform public.community_trust_log_v1(p_uid, 'cap_touch', p_contribution, array['hour_cap'], jsonb_build_object('messages_in_hour', n60));
      select count(*) into v_touch from public.community_account_events_v1 where user_id = p_uid and kind = 'cap_touch' and at > now() - interval '24 hours';
      if v_touch >= (pol->'suspend'->>'cap_touches_in_24h')::int then perform public.community_suspend_v1(p_uid, 'rate_flood'); end if;
    end if;
  end if;
end $function$;

-- community_trusted_client_ip_v1()  live md5 70a851e14d4a3baada43b5f171c4afec
CREATE OR REPLACE FUNCTION public.community_trusted_client_ip_v1()
 RETURNS text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_h jsonb; v_ip text;
begin
  begin v_h := nullif(current_setting('request.headers', true), '')::jsonb; exception when others then return null; end;
  v_ip := nullif(btrim(coalesce(v_h->>'cf-connecting-ip', '')), '');
  if v_ip is null then return null; end if;
  begin perform v_ip::inet; exception when others then return null; end;
  return v_ip;
end $function$;

-- community_write_scope_v1(p_origin text, p_parent uuid)  live md5 17f026a1b3c7c1b54088127a7eac73d9
CREATE OR REPLACE FUNCTION public.community_write_scope_v1(p_origin text, p_parent uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select coalesce(nullif(p_origin, ''), 'beit_midrash') in ('openweb', 'community_2029')
      or (p_parent is not null and exists (select 1 from public.research_contributions r where r.id = p_parent and r.origin in ('openweb', 'community_2029')))
$function$;

-- contribution_weight(p_intent text, p_verified boolean, p_promoted boolean, p_onsite boolean)  live md5 7d82e4ebb2eceb449127df5c8c2027b4
CREATE OR REPLACE FUNCTION public.contribution_weight(p_intent text, p_verified boolean, p_promoted boolean, p_onsite boolean DEFAULT false)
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

-- rc_place_contribution_guard_v2()  live md5 0d6fb20904fc3a51903b61f256f73307
CREATE OR REPLACE FUNCTION public.rc_place_contribution_guard_v2()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_parent record; v_claim jsonb; v_value numeric;
begin
  -- coalesce: a row without an origin or without a target (the archive import writes none) is not a contribution into a place; a bare NOT IN would be NULL and fall through.
  if coalesce(NEW.origin, '') not in ('community_2029', 'openweb') or coalesce(NEW.target_type, '') not in ('number', 'post', 'topic', 'book', 'journey') then return NEW; end if;
  if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous', 'false') = 'true' then raise exception 'community_account_required'; end if;
  if NEW.intent is null or NEW.intent <> all (array['תגובה', 'תצפית', 'חידוש', 'מקור', 'קשר', 'גימטריה']::text[]) then raise exception 'place_kind_not_allowed'; end if;
  if NEW.title is not null or NEW.body is null or btrim(NEW.body) = '' then raise exception 'place_comment_shape'; end if;

  v_claim := NEW.gematria_claim;
  if NEW.intent = 'גימטריה' then
    if v_claim is null or jsonb_typeof(v_claim) <> 'object' then raise exception 'place_gematria_shape'; end if;
    if (select array_agg(k order by k) from jsonb_object_keys(v_claim) k) is distinct from array['claim', 'method', 'value']::text[] then raise exception 'place_gematria_shape'; end if;
    if jsonb_typeof(v_claim->'value') <> 'number' or jsonb_typeof(v_claim->'claim') <> 'string' or jsonb_typeof(v_claim->'method') <> 'string' then raise exception 'place_gematria_shape'; end if;
    v_value := (v_claim->>'value')::numeric;
    if v_value <> trunc(v_value) or v_value < 1 or v_value > 9007199254740991 then raise exception 'place_gematria_shape'; end if;
    if char_length(btrim(v_claim->>'claim')) not between 1 and 300 then raise exception 'place_gematria_shape'; end if;
    if not exists (select 1 from public.gematria_methods m where m.method_key = v_claim->>'method' and m.active is true) then raise exception 'place_gematria_method'; end if;
  elsif v_claim is not null then raise exception 'place_comment_shape';
  end if;

  if NEW.image_url is not null then
    if NEW.intent <> 'מקור' or NEW.image_url !~* ('^https://linswmnnkjxvweumprav\.supabase\.co/storage/v1/object/public/gallery/community/' || auth.uid()::text
         || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpe?g|png|webp|gif)$') then raise exception 'place_image_not_own'; end if;
  end if;

  if NEW.target_id is null or not public.community_place_public_v2(NEW.target_type, NEW.target_id) then raise exception 'place_not_public'; end if;

  if NEW.parent_id is not null then
    if NEW.intent <> 'תגובה' then raise exception 'place_comment_shape'; end if;
    select r.target_type, r.target_id into v_parent from public.research_contributions r where r.id = NEW.parent_id;
    if not found or v_parent.target_type is distinct from NEW.target_type or v_parent.target_id is distinct from NEW.target_id then raise exception 'place_wrong_thread'; end if;
  end if;
  return NEW;
end;
$function$;

-- rc_unique_contributor_for_user_v1(p_user uuid)  live md5 8cd66d983dd31b073204bd0b3814c297
CREATE OR REPLACE FUNCTION public.rc_unique_contributor_for_user_v1(p_user uuid)
 RETURNS TABLE(id uuid, trusted boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH m AS (SELECT c.id, coalesce(c.trusted, false) AS trusted FROM public.contributors c WHERE c.user_id = p_user AND c.active AND c.merged_into IS NULL)
SELECT m.id, m.trusted FROM m WHERE (SELECT count(*) FROM m) = 1;
$function$;
