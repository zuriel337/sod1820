-- CANDIDATE — NOT APPLIED. Separate approval from 01-apply.sql; requires 01-apply.sql first.
-- Stage A2 (ZURIEL 337, "end-to-end entry to the tree"): two more allowlisted actions through the SAME ticket/ledger mechanism.
--   word.publish_credit : credit + publication of ONE already-approved word (is_published, visibility_tier 3, source = contributor name).
--   relation.confirm    : ONE engine-recomputed relation (methods 'מסתתר' / 'מסתתר גדול') between two verified+published words.
-- Neither action decides anything the owner did not name in the signed ticket; every value is recomputed by the engine here.
begin;

-- Per-side method: `method` stays the key/semantic column (= method applied to side A) so set_relation_evidence, the unique key and every reader are unchanged.
-- a_method / b_method record the exact canonical method of each side; NULL (legacy rows) means a_method = method, b_method = 'רגיל'.
alter table public.relation_evidence add column if not exists a_method text, add column if not exists b_method text;

create or replace function public.owner_approval_state_a2(p_action text, p_subject uuid, p_prm jsonb) returns jsonb
 language plpgsql stable security definer set search_path to 'public' as $function$
declare
  w public.gematria_words%rowtype; c public.contributors%rowtype; q public.word_review_queue%rowtype;
  v_am text; v_bm text; v_calc2 int; v_exist_bm text; v_rev boolean; v_a text; v_b text; v_val int; v_aw uuid; v_bw uuid; v_calc int; v_exist text; v_subject uuid; v_reason text;
