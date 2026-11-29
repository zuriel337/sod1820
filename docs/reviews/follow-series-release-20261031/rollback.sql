-- REVIEW ARTIFACT ONLY. Not a migration and never auto-applied.
-- Restore the previous topic, alias, subject, and publish definitions.
-- Restore only if every candidate postimage still matches.
-- Does not delete preferences/history/receipts or undo already delivered notifications.
begin;
do $guard$
begin
  if md5(pg_get_functiondef('public.canonical_follow_topic(text)'::regprocedure)) <> '4f4ad2e07294e6c63f6b6cf5c6814fe8' then
    raise exception 'Follow rollback base changed: canonical_follow_topic; refuse overwrite';
  end if;
  if md5(pg_get_functiondef('public.follow_topic_aliases(text)'::regprocedure)) <> 'd2049e271118cc2b5a7aae26e51231dd' then
    raise exception 'Follow rollback base changed: follow_topic_aliases; refuse overwrite';
  end if;
  if md5(pg_get_functiondef('public.canonical_follow_subject(text,text)'::regprocedure)) <> '9bc0e9e50cfba5607d45f7ce6cd0ff13' then
    raise exception 'Follow rollback base changed: canonical_follow_subject; refuse overwrite';
  end if;
  if md5(pg_get_functiondef('public.notify_on_post_publish()'::regprocedure)) <> 'da599dab0bf27545fc81578dab03ff04' then
    raise exception 'Follow rollback base changed: notify_on_post_publish; refuse overwrite';
  end if;
  if md5(pg_get_functiondef('public.post_content_series_keys_v1(text[],text[],text,bigint)'::regprocedure)) <> '4ae96c11953165fdef211d091e3da269' then
    raise exception 'Follow rollback base changed: post_content_series_keys_v1; refuse overwrite';
  end if;
  if not exists(select 1 from pg_trigger where tgrelid='public.posts'::regclass and tgname='trg_posts_notify' and pg_get_triggerdef(oid)='CREATE TRIGGER trg_posts_notify AFTER INSERT OR UPDATE OF tags ON public.posts FOR EACH ROW EXECUTE FUNCTION notify_on_post_publish()') then
    raise exception 'Follow rollback base changed: post trigger; refuse overwrite';
  end if;
end
$guard$;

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
    return 'cat:' || v_label;
  end if;

  return v_topic;
end
$function$;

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
        'category:' || v_straight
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
$function$;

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

CREATE OR REPLACE FUNCTION public.notify_on_post_publish()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare c text;
begin
  if coalesce(NEW.date, now()) < now() - interval '2 hours' then return NEW; end if;
  if NEW.categories is not null and array_length(NEW.categories,1) is not null then
    foreach c in array NEW.categories loop
      if c is not null and btrim(c) <> '' then
        perform public.dispatch('category', c, 'post_new', NEW.id::text,
          'פוסט חדש ב' || c, NEW.title, '/' || NEW.slug);
      end if;
    end loop;
  end if;
  if NEW.author is not null and btrim(NEW.author) <> '' and NEW.author <> 'המערכת' then
    perform public.dispatch('author', NEW.author, 'post_new', NEW.id::text,
      'פוסט חדש מאת ' || NEW.author, NEW.title, '/' || NEW.slug);
  end if;
  return NEW;
end $function$;

drop trigger trg_posts_notify on public.posts;
create trigger trg_posts_notify after insert on public.posts
for each row execute function public.notify_on_post_publish();
drop function public.post_content_series_keys_v1(text[],text[],text,bigint);
commit;
