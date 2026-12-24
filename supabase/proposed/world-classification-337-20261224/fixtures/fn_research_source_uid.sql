CREATE OR REPLACE FUNCTION public.fn_research_source_uid(p_source_ref text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'public'
AS $function$
  select lower(btrim(regexp_replace(coalesce(p_source_ref, ''), '#(batch|a)[0-9]+$', '')));
$function$