begin
  if p_action = 'word.publish_credit' then
    select * into w from public.gematria_words where id = p_subject;
    if not found then return jsonb_build_object('found', false, 'reason', 'word_not_found'); end if;
    select * into c from public.contributors where slug = p_prm->>'credit_slug';
    if not found or not c.active or c.merged_into is not null or coalesce(c.locked, false) or coalesce(c.dossier_settings->>'visibility', 'public') <> 'public' then
      return jsonb_build_object('found', false, 'reason', 'credit_contributor_not_public'); end if;
    select * into q from public.word_review_queue where extracted = w.phrase and status = 'approved' and flags->>'vip_source' = c.display_name limit 1;
    v_reason := case
      when not coalesce(w.is_verified, false) then 'not_verified'
      when coalesce(w.is_published, false) then 'already_published'
      when coalesce(w.is_encrypted, false) then 'encrypted'
      when exists (select 1 from public.gematria_integrity gi where gi.id = w.id) then 'integrity_issue'
      when exists (select 1 from public.gematria_blocklist b where position(b.pattern in w.phrase) > 0) then 'blocklisted'
      when coalesce(w.source, '') not in ('wa-vip', 'wa-group') then 'source_not_intake'
      when q.id is null then 'no_approved_queue_item_naming_this_credit'
      else null end;
    return jsonb_build_object('found', true, 'status', case when v_reason is null then 'pending' else 'not_eligible' end, 'reason', v_reason, 'subject', w.id,
      'hash', encode(sha256(convert_to(jsonb_build_object('w', w.id, 'phrase', w.phrase, 'ver', w.is_verified, 'pub', w.is_published, 'src', w.source, 'tier', w.visibility_tier, 'slug', c.slug, 'name', c.display_name, 'q', q.id, 'qs', q.status)::text, 'UTF8')), 'hex'),
      'summary', jsonb_build_object('action', p_action, 'phrase', w.phrase, 'regular_value', public.fn_ragil(w.phrase), 'credit_to', c.display_name, 'source_now', w.source, 'source_after', c.display_name, 'published_now', coalesce(w.is_published, false), 'visibility_tier_now', w.visibility_tier, 'visibility_tier_after', 3,
        'effect', 'public readers (verified + published + tier 3): number pages, search, home living stream, statistics counter'));
  elsif p_action = 'relation.confirm' then
    v_am := p_prm->>'a_method'; v_bm := p_prm->>'b_method'; v_a := p_prm->>'a'; v_b := p_prm->>'b'; v_val := (p_prm->>'value')::int;
    if v_a = v_b then return jsonb_build_object('found', false, 'reason', 'same_phrase'); end if;
    -- both methods must be approved+active in the canonical registry and executable/engine-verified
    -- canonical registry (gematria_methods is the single method identity source): both methods registered+active, executable and engine-verified
    if not (exists (select 1 from public.gematria_methods g where g.method_key = v_am and g.active) and public.fn_method_is_engine_verified(v_am) and public.fn_method_is_executable(v_am)
        and exists (select 1 from public.gematria_methods g where g.method_key = v_bm and g.active) and public.fn_method_is_engine_verified(v_bm) and public.fn_method_is_executable(v_bm)) then
      return jsonb_build_object('found', false, 'reason', 'method_not_canonical'); end if;
    v_subject := md5('relation|' || v_am || '|' || v_bm || '|' || v_a || '|' || v_b)::uuid;
    select id into v_aw from public.gematria_words where phrase = v_a and is_verified and coalesce(is_published, false) and not coalesce(is_encrypted, false) limit 1;
    select id into v_bw from public.gematria_words where phrase = v_b and is_verified and coalesce(is_published, false) and not coalesce(is_encrypted, false) limit 1;
    if v_aw is null or v_bw is null then return jsonb_build_object('found', false, 'reason', 'endpoint_not_verified_and_published', 'subject', v_subject); end if;
    v_calc := public.fn_method_value(v_am, v_a); v_calc2 := public.fn_method_value(v_bm, v_b);
    -- dedupe: same (method=a_method, a, b) is the table key; the reversed pair with the same methods is the same finding
    select status, b_method into v_exist, v_exist_bm from public.relation_evidence where method = v_am and a_phrase = v_a and b_phrase = v_b;
    v_rev := exists (select 1 from public.relation_evidence r where r.status <> 'rejected' and r.a_phrase = v_b and r.b_phrase = v_a and coalesce(r.method, '') = v_bm and coalesce(r.b_method, 'רגיל') = v_am);
    v_reason := case when v_calc is distinct from v_val then 'engine_mismatch_a' when v_calc2 is distinct from v_val then 'engine_mismatch_b'
      when v_exist = 'confirmed' then 'already_confirmed' when v_exist = 'rejected' then 'previously_rejected'
      when v_exist is not null and coalesce(v_exist_bm, 'רגיל') <> v_bm then 'pair_exists_with_other_b_method'
      when v_rev then 'reverse_pair_exists' else null end;
    return jsonb_build_object('found', true, 'status', case when v_reason is null then 'pending' else 'not_eligible' end, 'reason', v_reason, 'subject', v_subject,
      'hash', encode(sha256(convert_to(jsonb_build_object('am', v_am, 'bm', v_bm, 'a', v_a, 'b', v_b, 'v', v_val, 'aw', v_aw, 'bw', v_bw, 'ex', v_exist, 'rev', v_rev)::text, 'UTF8')), 'hex'),
      'summary', jsonb_build_object('action', p_action, 'a', v_a, 'a_method', v_am, 'a_engine_value', v_calc, 'b', v_b, 'b_method', v_bm, 'b_engine_value', v_calc2, 'value', v_val, 'existing_status', v_exist, 'same_pair_other_method_rows', (select count(*) from public.relation_evidence r where r.a_phrase = v_a and r.b_phrase = v_b and r.status <> 'rejected'),
        'anchor_number_page', v_val, 'effect', 'one confirmed finding (relation_evidence): findings_total +1; appears on the number page of the value (fn_number_dossier evidence) and atlas readers'));
  end if;
  return jsonb_build_object('found', false, 'reason', 'unsupported_action');
end $function$;

create or replace function public.owner_approval_execute_a2(p_nonce text, p_action text, p_subject uuid, p_prm jsonb, p_expected_hash text, p_expires_at timestamptz, p_statement text)
 returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare
  v_state jsonb; v_prior text; v_recent int; v_before int; v_after int; v_readback jsonb; v_ledger uuid; v_word public.gematria_words%rowtype; v_c public.contributors%rowtype; v_rel text; v_note text;
