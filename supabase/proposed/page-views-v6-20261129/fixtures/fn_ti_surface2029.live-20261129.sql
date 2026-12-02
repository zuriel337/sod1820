CREATE OR REPLACE FUNCTION public.fn_ti_surface2029(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
 select case
 when p in ('/','/2029') then 'home'
 when p ~ '^/(2029/)?(now|global-now)' then 'now'
 when p ~ '^/(2029/)?(world|topic)' then 'world'
 when p ~ '^/(2029/)?(calculator-pro|gematria-pro)' then 'calculator_advanced'
 when p='/community/calculator' then 'calculator_community'
 when p ~ '^/(2029/)?(gematria|calculator)' then 'calculator'
 when p ~ '^/(2029/)?codes' then 'cipher'
 when p ~ '^/(2029/)?(els|tzofen|code)' then 'els'
 when p ~ '^/(2029/)?(cipher|ciphers)' then 'cipher'
 when p ~ '^/(2029/)?number' then 'number'
 when p ~ '^/(2029/)?(post|tag|category)' then 'posts'
 when p ~ '^/(2029/)?book' then 'books'
 when p ~ '^/(2029/)?(video|media|or-geula)' then 'videos'
 when p ~ '^/(2029/)?community' then 'community'
 when p ~ '^/(2029/)?(members|researcher|forum)(/|$)' then 'community'
 when p ~ '^/(2029/)?(journey|life-journey)(/|$)' then 'journey'
 when p ~ '^/(2029/)?heichal' then 'heichal'
 when p ~ '^/(2029/)?me(/|$)' then 'personal'
 when p ~ '^/(2029/)?raziel' then 'raziel'
 else 'other' end
$function$
