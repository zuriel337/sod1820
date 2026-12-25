-- Restores public.community_trust_gate_v1 exactly as it was before 01-apply.sql: comments of accounts created after 7.12.2026 wait for a decision again.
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
BEGIN
  IF md5(d) <> '333555210e471ec38959d02b236843fa' THEN RAISE EXCEPTION 'community trust gate changed'; END IF;
  IF length(d) - length(replace(d, anchor, '')) <> length(anchor) OR length(d) - length(replace(d, b, '')) <> length(b) THEN RAISE EXCEPTION 'anchor mismatch'; END IF;
  EXECUTE replace(replace(d, anchor, anchor || a), b, $new$if p_action = 'edit' and not v_ver and v_len >$new$);
  IF md5(pg_get_functiondef('public.community_trust_gate_v1(uuid,text,uuid,text,uuid,boolean)'::regprocedure)) <> 'd6d3edafc1eda5efd0c97e13f46bb1d5' THEN RAISE EXCEPTION 'unexpected result'; END IF;
END $patch$;