begin
  if p_action not in ('word.publish_credit', 'relation.confirm') then return jsonb_build_object('status', 'unsupported_action'); end if;
  if p_nonce is null or length(p_nonce) < 16 then return jsonb_build_object('status', 'error', 'detail', 'bad_nonce'); end if;
  if p_expires_at is null or p_expires_at <= now() then return jsonb_build_object('status', 'expired'); end if;
  -- serialize all A2 executions on the same ticket subject
  perform pg_advisory_xact_lock(hashtextextended('owner_approval_a2:' || p_subject::text, 1));
  select status into v_prior from public.decision_ledger where decision_type = 'owner_chat_approval' and evidence->>'nonce' = p_nonce;
  if found then return jsonb_build_object('status', case when v_prior = 'executed' then 'replayed' else 'revoked' end); end if;
  select count(*) into v_recent from public.decision_ledger where decision_type = 'owner_chat_approval' and status = 'executed' and created_at > now() - interval '1 hour';
  if v_recent >= 20 then return jsonb_build_object('status', 'rate_limited'); end if;

  v_state := public.owner_approval_state_a2(p_action, p_subject, p_prm);
  if coalesce((v_state->>'found')::boolean, false) is not true then return jsonb_build_object('status', 'not_found', 'reason', v_state->>'reason'); end if;
  if (v_state->>'subject')::uuid is distinct from p_subject then return jsonb_build_object('status', 'state_changed'); end if;
  if v_state->>'status' <> 'pending' then return jsonb_build_object('status', 'not_pending', 'current', v_state->>'reason'); end if;
  if v_state->>'hash' is distinct from p_expected_hash then return jsonb_build_object('status', 'state_changed'); end if;
  v_before := (public.one_tree_stats()->>'axis_words')::int;

  if p_action = 'word.publish_credit' then
    select * into v_word from public.gematria_words where id = p_subject for update;
    select * into v_c from public.contributors where slug = p_prm->>'credit_slug';
    -- credit (display convention `source` = contributor name, and `vip_source`) and intake source (kept in notes + ledger + queue row) are stored separately
    update public.gematria_words set is_published = true, visibility_tier = 3, source = v_c.display_name, vip_source = coalesce(vip_source, v_c.display_name), visibility_reason = 'approved_by_admin', visibility_changed_at = now(),
      notes = concat_ws(E'\n', nullif(notes, ''), 'גילוי מאת ' || v_c.display_name || ' (מקור קליטה: ' || v_word.source || '); פורסם דרך גשר אישורי השיחה', case when nullif(p_prm->>'citation', '') is not null then 'מקור ציטוט (נמסר ע״י בעל האתר, לא נבדק במנוע): ' || (p_prm->>'citation') end)
     where id = p_subject;
    v_readback := jsonb_build_object('word_id', p_subject, 'phrase', v_word.phrase, 'source', v_c.display_name, 'vip_source', v_c.display_name, 'intake_source', v_word.source, 'source_before', v_word.source, 'citation', p_prm->>'citation', 'is_published', true, 'visibility_tier', 3,
      'public_eligible', public.gematria_public_word_eligible(p_subject), 'axis_words_before', v_before, 'axis_words_after', (public.one_tree_stats()->>'axis_words')::int);
  else
    v_before := (public.one_tree_stats()->>'findings_total')::int;
    select relation_type into v_rel from public.method_semantics where method = p_prm->>'a_method' limit 1;
    v_note := (p_prm->>'a') || ' ב' || (p_prm->>'a_method') || ' = ' || (p_prm->>'value') || ' = ' || (p_prm->>'b') || ' ב' || (p_prm->>'b_method') || ' (מאומת במנוע השיטות הקנוני; אושר דרך גשר אישורי השיחה)';
    insert into public.relation_evidence (relation_type, method, a_method, b_method, a_phrase, b_phrase, value, note, source, engine_verified, status, updated_at)
    values (coalesce(v_rel, 'unknown'), p_prm->>'a_method', p_prm->>'a_method', p_prm->>'b_method', p_prm->>'a', p_prm->>'b', (p_prm->>'value')::int, v_note, 'vip', true, 'confirmed', now())
    on conflict (method, a_phrase, b_phrase) do update set status = 'confirmed', value = excluded.value, engine_verified = true, note = excluded.note, source = excluded.source, a_method = excluded.a_method, b_method = excluded.b_method, updated_at = now()
      where public.relation_evidence.status = 'candidate';
    v_readback := jsonb_build_object('a_method', p_prm->>'a_method', 'b_method', p_prm->>'b_method', 'a', p_prm->>'a', 'b', p_prm->>'b', 'value', (p_prm->>'value')::int, 'relation_type', v_rel,
      'on_number_page', (select count(*) from public.relation_evidence where value = (p_prm->>'value')::int and status = 'confirmed'),
      'findings_total_before', v_before, 'findings_total_after', (public.one_tree_stats()->>'findings_total')::int);
  end if;

  insert into public.decision_ledger (decision_type, subject_type, subject_ref, candidate, domain, created_by_agent, evidence, human_decision, human_reason, decided_by, result_ref, provenance, status)
  values ('owner_chat_approval', case p_action when 'word.publish_credit' then 'gematria_words' else 'relation_evidence' end, p_subject::text,
    jsonb_build_object('action', p_action, 'params', p_prm, 'state_hash', p_expected_hash), 'owner_chat_bridge_a2', 'owner-approval-bridge',
    jsonb_build_object('nonce', p_nonce, 'expires_at', p_expires_at, 'owner_statement', left(coalesce(p_statement, ''), 500), 'statement_basis', 'unverified_chat_text', 'channel', 'chat_bridge'),
    'approve', 'owner approval via chat bridge (approver key; text unverified)', 'owner-chat-bridge', v_readback, jsonb_build_object('bridge_version', 1, 'stage', 'A2'), 'executed')
  returning id into v_ledger;
  return jsonb_build_object('status', 'executed', 'ledger_id', v_ledger, 'readback', v_readback);
