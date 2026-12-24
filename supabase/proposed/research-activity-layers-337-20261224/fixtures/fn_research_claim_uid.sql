CREATE OR REPLACE FUNCTION public.fn_research_claim_uid(p_statement text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'public'
AS $function$
  select regexp_replace(
           translate(lower(coalesce(p_statement, '')),
                     '־–—‒‑"''״׳`‚„“”‘’',
                     '-----'),
           '\s+', '', 'g');
$function$
