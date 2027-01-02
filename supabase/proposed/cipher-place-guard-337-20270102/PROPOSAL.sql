-- REVIEW ONLY, NOT APPLIED. 337 · «הצופן כמקום כתיבה בחדר התגובות האחד» (plan #cipher-first-tasks, coordination 2.1.2027; task CIPHER_COMMENT_PLACE_337_20270102).
-- Needs ZURIEL's separate, exact approval (§0.4). Until then nothing is applied and the client keeps writing closed (PLACE_RULES.cipher.write = false).
--
-- What it does, and nothing else: extends the two LIVE functions of the place guard so that a plain comment may be written into a PUBLISHED, PUBLIC saved cipher:
--   rc_place_contribution_guard_v2()  live md5 0d6fb20904fc3a51903b61f256f73307  (read 2.1.2027)  target_type 'els' joins the guarded place types, and for 'els' the
--                                     intent must be 'תגובה' (no hint, insight, source, connection or gematria into a cipher: one plain comment, one room);
--   community_place_public_v2(text,text) live md5 6bd429bebcb24d25134533271bf3ce54 (read 2.1.2027)  'els' is public when the id is a UUID of an els_records row with
--                                     status 'published' and visibility 'public' (the same two columns the public library reader and readPublicCipherTarget require).
--   community_feed_page(integer,integer,text) live md5 c0d5fc0564aee2f00ad6e7dc46462160 (read 2.1.2027)  'els' joins the two place-type lists, so a comment written INTO a cipher
--                                     stays in its own room and does not appear in the Community chat feed (exactly how number, post, topic, book and journey already behave).
--                                     Without this a new cipher comment would be listed in the public feed, and would stay there if the cipher later became private.
-- Everything else in the three functions is byte for byte unchanged, so the guard still requires a registered, non-anonymous account, a non-empty body, no title, no
-- image or gematria claim on a plain comment, and an answer inside its own place. Rows of origin 'els' (the 28 old cipher comments, 5 approved) are NOT touched: the
-- guard looks only at origin community_2029 / openweb. A private, draft or hidden cipher: place_not_public, so a guest, a member or a direct REST call all fail.
-- Fails closed: if either live body is not exactly the one above the script stops and changes nothing (one transaction). Running it twice is a no-op. Rollback: ROLLBACK.sql.
BEGIN;
do $cipher$
declare
  g text := pg_get_functiondef('public.rc_place_contribution_guard_v2()'::regprocedure);
  p text := pg_get_functiondef('public.community_place_public_v2(text,text)'::regprocedure);
  f text := pg_get_functiondef('public.community_feed_page(integer,integer,text)'::regprocedure);
  g2 text; p2 text; f2 text;
  uuid_re constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';
begin
  if position('CIPHER_PLACE_337' in g) > 0 and position('CIPHER_PLACE_337' in p) > 0 and position($q$'journey', 'els'$q$ in f) > 0 then
    raise notice 'CIPHER_PLACE_337 already applied; nothing changed'; return;
  end if;
  if md5(g) <> '0d6fb20904fc3a51903b61f256f73307' or md5(p) <> '6bd429bebcb24d25134533271bf3ce54' or md5(f) <> 'c0d5fc0564aee2f00ad6e7dc46462160' then
    raise exception 'CIPHER_PLACE_337 precondition: a live function differs from the reviewed body; nothing changed';
  end if;
  g2 := replace(g, $a$not in ('number', 'post', 'topic', 'book', 'journey') then return NEW;$a$,
                   $b$not in ('number', 'post', 'topic', 'book', 'journey', 'els') then return NEW;$b$);
  g2 := replace(g2, $a$  if NEW.title is not null or NEW.body is null$a$,
                    $b$  if NEW.target_type = 'els' and NEW.intent <> 'תגובה' then raise exception 'place_kind_not_allowed'; end if;  -- CIPHER_PLACE_337
  if NEW.title is not null or NEW.body is null$b$);
  p2 := replace(p, $a$    else false          -- book, journey$a$,
                   format($b$    when 'els' then exists (select 1 from public.els_records e where lower(p_id) ~ %L and e.id::text = lower(p_id) and e.status = 'published' and e.visibility = 'public')  -- CIPHER_PLACE_337
    else false          -- book, journey$b$, uuid_re));
  f2 := replace(f, $a$'number', 'post', 'topic', 'book', 'journey'$a$, $b$'number', 'post', 'topic', 'book', 'journey', 'els'$b$);
  if length(f2) - length(f) <> 2 * length($q$, 'els'$q$) then raise exception 'CIPHER_PLACE_337 feed replacement must touch exactly two lists; nothing changed'; end if;
  if g2 = g or p2 = p or position('''els''' in g2) = 0 or position('when ''els''' in p2) = 0 then
    raise exception 'CIPHER_PLACE_337 replacement did not apply; nothing changed';
  end if;
  execute g2; execute p2; execute f2;
end
$cipher$;
COMMIT;