end $function$;

-- Revoke accepts the A2 actions too (still idempotent; an executed ticket cannot be revoked).
create or replace function public.owner_approval_revoke(p_nonce text, p_action text, p_subject uuid, p_by text) returns jsonb
 language plpgsql security definer set search_path to 'public' as $function$
declare v_prior text;
begin
  if p_action not in ('word_review.approve', 'word_review.reject', 'word.publish_credit', 'relation.confirm') then return jsonb_build_object('status', 'unsupported_action'); end if;
  if p_nonce is null or length(p_nonce) < 16 then return jsonb_build_object('status', 'error', 'detail', 'bad_nonce'); end if;
  perform pg_advisory_xact_lock(hashtextextended('owner_approval_a2:' || p_subject::text, 1));
  select status into v_prior from public.decision_ledger where decision_type = 'owner_chat_approval' and evidence->>'nonce' = p_nonce;
  if found then return jsonb_build_object('status', case when v_prior = 'executed' then 'already_executed' else 'revoked' end); end if;
  insert into public.decision_ledger (decision_type, subject_type, subject_ref, candidate, domain, created_by_agent, evidence, human_decision, human_reason, decided_by, provenance, status)
  values ('owner_chat_approval', 'ticket', p_subject::text, jsonb_build_object('action', p_action), 'word_approval', 'owner-approval-bridge',
    jsonb_build_object('nonce', p_nonce, 'channel', 'chat_bridge'), 'reject', 'ticket revoked before use', 'owner-chat-bridge:' || coalesce(p_by, '?'), jsonb_build_object('bridge_version', 1), 'rejected');
  return jsonb_build_object('status', 'revoked');
end $function$;

revoke all on function public.owner_approval_state_a2(text, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.owner_approval_execute_a2(text, text, uuid, jsonb, text, timestamptz, text) from public, anon, authenticated;
revoke all on function public.owner_approval_revoke(text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.owner_approval_state_a2(text, uuid, jsonb) to service_role;
grant execute on function public.owner_approval_execute_a2(text, text, uuid, jsonb, text, timestamptz, text) to service_role;
grant execute on function public.owner_approval_revoke(text, text, uuid, text) to service_role;
commit;
