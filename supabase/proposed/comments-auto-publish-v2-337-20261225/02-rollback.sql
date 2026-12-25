-- Restores public.community_trust_gate_v1 exactly as it was before 01-apply.sql: comments of accounts created after 7.12.2026 wait for a decision again, and the comparison with hidden comments is gone.
DO $patch$
DECLARE
  d text := pg_get_functiondef('public.community_trust_gate_v1(uuid,text,uuid,text,uuid,boolean)'::regprocedure);
  anchor text := $old$  if not p_auto then return jsonb_build_object('decision', 'approve', 'reasons', to_jsonb(v_reasons)); end if;$old$;
  a text := $old$
  -- Owner moderation: newly created accounts require manual account verification before automatic publication.
  if not v_ver then
    select created_at into v_created from public.users where id = p_uid;
    if v_created is null or v_created >= timestamptz '2026-12-07 21:50:00+00' then
      v_reasons := array_append(v_reasons, 'new_account_owner_review');
    end if;
  end if;$old$;
  b text := $old$if p_action = 'edit' and s.state <> 'trusted' and not v_ver and v_len >$old$;
  n text := $new$
  -- 337 (ZURIEL 25.12.2026): comments publish at once; one that repeats, in nearly the same words, a comment the staff hid or one that still waits (90 days) waits too.
  if not v_ver and char_length(v_norm) between 8 and 600 and exists (select 1 from public.research_contributions r
      where r.intent = 'תגובה' and r.status in ('hidden','pending') and r.deleted_at is null and r.thread_hidden_at is null and r.id is distinct from p_contribution
        and r.created_at > now() - interval '90 days' and char_length(r.body) between 8 and 1200 and public.similarity(public.community_text_norm_v1(r.body), v_norm) >= 0.4) then
    v_reasons := array_append(v_reasons, 'resembles_hidden'::text);
  end if;$new$;
BEGIN
  IF md5(d) <> 'b2fea481512804a38de74f5398f6b6ee' THEN RAISE EXCEPTION 'community trust gate changed'; END IF;
  IF length(d) - length(replace(d, anchor, '')) <> length(anchor) OR length(d) - length(replace(d, b, '')) <> length(b) OR length(d) - length(replace(d, n, '')) <> length(n) THEN RAISE EXCEPTION 'anchor mismatch'; END IF;
  EXECUTE replace(replace(replace(d, n, ''), anchor, anchor || a), b, $new$if p_action = 'edit' and not v_ver and v_len >$new$);
  IF md5(pg_get_functiondef('public.community_trust_gate_v1(uuid,text,uuid,text,uuid,boolean)'::regprocedure)) <> 'd6d3edafc1eda5efd0c97e13f46bb1d5' THEN RAISE EXCEPTION 'unexpected result'; END IF;
END $patch$;
