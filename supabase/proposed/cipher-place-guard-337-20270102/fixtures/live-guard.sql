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
$function$
