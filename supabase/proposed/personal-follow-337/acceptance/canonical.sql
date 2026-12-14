CREATE OR REPLACE FUNCTION public.dispatch(p_entity_type text, p_stable_id text, p_kind text, p_source_ref text, p_title text, p_body text, p_link text, p_exclude uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_topics text[]; v_n integer;
begin
  v_topics := public.resolve_topics(p_entity_type, p_stable_id);
  if v_topics is null or array_length(v_topics, 1) is null then return 0; end if;

  insert into public.user_notifications
    (user_id, email, kind, title, body, link, source_topic, source_ref, channels_sent, dedupe_key)
  select np.user_id, lower(u.email), p_kind, p_title, p_body, p_link,
         (select t from unnest(v_topics) t where t = any(np.topics) limit 1),
         p_source_ref, array['in_app'],
         np.user_id::text || '|' || p_kind || '|' || coalesce(p_source_ref, '')
  from public.notification_prefs np
  join public.users u on u.id = np.user_id
  where np.user_id is not null
    and np.topics && v_topics
    and np.user_id is distinct from p_exclude
    and (np.muted_until is null or np.muted_until < now())
  on conflict (dedupe_key) where dedupe_key is not null do nothing;
  get diagnostics v_n = row_count;

  insert into public.notification_events(entity_type, stable_id, kind, source_ref, topics, recipients)
    values (p_entity_type, p_stable_id, p_kind, p_source_ref, v_topics, v_n);
  return v_n;
end $function$
;
CREATE OR REPLACE FUNCTION public.notify_topic(p_topic text, p_title text, p_body text, p_link text, p_kind text DEFAULT 'topic_update'::text, p_source_ref text DEFAULT NULL::text, p_exclude_user uuid DEFAULT NULL::uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_n int;
begin
  insert into public.user_notifications
    (user_id, email, kind, title, body, link, source_topic, source_ref, channels_sent, dedupe_key)
  select np.user_id, lower(u.email), p_kind, p_title, p_body, p_link, p_topic, p_source_ref,
         array['in_app'],
         np.user_id::text || '|' || p_kind || '|' || coalesce(p_source_ref,'')
  from public.notification_prefs np
  join public.users u on u.id = np.user_id
  where np.user_id is not null
    and np.topics @> array[p_topic]
    and np.user_id is distinct from p_exclude_user
    and (np.muted_until is null or np.muted_until < now())
  on conflict (dedupe_key) where dedupe_key is not null do nothing;
  get diagnostics v_n = row_count;
  return v_n;
end $function$
;
CREATE OR REPLACE FUNCTION public.resolve_topics(p_entity_type text, p_stable_id text)
 RETURNS text[]
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare
  v_topic text := public.canonical_follow_subject(p_entity_type, p_stable_id);
begin
  if v_topic = '' then return array[]::text[]; end if;
  return public.follow_topic_aliases(v_topic);
end
$function$
;
CREATE OR REPLACE FUNCTION public.canonical_follow_subject(p_entity_type text, p_stable_id text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare
  v_type text := lower(btrim(coalesce(p_entity_type, '')));
  v_id text := btrim(coalesce(p_stable_id, ''));
begin
  if v_type = '' or v_id = '' then return ''; end if;

  return case v_type
    when 'number'         then public.canonical_follow_topic('number:' || v_id)
    when 'author'         then public.canonical_follow_topic('author:' || v_id)
    when 'category'       then public.canonical_follow_topic('cat:' || v_id)
    when 'series'         then case when v_id in ('reality-map', 'mah-kore-habora', 'dimension-five', 'sod-hashmal', 'messages-from-righteous') then 'series:' || v_id else '' end
    when 'cipher_feed'    then 'codes:new'
    when 'reality_stream' then 'stream:reality'
    when 'media_channel'  then case
      when lower(replace(v_id, '_', '-')) in ('or-geula', 'orgeula') then 'channel:or-geula'
      else public.canonical_follow_topic('channel:' || v_id)
    end
    when 'channel'        then case
      when lower(replace(v_id, '_', '-')) in ('or-geula', 'orgeula') then 'channel:or-geula'
      else public.canonical_follow_topic('channel:' || v_id)
    end
    else ''
  end;
end
$function$
;
CREATE OR REPLACE FUNCTION public.follow_topic_aliases(p_topic text)
 RETURNS text[]
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare
  v_topic text := public.canonical_follow_topic(p_topic);
  v_label text;
  v_straight text;
begin
  if v_topic = '' then return array[]::text[]; end if;

  if v_topic like 'cat:%' then
    v_label := substr(v_topic, 5);
    v_straight := replace(v_label, '״', '"');
    return array(
      select distinct x
      from unnest(array[
        v_topic,
        'cat:' || v_straight,
        'category:' || v_label,
        'category:' || v_straight,
        case when v_label = 'רמזים חזקים' then 'cat:רמזי הגאולה' end,
        case when v_label = 'רמזים חזקים' then 'category:רמזי הגאולה' end
      ]) as x
      where x <> ''
    );
  end if;

  if v_topic like 'number:%' then
    v_label := substr(v_topic, 8);
    return array[v_topic, 'num_' || v_label];
  end if;

  if v_topic = 'codes:new' then
    return array['codes:new', 'els'];
  end if;

  if v_topic = 'channel:or-geula' then
    return array['channel:or-geula', 'orgeula:new', 'or-geula', 'channel:orgeula'];
  end if;

  return array[v_topic];
end
$function$
;
CREATE OR REPLACE FUNCTION public.canonical_follow_topic(p_topic text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
declare
  v_topic text := btrim(coalesce(p_topic, ''));
  v_label text;
begin
  if v_topic = '' then return ''; end if;

  if v_topic like 'category:%' then
    v_topic := 'cat:' || substr(v_topic, 10);
  elsif v_topic ~ '^num_[0-9]+$' then
    v_topic := 'number:' || substr(v_topic, 5);
  elsif v_topic = 'els' then
    v_topic := 'codes:new';
  elsif v_topic in ('orgeula:new', 'or-geula', 'channel:orgeula') then
    v_topic := 'channel:or-geula';
  end if;

  if v_topic like 'cat:%' then
    v_label := substr(v_topic, 5);
    v_label := replace(replace(replace(v_label, '"', '״'), '“', '״'), '”', '״');
    return 'cat:' || case when v_label = 'רמזי הגאולה' then 'רמזים חזקים' else v_label end;
  end if;

  return v_topic;
end
$function$
;
