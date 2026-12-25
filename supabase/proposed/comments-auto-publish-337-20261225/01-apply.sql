-- "תגובות יאושרו אוטומטית, רק מחקרים או דברים לעץ מצריכים אישור" (ZURIEL 25.12.2026, 337).
-- One function changes: public.community_trust_gate_v1, the existing gate that decides whether a signed-in account's comment is published or held.
--   1. The rule that held every comment of an account created after 7.12.2026 (new_account_owner_review, journal 16149af1) is removed.
--   2. A trusted account that lengthens its own comment is no longer held (edit_growth stays for the others).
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
BEGIN
  IF md5(d) <> 'd6d3edafc1eda5efd0c97e13f46bb1d5' THEN RAISE EXCEPTION 'community trust gate changed'; END IF;
  IF length(d) - length(replace(d, a, '')) <> length(a) OR length(d) - length(replace(d, b, '')) <> length(b) THEN RAISE EXCEPTION 'anchor mismatch'; END IF;
  EXECUTE replace(replace(d, a, ''), b, $new$if p_action = 'edit' and s.state <> 'trusted' and not v_ver and v_len >$new$);
  IF md5(pg_get_functiondef('public.community_trust_gate_v1(uuid,text,uuid,text,uuid,boolean)'::regprocedure)) <> '333555210e471ec38959d02b236843fa' THEN RAISE EXCEPTION 'unexpected result'; END IF;
END $patch$;
