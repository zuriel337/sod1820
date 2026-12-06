-- CANDIDATE — NOT APPLIED. Needs ZURIEL's exact approval (CLAUDE.md §0.4: DB/SQL/migrations; deploy_on_request v4 §1).
-- Scope: stage A of the owner-chat approval bridge. Allowlist = word_review.approve / word_review.reject ONLY.
-- EXTEND_EXISTING: reuses decision_ledger (terminal outcomes: executed / rejected, both inside its current status vocabulary),
-- word_review_queue and the existing approval logic of resolve_word_review. No new table, no change to rd_is_admin, RLS, or any policy.
begin;

-- 1) The approval logic of resolve_word_review moves unchanged into a core that takes the actor as a parameter.
--    The public function keeps its exact behaviour: admin check by auth.uid(), then the core with auth.uid().
create or replace function public.resolve_word_review_core(p_id uuid, p_action text, p_edit text, p_actor text)
 returns text language plpgsql security definer set search_path to 'public'
as $function$
declare
  v record; v_phrase text; v_add_result text; v_word_id uuid; v_engine_verified boolean; v_actor text := p_actor;
begin
  SELECT * INTO v FROM public.word_review_queue WHERE id = p_id;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;
  v_phrase := btrim(coalesce(nullif(p_edit,''), v.extracted));
  IF p_action IN ('approve','edit') THEN
    v_add_result := public.wa_add_word(v_phrase, coalesce(v.source,'review'), null);
    IF v_add_result = 'possible_variant_queued' THEN
      UPDATE public.word_review_queue SET status='merged', extracted=v_phrase, decided_by=v_actor, decided_at=now(), updated_at=now() WHERE id=p_id;
      RETURN 'possible_variant_redirected:' || v_phrase;
    END IF;
    SELECT (public.fn_resolve_word_identity(v_phrase)->>'word_id')::uuid INTO v_word_id;
    IF v_word_id IS NOT NULL THEN
      v_engine_verified := public.fn_verify_gematria_word_engine(v_word_id);
      UPDATE public.gematria_words SET visibility_reason = 'approved_by_admin', visibility_changed_at = now() WHERE id = v_word_id;
    END IF;
    UPDATE public.word_review_queue SET status='approved', extracted=v_phrase, decided_by=v_actor, decided_at=now(), updated_at=now() WHERE id=p_id;
    RETURN 'approved:' || coalesce(v_add_result,'unknown') ||
           CASE WHEN v_word_id IS NOT NULL THEN ':engine_verified=' || coalesce(v_engine_verified,false)::text ELSE ':engine_verified=false' END;
  ELSIF p_action = 'reject' THEN
    UPDATE public.word_review_queue SET status='rejected', decided_by=v_actor, decided_at=now() WHERE id=p_id; RETURN 'rejected';
  ELSIF p_action IN ('block','hide') THEN
    UPDATE public.word_review_queue SET status='blocked', decided_by=v_actor, decided_at=now() WHERE id=p_id; RETURN 'blocked';
  ELSIF p_action = 'merge' THEN
    UPDATE public.word_review_queue SET status='merged', decided_by=v_actor, decided_at=now() WHERE id=p_id; RETURN 'merged';
  ELSIF p_action = 'delete' THEN
    DELETE FROM public.word_review_queue WHERE id=p_id; RETURN 'deleted';
  END IF;
  RETURN 'noop';
END;
$function$;

create or replace function public.resolve_word_review(p_id uuid, p_action text, p_edit text default null::text, p_by text default 'admin'::text)
 returns text language plpgsql security definer set search_path to 'public'
as $function$
begin
  if not public.rd_is_admin() then raise exception 'admin only'; end if;
  return public.resolve_word_review_core(p_id, p_action, p_edit, auth.uid()::text);
end;
$function$;

-- 2) One terminal outcome per ticket nonce (single use, replay and revoke/execute races decided by the index).
create unique index if not exists decision_ledger_owner_chat_nonce_uq
  on public.decision_ledger ((evidence->>'nonce')) where decision_type = 'owner_chat_approval';

