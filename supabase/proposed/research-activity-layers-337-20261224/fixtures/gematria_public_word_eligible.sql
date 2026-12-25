CREATE OR REPLACE FUNCTION public.gematria_public_word_eligible(p_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
 select exists(select 1 from public.gematria_words g where g.id=p_id
   and g.is_verified is true and g.is_published is true
   and coalesce(g.is_encrypted,false)=false and coalesce(g.visibility_tier,0)>=0
   and not exists(select 1 from public.gematria_blocklist b where position(b.pattern in g.phrase)>0))
$function$
