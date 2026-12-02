-- #337, proposal only: NOT APPLIED. Rollback of D7-beyond-the-stars-follow.sql: restores the two bodies of migration 20261129235900 exactly.
BEGIN;
DO $chk$
BEGIN
  IF md5((SELECT prosrc FROM pg_proc WHERE oid = 'public.canonical_follow_subject(text,text)'::regprocedure)) <> 'a7220f762b82768bfac6b7ebeaf233c2'
     OR md5((SELECT prosrc FROM pg_proc WHERE oid = 'public.post_content_series_keys_v1(text[],text[],text,bigint)'::regprocedure)) <> '1900338bcd92e252ed77440fad10559e' THEN
    RAISE EXCEPTION 'D7 is not applied (the bodies are not the D7 ones); nothing to roll back';
  END IF;
  IF (SELECT proacl::text FROM pg_proc WHERE oid = 'public.canonical_follow_subject(text,text)'::regprocedure) IS NOT NULL
     OR (SELECT proacl::text FROM pg_proc WHERE oid = 'public.post_content_series_keys_v1(text[],text[],text,bigint)'::regprocedure) IS DISTINCT FROM '{postgres=X/postgres}' THEN
    RAISE EXCEPTION 'unexpected ACL';
  END IF;
END
$chk$;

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
$function$;

create or replace function public.post_content_series_keys_v1(p_categories text[], p_tags text[], p_author text, p_post_id bigint default null)
returns text[] language sql immutable set search_path = ''
as $series$
  select coalesce(array_agg(series_key order by series_key) filter(where matches), '{}'::text[])
  from (values
    ('reality-map', ('מפת המציאות' = any(coalesce(p_tags, '{}'::text[])))),
    ('mah-kore-habora', coalesce(p_author, '') = 'אלון לוי'),
    ('dimension-five', p_post_id in (5003, 5004) or (('מימד חמש' = any(coalesce(p_categories, '{}'::text[]))) and coalesce(p_author, '') = 'בדרך לנצח')),
    ('sod-hashmal', ('סוד החשמל' = any(coalesce(p_categories, '{}'::text[])) or 'סוד החשמל' = any(coalesce(p_tags, '{}'::text[])))),
    ('messages-from-righteous', ('רמזים מצדיקים' = any(coalesce(p_categories, '{}'::text[]))))
  ) as approved(series_key, matches);
$series$;

DO $chk$
BEGIN
  IF md5((SELECT prosrc FROM pg_proc WHERE oid = 'public.canonical_follow_subject(text,text)'::regprocedure)) <> '5778e909d237d809048c0e2241880999'
     OR md5((SELECT prosrc FROM pg_proc WHERE oid = 'public.post_content_series_keys_v1(text[],text[],text,bigint)'::regprocedure)) <> '65b21b90e26875fdc0f3153166a5aaa0' THEN
    RAISE EXCEPTION 'restored bodies differ';
  END IF;
  IF (SELECT proacl::text FROM pg_proc WHERE oid = 'public.canonical_follow_subject(text,text)'::regprocedure) IS NOT NULL
     OR (SELECT proacl::text FROM pg_proc WHERE oid = 'public.post_content_series_keys_v1(text[],text[],text,bigint)'::regprocedure) IS DISTINCT FROM '{postgres=X/postgres}' THEN
    RAISE EXCEPTION 'unexpected ACL';
  END IF;
END
$chk$;
COMMIT;
