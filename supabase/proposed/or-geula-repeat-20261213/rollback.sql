-- Roll back the Edge function first. Keep durable claims and their uniqueness for retries.
-- Never delete or rewrite storage, publications or evidence as part of a code rollback.
begin;
do $guard$
begin
  if (select md5(prosrc) from pg_proc where oid='public.hide_or_geula_1600_repeat_v1()'::regprocedure)
       is distinct from 'c6950e54e30a683f3aef7b05ed4b1cf4' then raise exception 'Repeat policy changed since apply'; end if;
end $guard$;
CREATE OR REPLACE FUNCTION public.hide_or_geula_1600_repeat_v1()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare object_path text; storage_bucket text; prefix constant text := 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/';
begin
 if new.id='b2deda9c-ecc9-47cd-be6f-0701d42c39c0'::uuid or not starts_with(coalesce(new.image_url,''),prefix) then return new; end if;
 object_path := split_part(substr(new.image_url,length(prefix)+1),'?',1);
 storage_bucket := split_part(object_path,'/',1);
 if storage_bucket in ('media','gallery') and exists(select 1 from storage.objects o where o.bucket_id=storage_bucket and o.name=substr(object_path,length(storage_bucket)+2) and o.metadata->>'size'='310510' and trim(both '"' from o.metadata->>'eTag')='bad520357da6e47d2863b857ba319190') then new.status := 'hidden'; end if;
 return new;
end $function$;
commit;
