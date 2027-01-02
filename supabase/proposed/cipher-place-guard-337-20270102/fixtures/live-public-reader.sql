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
$function$
