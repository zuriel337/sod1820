-- REVIEW ONLY, NOT APPLIED. 337 · «כאן · קהילה אחת לכל האתר» (ZURIEL 25.12.2026; approval journal 5a1a5e0b-e5d8-4d2e-9153-fa3b2b12f964, preparation only).
-- Task HERE_ONE_COMMUNITY_337_20261225. Server guard for contributions written INTO A PLACE of the site (a number, a post, a topic, a book, a journey).
-- SUPERSEDES supabase/proposed/one-comment-places-337-20261224/01-place-comment-guard.sql, which was never applied: apply THIS file instead of it, never both (a precondition stops the second).
--
-- Why a row guard and not only the transport worker: public.add_contribution (live md5 8657d4a45fea813be9f993c7b1ce39c4) is SECURITY DEFINER and takes ANY p_target_type / p_target_id,
-- and the REST endpoint is reachable from a browser past the public-reading worker. research_contributions has no INSERT grant or policy for anon/authenticated, so add_contribution (and the other
-- definer writers) are the only doors; a BEFORE INSERT trigger covers all of them at once. It fires after the existing trg_00_* triggers (alphabetical), so it sees the final row.
--
-- Enforced for a NEW row whose origin is a community origin ('community_2029', 'openweb') and whose target_type is a place type:
--   1. the writer is a registered, non-anonymous account (a guest keeps a local draft; nothing is stored for a guest on a place);
--   2. intent is one of six: תגובה, תצפית (shown as «רמז»), חידוש («תובנה»), מקור («תיעוד» or a picture), קשר, גימטריה. add_contribution accepts ten; the other four are not offered into a place;
--   3. title is always null; the body is not empty;
--   4. gematria_claim exists ONLY for גימטריה and is exactly {value, claim, method}: value a whole number from 1 up, claim 1..300 characters, method an ACTIVE key of public.gematria_methods;
--   5. image_url exists ONLY for מקור and is a public object of this project's Storage in the WRITER'S OWN folder gallery/community/<auth.uid()>/<uuid>.<jpg|jpeg|png|webp|gif>
--      (the same folder rule the storage policy gives an upload: a member cannot point at somebody else's file or at another host);
--   6. the place is PUBLIC, decided by community_place_public_v2 below, FAIL-CLOSED: a type with no resolver returns false;
--   7. an answer (parent_id) is always a plain תגובה and stays inside its place: the parent must have the same target_type and target_id.
-- Every kind except תגובה is stored PENDING by add_contribution (unchanged) and reaches the room only after approval; this guard does not change status.
-- It does NOT touch: existing rows, rows of other origins (the legacy 'number' rows of zuriel_manual / auto-core), target home/community (the Community chat), a reply written from the Community
-- (stored with home/community), likes, anchors, or add_contribution itself. Nothing is granted to anon or authenticated. One transaction: a failed precondition changes nothing.
--
-- Resolvers (each is the owner's canonical public reader, read at write time):
--   post    the boundary the public post readers and the worker use: not a draft, not the forum (as in the superseded file).
--   number  public.is_number_indexable(int): the number page opens only when it holds material (sitemap_numbers, Open Index Law §4). ~54 ms per call, once per write.
--   topic   public.topic_cards_public (approved, not marked do-not-publish), by slug.
--   book    CLOSED: books are a code registry (src/components/books2029), there is no database reader to bind. It opens with a reader, in a later separately approved migration.
--   journey CLOSED: the journeys package (14א) binds its own "public and the station exists" reader later.
BEGIN;
do $guard$
begin
  if to_regclass('public.research_contributions') is null then raise exception 'PLACE_GUARD precondition: research_contributions missing; nothing changed'; end if;
  if to_regclass('public.gematria_methods') is null or to_regclass('public.topic_cards_public') is null or to_regclass('public.posts') is null then
    raise exception 'PLACE_GUARD precondition: gematria_methods, topic_cards_public or posts missing; nothing changed'; end if;
  if to_regprocedure('public.is_number_indexable(integer)') is null then raise exception 'PLACE_GUARD precondition: is_number_indexable(integer) missing; nothing changed'; end if;
  if to_regprocedure('public.community_place_public_v1(text,text)') is not null
     or exists (select 1 from pg_trigger where tgrelid = 'public.research_contributions'::regclass and tgname = 'trg_01_rc_place_guard_v1') then
    raise exception 'PLACE_GUARD precondition: the superseded 01-place-comment-guard (v1) is applied; roll it back first; nothing changed'; end if;
  if to_regprocedure('public.community_place_public_v2(text,text)') is not null
     or exists (select 1 from pg_trigger where tgrelid = 'public.research_contributions'::regclass and tgname = 'trg_01_rc_place_guard_v2') then
    raise exception 'PLACE_GUARD precondition: this guard is already applied; nothing changed'; end if;
  if md5(pg_get_functiondef('public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text)'::regprocedure)) <> '8657d4a45fea813be9f993c7b1ce39c4' then
    raise exception 'PLACE_GUARD precondition: add_contribution is not the reviewed body; nothing changed'; end if;
end $guard$;

CREATE FUNCTION public.community_place_public_v2(p_type text, p_id text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
  select case p_type
    when 'post' then case when p_id ~ '^[1-9][0-9]{0,9}$' then exists (
      select 1 from public.posts p where p.id::text = p_id and (p.tags is null or not (p.tags && array['טיוטה','פורום']::text[]))) else false end
    when 'number' then case when p_id ~ '^[1-9][0-9]{0,6}$' then public.is_number_indexable(p_id::integer) else false end
    when 'topic' then exists (select 1 from public.topic_cards_public t where t.slug = p_id)
    else false          -- book, journey: no reader bound yet, so closed
  end
$function$;
REVOKE ALL ON FUNCTION public.community_place_public_v2(text, text) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.rc_place_contribution_guard_v2()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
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
$function$;
REVOKE ALL ON FUNCTION public.rc_place_contribution_guard_v2() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_01_rc_place_guard_v2 BEFORE INSERT ON public.research_contributions FOR EACH ROW EXECUTE FUNCTION public.rc_place_contribution_guard_v2();
COMMIT;