-- 3) Server-derived view of the object (the owner is shown THIS, never agent-written text) + state hash.
create or replace function public.owner_approval_state(p_subject uuid) returns jsonb
 language plpgsql stable security definer set search_path to 'public' as $function$
declare v public.word_review_queue%rowtype;
begin
  select * into v from public.word_review_queue where id = p_subject;
  if not found then return jsonb_build_object('found', false); end if;
  return jsonb_build_object('found', true, 'status', v.status,
    'hash', encode(sha256(convert_to(jsonb_build_object('id', v.id, 'extracted', v.extracted, 'status', v.status, 'updated_at', v.updated_at)::text, 'UTF8')), 'hex'),
    'summary', jsonb_build_object('phrase', v.extracted, 'kind', v.kind, 'source', v.source, 'vip_source', v.flags->>'vip_source', 'reason', v.reason, 'queued_at', v.created_at));
end $function$;

-- 4) Execute: one transaction, row lock, every check server-side, then the existing approval logic.
create or replace function public.owner_approval_execute(p_nonce text, p_action text, p_subject uuid, p_expected_hash text, p_expires_at timestamptz, p_statement text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  v public.word_review_queue%rowtype; v_state jsonb; v_prior text; v_recent int; v_sql_action text;
  v_before int; v_after int; v_res text; v_word record; v_readback jsonb; v_ledger uuid;
begin
  if p_action = 'word_review.approve' then v_sql_action := 'approve';
  elsif p_action = 'word_review.reject' then v_sql_action := 'reject';
  else return jsonb_build_object('status', 'unsupported_action'); end if;
  if p_nonce is null or length(p_nonce) < 16 then return jsonb_build_object('status', 'error', 'detail', 'bad_nonce'); end if;
  if p_expires_at is null or p_expires_at <= now() then return jsonb_build_object('status', 'expired'); end if;

  perform pg_advisory_xact_lock(hashtextextended('owner_approval_a2:' || p_subject::text, 1));
  select * into v from public.word_review_queue where id = p_subject for update;
  if not found then return jsonb_build_object('status', 'not_found'); end if;

  select status into v_prior from public.decision_ledger where decision_type = 'owner_chat_approval' and evidence->>'nonce' = p_nonce;
  if found then return jsonb_build_object('status', case when v_prior = 'executed' then 'replayed' else 'revoked' end); end if;

  select count(*) into v_recent from public.decision_ledger
   where decision_type = 'owner_chat_approval' and status = 'executed' and created_at > now() - interval '1 hour';
  if v_recent >= 20 then return jsonb_build_object('status', 'rate_limited'); end if;

  if v.status <> 'pending' then return jsonb_build_object('status', 'not_pending', 'current', v.status); end if;
  v_state := public.owner_approval_state(p_subject);
  if v_state->>'hash' is distinct from p_expected_hash then return jsonb_build_object('status', 'state_changed'); end if;

  v_before := (public.one_tree_stats()->>'axis_words')::int;
  v_res := public.resolve_word_review_core(p_subject, v_sql_action, null, 'owner-chat:' || left(p_nonce, 8));
  v_after := (public.one_tree_stats()->>'axis_words')::int;
  select w.id, w.phrase, w.is_verified, w.visibility_reason into v_word from public.gematria_words w where w.id = (public.fn_resolve_word_identity(v.extracted)->>'word_id')::uuid;

  v_readback := jsonb_build_object('result', v_res, 'queue_status', (select status from public.word_review_queue where id = p_subject),
    'word_id', v_word.id, 'is_verified', v_word.is_verified, 'visibility_reason', v_word.visibility_reason,
    'axis_words_before', v_before, 'axis_words_after', v_after);

  insert into public.decision_ledger (decision_type, subject_type, subject_ref, candidate, domain, created_by_agent, evidence, human_decision, human_reason, decided_by, result_ref, provenance, status)
  values ('owner_chat_approval', 'word_review_queue', p_subject::text,
    jsonb_build_object('action', p_action, 'phrase', v.extracted, 'state_hash', p_expected_hash), 'word_approval', 'owner-approval-bridge',
    jsonb_build_object('nonce', p_nonce, 'expires_at', p_expires_at, 'owner_statement', left(coalesce(p_statement, ''), 500), 'statement_basis', 'unverified_chat_text', 'channel', 'chat_bridge'),
    case v_sql_action when 'approve' then 'approve' else 'reject' end, 'owner approval via chat bridge (approver key; text unverified)', 'owner-chat-bridge',
    v_readback, jsonb_build_object('bridge_version', 1, 'law', 'word_approval_required_law', 'stage', 'A'), 'executed')
  returning id into v_ledger;
  return jsonb_build_object('status', 'executed', 'ledger_id', v_ledger, 'readback', v_readback);
end $function$;

-- 5) Revoke before use (idempotent; an already executed ticket cannot be revoked).
create or replace function public.owner_approval_revoke(p_nonce text, p_action text, p_subject uuid, p_by text) returns jsonb
 language plpgsql security definer set search_path to 'public' as $function$
