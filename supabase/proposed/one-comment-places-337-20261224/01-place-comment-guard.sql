-- REVIEW ONLY, NOT APPLIED. 337 · one comment system for the whole palace (ZURIEL 24.12.2026), server guard for comments written INTO A PLACE of the site
-- (a number, a post, a topic, a book, a journey or one of its stations). Task COMMUNITY_ONE_COMMENTS_337_20261224. Packages 12, 14, 18.
--
-- Why a row guard and not only the transport worker: public.add_contribution (live md5 8657d4a45fea813be9f993c7b1ce39c4) is SECURITY DEFINER and takes ANY p_target_type / p_target_id
-- with no check, and the Supabase REST endpoint is reachable straight from a browser, past the public-reading worker. research_contributions has no INSERT grant or policy for
-- anon/authenticated, so add_contribution (and the other definer writers) are the only doors; a BEFORE INSERT trigger covers all of them at once and cannot be bypassed from the client.
--
-- What it enforces, for a NEW row whose origin is a community origin ('community_2029', 'openweb') and whose target_type is a place type:
--   1. the writer is a registered, non-anonymous account (a guest keeps a local draft; nothing is stored for a guest on a place);
--   2. intent is 'תגובה' only (no gematria claim, title, image: those are other doors);
--   3. the place is PUBLIC, decided by community_place_public_v1 below, FAIL-CLOSED: a type with no resolver bound returns false;
--   4. a reply keeps the thread inside its place: parent_id must belong to the same target_type and target_id.
-- It does NOT touch: existing rows, rows of other origins (the 251 legacy 'number' rows of zuriel_manual / auto-core stay as they are), target home/community (the Community chat), a reply
-- written from the Community (stored with home/community: it reaches the place through its thread, not by changing target), likes, anchors, or add_contribution itself.
-- Nothing is granted to anon or authenticated. One transaction: a failed precondition changes nothing.
--
-- Resolvers bound today: post (the same boundary the public post readers and the transport worker use: not a draft, not the forum).
-- number, topic, book, journey: NOT bound (return false). Each package binds its own canonical "this place is public" reader in a later, separately approved migration:
--   number  -> the number page opens only when it holds material (world / numbers owner);  book -> the books package;  topic -> topic registry;  journey -> 14א journeys (public + station exists).
-- Until then the guard refuses every write into those types, which is the intended default.
BEGIN;
do $guard$
begin
  if to_regclass('public.research_contributions') is null then raise exception 'PLACE_GUARD precondition: research_contributions missing; nothing changed'; end if;
  if to_regprocedure('public.community_place_public_v1(text,text)') is not null then raise exception 'PLACE_GUARD precondition: resolver already exists; nothing changed'; end if;
  if exists (select 1 from pg_trigger where tgrelid = 'public.research_contributions'::regclass and tgname = 'trg_01_rc_place_guard_v1') then raise exception 'PLACE_GUARD precondition: trigger already exists; nothing changed'; end if;
  if md5(pg_get_functiondef('public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text)'::regprocedure)) <> '8657d4a45fea813be9f993c7b1ce39c4' then
    raise exception 'PLACE_GUARD precondition: add_contribution is not the reviewed body; nothing changed'; end if;
end $guard$;

CREATE FUNCTION public.community_place_public_v1(p_type text, p_id text)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
  select case p_type
    when 'post' then p_id ~ '^[1-9][0-9]{0,9}$' and exists (
      select 1 from public.posts p where p.id::text = p_id and (p.tags is null or not (p.tags && array['טיוטה','פורום']::text[])))
    else false          -- number / topic / book / journey: no resolver bound yet, so closed
  end
$function$;
REVOKE ALL ON FUNCTION public.community_place_public_v1(text, text) FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.rc_place_comment_guard_v1()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_parent record;
begin
  if NEW.origin not in ('community_2029', 'openweb') or NEW.target_type not in ('number', 'post', 'topic', 'book', 'journey') then return NEW; end if;
  if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous', 'false') = 'true' then raise exception 'community_account_required'; end if;
  if NEW.intent is distinct from 'תגובה' or NEW.title is not null or NEW.gematria_claim is not null or NEW.image_url is not null then raise exception 'place_comment_shape'; end if;
  if NEW.target_id is null or not public.community_place_public_v1(NEW.target_type, NEW.target_id) then raise exception 'place_not_public'; end if;
  if NEW.parent_id is not null then
    select r.target_type, r.target_id into v_parent from public.research_contributions r where r.id = NEW.parent_id;
    if not found or v_parent.target_type is distinct from NEW.target_type or v_parent.target_id is distinct from NEW.target_id then raise exception 'place_wrong_thread'; end if;
  end if;
  return NEW;
end;
$function$;
REVOKE ALL ON FUNCTION public.rc_place_comment_guard_v1() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_01_rc_place_guard_v1 BEFORE INSERT ON public.research_contributions FOR EACH ROW EXECUTE FUNCTION public.rc_place_comment_guard_v1();
COMMIT;
