-- REVIEW ONLY, NOT APPLIED. 337 · פרטיות הקריאה הישירה של תגובות הצופן (ZURIEL 2.1.2027: "בדוק גם את פרטיות הקריאה הישירה דרך המסד"). Separate from PROPOSAL.sql: it only RESTRICTS reading,
-- so it can be approved and applied first, alone, and it does not depend on the write guard. A policy change needs ZURIEL's separate, exact approval (§0.4).
--
-- The finding (read-only, 2.1.2027): policy rc_public_read on public.research_contributions is  (status = 'approved') OR (author_user_id = auth.uid())  for role public, and anon has SELECT.
-- So ANY approved row is readable straight from the REST endpoint, whatever the UI shows. Measured as anon in a rolled-back transaction: 6 approved rows of target_type 'els'; 3 belong to two ciphers with
-- status 'draft' that are self_published and visibility 'public' (so the cipher itself is readable by a guest under the existing els_records policy public_read_self_published_els: today this is NOT an exposure of
-- private content). The design rule is stricter: the room follows the library rule (published AND public, as readPublicCipherTarget), so those 3 comments stay out of the room until the cipher is published.
-- What the policy adds is the guarantee for the future: a cipher that becomes private or hidden (or is unpublished) must not leave its comments readable straight from the database.
--
-- The change: for rows whose target_type is 'els', reading requires the cipher to be published and public NOW, judged at read time by one small function (no data is changed, nothing is deleted,
-- the history stays; republishing the cipher shows the comments again). The cipher is matched by id (new comments) or by slug (the 6 old comments, which carry a slug, not a UUID).
-- Unchanged: every other target type (CASE short-circuits, so the 42k other rows do not call the function), the author still reads their own rows, the admin policy is a separate policy and untouched.
-- Fails closed: if the live policy text is not exactly the reviewed one the script stops and changes nothing (one transaction). Running it twice is a no-op. Rollback: ROLLBACK-read-privacy.sql.
-- NOT covered here, on purpose (decision for ZURIEL): the SECURITY DEFINER readers community_search / message_context / replies_page / thread_updates / reply_counts admit origin community_2029
-- with no target filter and bypass this policy; they honour thread_hidden_at / deleted_at only. See the report.
BEGIN;
do $rp$
declare q text;
begin
  select qual into q from pg_policies where schemaname = 'public' and tablename = 'research_contributions' and policyname = 'rc_public_read' and cmd = 'SELECT';
  if q like '%community_cipher_public_v1%' then raise notice 'CIPHER_READ_337 already applied; nothing changed'; return; end if;
  if q is distinct from $a$((status = 'approved'::text) OR (author_user_id = auth.uid()))$a$ then
    raise exception 'CIPHER_READ_337 precondition: rc_public_read differs from the reviewed policy; nothing changed';
  end if;
  create or replace function public.community_cipher_public_v1(p_id text) returns boolean
    language sql stable set search_path to 'public', 'pg_temp'
    as $f$ select exists (select 1 from public.els_records e where (e.id::text = lower(p_id) or e.slug = p_id) and e.status = 'published' and e.visibility = 'public') $f$;
  alter policy rc_public_read on public.research_contributions
    using ((status = 'approved' and case when target_type = 'els' then public.community_cipher_public_v1(target_id) else true end) or author_user_id = auth.uid());
end
$rp$;
COMMIT;