declare v_prior text;
begin
  if p_action not in ('word_review.approve', 'word_review.reject') then return jsonb_build_object('status', 'unsupported_action'); end if;
  if p_nonce is null or length(p_nonce) < 16 then return jsonb_build_object('status', 'error', 'detail', 'bad_nonce'); end if;
  perform pg_advisory_xact_lock(hashtextextended('owner_approval_a2:' || p_subject::text, 1));
  select status into v_prior from public.decision_ledger where decision_type = 'owner_chat_approval' and evidence->>'nonce' = p_nonce;
  if found then return jsonb_build_object('status', case when v_prior = 'executed' then 'already_executed' else 'revoked' end); end if;
  insert into public.decision_ledger (decision_type, subject_type, subject_ref, candidate, domain, created_by_agent, evidence, human_decision, human_reason, decided_by, provenance, status)
  values ('owner_chat_approval', 'word_review_queue', p_subject::text, jsonb_build_object('action', p_action), 'word_approval', 'owner-approval-bridge',
    jsonb_build_object('nonce', p_nonce, 'channel', 'chat_bridge'), 'reject', 'ticket revoked before use', 'owner-chat-bridge:' || coalesce(p_by, '?'),
    jsonb_build_object('bridge_version', 1), 'rejected');
  return jsonb_build_object('status', 'revoked');
end $function$;

create or replace function public.owner_approval_status(p_nonce text) returns jsonb
 language sql stable security definer set search_path to 'public' as $function$
  select coalesce((select jsonb_build_object('state', case when status = 'executed' then 'executed' else 'revoked' end, 'ledger_id', id, 'decided_at', created_at, 'result', result_ref)
                   from public.decision_ledger where decision_type = 'owner_chat_approval' and evidence->>'nonce' = p_nonce), jsonb_build_object('state', 'open'));
$function$;

-- 6) Containment: PUBLIC can execute almost every function in this schema by default, so every new function is closed explicitly.
revoke all on function public.resolve_word_review_core(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.owner_approval_state(uuid) from public, anon, authenticated;
revoke all on function public.owner_approval_execute(text, text, uuid, text, timestamptz, text) from public, anon, authenticated;
revoke all on function public.owner_approval_revoke(text, text, uuid, text) from public, anon, authenticated;
revoke all on function public.owner_approval_status(text) from public, anon, authenticated;
grant execute on function public.resolve_word_review_core(uuid, text, text, text) to service_role;
grant execute on function public.owner_approval_state(uuid) to service_role;
grant execute on function public.owner_approval_execute(text, text, uuid, text, timestamptz, text) to service_role;
grant execute on function public.owner_approval_revoke(text, text, uuid, text) to service_role;
grant execute on function public.owner_approval_status(text) to service_role;

-- Post-conditions (read): functions exist and none is executable by anon/authenticated.
select p.proname, has_function_privilege('anon', p.oid, 'execute') anon_exec, has_function_privilege('authenticated', p.oid, 'execute') auth_exec
  from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in ('resolve_word_review_core','owner_approval_state','owner_approval_execute','owner_approval_revoke','owner_approval_status');
commit;
