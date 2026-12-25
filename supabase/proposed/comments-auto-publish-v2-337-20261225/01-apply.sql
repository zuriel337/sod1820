-- "תגובות יאושרו אוטומטית, רק מחקרים או דברים לעץ מצריכים אישור" (ZURIEL 25.12.2026, 337).
-- One function changes: public.community_trust_gate_v1, the existing gate that decides whether a signed-in account's comment is published or held.
--   1. The rule that held every comment of an account created after 7.12.2026 (new_account_owner_review, journal 16149af1) is removed.
--   2. In its place, a comment that repeats in nearly the same words a comment the staff hid, or one that still waits, in the last 90 days waits too (resembles_hidden).
--      Words are compared after the existing normalisation (community_text_norm_v1), by trigram similarity of 0.4 and above, from 8 letters up. Self-deleted comments do not count.
--      It covers new comments and edits, of every account an admin has not verified. The comment is held, never deleted.
--   3. A trusted account that lengthens its own comment is no longer held (edit_growth stays for the others).
-- Unchanged: research contributions (every kind that is not a comment) still wait for a decision; links, one text spread over several places, bursts, low-diversity text and
-- very long text of an account that is not trusted yet are still held; rate limits, duplicates, suspension and review state are as they were. No table, permission or data is touched.
-- The guard refuses to run on any other version of the function.
DO $patch$
DECLARE
  d text := pg_get_functiondef('public.community_trust_gate_v1(uuid,text,uuid,text,uuid,boolean)'::regprocedure);
  a text := $old$
  -- Owner moderation: newly created accounts require manual account verification before automatic publication.
  if not v_ver then
    select created_at into v_created from public.users where id = p_uid;
    if v_created is null or v_created >= timestamptz '2026-12-07 21:50:00+00' then
      v_reasons := array_append(v_reasons, 'new_account_owner_review');
    end if;
  end if;$old$;
  b text := $old$if p_action = 'edit' and not v_ver and v_len >$old$;
  n text := $new$
  -- 337 (ZURIEL 25.12.2026): comments publish at once; one that repeats, in nearly the same words, a comment the staff hid or one that still waits (90 days) waits too.
  if not v_ver and char_length(v_norm) between 8 and 600 and exists (select 1 from public.research_contributions r
      where r.intent = 'תגובה' and r.status in ('hidden','pending') and r.deleted_at is null and r.thread_hidden_at is null and r.id is distinct from p_contribution
        and r.created_at > now() - interval '90 days' and char_length(r.body) between 8 and 1200 and public.similarity(public.community_text_norm_v1(r.body), v_norm) >= 0.4) then
    v_reasons := array_append(v_reasons, 'resembles_hidden'::text);
  end if;$new$;
BEGIN
  IF md5(d) <> 'd6d3edafc1eda5efd0c97e13f46bb1d5' THEN RAISE EXCEPTION 'community trust gate changed'; END IF;
  IF length(d) - length(replace(d, a, '')) <> length(a) OR length(d) - length(replace(d, b, '')) <> length(b) THEN RAISE EXCEPTION 'anchor mismatch'; END IF;
  EXECUTE replace(replace(d, a, n), b, $new$if p_action = 'edit' and s.state <> 'trusted' and not v_ver and v_len >$new$);
  IF md5(pg_get_functiondef('public.community_trust_gate_v1(uuid,text,uuid,text,uuid,boolean)'::regprocedure)) <> 'b2fea481512804a38de74f5398f6b6ee' THEN RAISE EXCEPTION 'unexpected result'; END IF;
END $patch$;
