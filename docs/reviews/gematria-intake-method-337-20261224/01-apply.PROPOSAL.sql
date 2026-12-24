-- 337 · GEMATRIA_INTAKE_METHOD_337_20261224 · PROPOSAL ONLY. NOT APPLIED. Needs an exact ZURIEL approval (and the contract amendments in CONTRACT-DRAFT.md first).
-- One finding, one row in gematria_words. The method it was found in is kept with it. One approval publishes. One grant table for every researcher.
begin;
set local lock_timeout = '4s';
set local statement_timeout = '60s';

-- 0. Stop if any function that is replaced here is not the exact version this was written against.
do $guard$
declare r record;
begin
  for r in select * from (values
    ('public.wa_add_word(text,text,text)', '519fd0960ff636d85b30bf34399ccf53'),
    ('public.promote_finding_to_dict(uuid)', '21cbe169e0d4bd2458d5734e81d098e1'),
    ('public.admin_add_word(text,jsonb)', '7b806ab5e083624ec68beec575cb1fe0'),
    ('public.admin_promote_contrib_card(text,text,text[])', 'bea868daee7b16f4625d4bbd713775d2'),
    ('public.wizard_build_convergence(jsonb)', '603c7226246dd8bc9da876798b72cbbe'),
    ('public.wa_word_review(uuid,text)', 'b6a17fa640ca992a65368263cdcba28b'),
    ('public.resolve_word_review(uuid,text,text,text)', '63a3e2f29a7d7ca206a5db7d3159317a'),
    ('public.gematria_word_method_value_v1(uuid,text)', 'c57dd5e86d118efcd4eed50b2b5ad2d3'),
    ('public.fn_corpus_admission_gate(text,text,text,text,integer)', 'ff9d0525a0374554ab6c99d3a28dc8e0')) t(sig, h)
  loop
    if to_regprocedure(r.sig) is null or md5(pg_get_functiondef(to_regprocedure(r.sig))) <> r.h then
      raise exception 'baseline changed: %', r.sig;
    end if;
  end loop;
  if to_regproc('public.fn_research_finding_records_v1') is null then raise exception 'install #1808 (03-shared-readers) first: it was written against the current gematria_word_method_value_v1'; end if;
end $guard$;

-- 1. The method of a claim. Never a default: stated by the writer and confirmed by the engine, or reproduced by exactly one main method, or a named reason.
create function public.gematria_method_resolve_v1(p_phrase text, p_value bigint, p_stated text default null)
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $f$
declare
  v_norm text := public.fn_normalize_for_calc(p_phrase);
  v_stated text := nullif(regexp_replace(btrim(coalesce(p_stated, '')), '["''׳״]', '', 'g'), '');
  m record; v bigint; v_keys text[] := '{}'; v_main text[];
begin
  if v_norm !~ '^[א-ת]+( [א-ת]+)*$' then return jsonb_build_object('state', 'phrase_not_computable'); end if;
  if v_stated is not null then
    if v_stated = 'רגילה' then v_stated := 'רגיל'; end if;
    select gm.method_key, gm.display_label into m from public.gematria_methods gm
      where gm.active and gm.in_engine and v_stated in (gm.method_key, regexp_replace(gm.display_label, '["''׳״]', '', 'g'))
      order by (gm.method_key = v_stated) desc limit 1;
    if m.method_key is null then return jsonb_build_object('state', 'method_unknown', 'stated', v_stated); end if;
    v := public.fn_method_value(m.method_key, v_norm);
    if v is null then return jsonb_build_object('state', 'method_not_executable', 'method', m.method_key); end if;
    if p_value is not null and v <> p_value then
      return jsonb_build_object('state', 'mismatch', 'method', m.method_key, 'label', m.display_label, 'claimed', p_value, 'engine_value', v);
    end if;
    return jsonb_build_object('state', 'ok', 'basis', 'stated', 'method', m.method_key, 'label', m.display_label, 'value', v);
  end if;
  if p_value is null then return jsonb_build_object('state', 'method_missing'); end if;
  for m in select gm.method_key from public.gematria_methods gm
      where gm.active and gm.in_engine and gm.execution_kind = 'sql_function' and gm.category <> 'composite' and gm.method_key !~ '^en_' order by gm.sort_order loop
    if public.fn_method_value(m.method_key, v_norm) = p_value then v_keys := v_keys || m.method_key; end if;
  end loop;
  -- A «גדול» variant that gives the same number is the same computation (no final letter in the phrase): the base name stays.
  select coalesce(array_agg(k), '{}') into v_keys from unnest(v_keys) k
    where not (k like '% גדול' and regexp_replace(k, ' גדול$', '') = any(v_keys)) and not (k = 'גדול' and 'רגיל' = any(v_keys))
      and not (k = 'משולש גדול' and 'קדמי' = any(v_keys)) and not (k = 'הכפלה גדולה' and 'הכפלה' = any(v_keys)) and not (k = 'מיקום האות' and 'סידורי' = any(v_keys));
  if cardinality(v_keys) = 0 then return jsonb_build_object('state', 'mismatch', 'claimed', p_value, 'engine_value', public.fn_method_value('רגיל', v_norm)); end if;
  if cardinality(v_keys) > 1 then return jsonb_build_object('state', 'method_ambiguous', 'candidates', to_jsonb(v_keys)); end if;
  select array_agg(gm.method_key) into v_main from public.gematria_methods gm where gm.db_column is not null and gm.method_key = v_keys[1];
  if v_main is null then return jsonb_build_object('state', 'method_ambiguous', 'candidates', to_jsonb(v_keys), 'why', 'only a rare method fits and the writer did not name it'); end if;
  return (select jsonb_build_object('state', 'ok', 'basis', 'engine_unique', 'method', gm.method_key, 'label', gm.display_label, 'value', p_value)
          from public.gematria_methods gm where gm.method_key = v_keys[1]);
end $f$;
revoke all on function public.gematria_method_resolve_v1(text, bigint, text) from public, anon;
grant execute on function public.gematria_method_resolve_v1(text, bigint, text) to authenticated, service_role;

-- 2. The standing permission: a row per researcher and group. Adding or cancelling a researcher is a row, never code.
create table if not exists public.researcher_publish_grants (
  id uuid primary key default gen_random_uuid(),
  contributor_id uuid not null references public.contributors(id),
  channel text not null,
  capability text not null default 'gematria_publish' check (capability in ('gematria_publish')),
  effective_from timestamptz not null default now(),
  decision_ref text not null check (btrim(decision_ref) <> ''),
  granted_by uuid,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid,
  revoke_reason text
);
create unique index if not exists researcher_publish_grants_active_uidx on public.researcher_publish_grants (contributor_id, channel, capability) where revoked_at is null;
alter table public.researcher_publish_grants enable row level security;
revoke all on table public.researcher_publish_grants from public, anon, authenticated;
grant select on table public.researcher_publish_grants to service_role;
revoke insert, update, delete, truncate on table public.researcher_publish_grants from service_role;

create function public.admin_researcher_grant_v1(p_contributor uuid, p_channel text, p_decision_ref text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare v_id uuid;
begin
  if not public.rd_is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  if not exists (select 1 from public.contributors c where c.id = p_contributor and c.active and c.merged_into is null) then return jsonb_build_object('ok', false, 'error', 'contributor'); end if;
  if p_channel not in ('gilui-yomi', 'torat-haremez', 'blaze-888') then return jsonb_build_object('ok', false, 'error', 'not_a_proven_public_group'); end if;
  -- Always from now on: older material is opened only by a separate decision.
  insert into public.researcher_publish_grants (contributor_id, channel, decision_ref, granted_by) values (p_contributor, p_channel, p_decision_ref, auth.uid())
    on conflict (contributor_id, channel, capability) where revoked_at is null do nothing returning id into v_id;
  return jsonb_build_object('ok', true, 'id', v_id, 'already', v_id is null);
end $f$;
create function public.admin_researcher_grant_revoke_v1(p_contributor uuid, p_channel text, p_reason text)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare n int;
begin
  if not public.rd_is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  update public.researcher_publish_grants set revoked_at = now(), revoked_by = auth.uid(), revoke_reason = p_reason
    where contributor_id = p_contributor and revoked_at is null and (p_channel is null or channel = p_channel);
  get diagnostics n = row_count;
  return jsonb_build_object('ok', true, 'revoked', n);
end $f$;
create function public.admin_researcher_grants_v1()
returns table(id uuid, contributor_id uuid, name text, channel text, effective_from timestamptz, decision_ref text, revoked_at timestamptz, revoke_reason text)
language sql stable security definer set search_path to 'public', 'pg_temp' as $f$
  select g.id, g.contributor_id, c.display_name, g.channel, g.effective_from, g.decision_ref, g.revoked_at, g.revoke_reason
  from public.researcher_publish_grants g join public.contributors c on c.id = g.contributor_id where public.rd_is_admin() order by g.created_at desc
$f$;
revoke all on function public.admin_researcher_grant_v1(uuid, text, text), public.admin_researcher_grant_revoke_v1(uuid, text, text), public.admin_researcher_grants_v1() from public, anon;
grant execute on function public.admin_researcher_grant_v1(uuid, text, text), public.admin_researcher_grant_revoke_v1(uuid, text, text), public.admin_researcher_grants_v1() to authenticated;

-- 3. The one automatic path. The caller only says what the deterministic extractor read; everything is checked again here, in one transaction.
create function public.gematria_intake_message_v1(p_update_id uuid, p_claims jsonb, p_unread jsonb default '[]'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'pg_temp' as $f$
declare
  cu record; pf record; c record; g record; w record; o record; x jsonb; r jsonb; gate jsonb;
  v_text text; v_phrase text; v_value bigint; v_reason text; v_word uuid; v_how text; v_own boolean; v_statement text; v_line text; v_id uuid;
  v_out jsonb := '[]'::jsonb;
begin
  select * into cu from public.channel_updates where id = p_update_id for share;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_message'); end if;
  select * into pf from public.channel_update_group_proof where update_id = p_update_id;
  if not found or pf.identity_basis is distinct from 'verified_phone_unique' or pf.identity_contributor_id is null then return jsonb_build_object('ok', false, 'reason', 'identity_not_proven'); end if;
  if pf.held_at is not null then return jsonb_build_object('ok', false, 'reason', 'message_held'); end if;
  -- A reply is stored closed (marker false) and waits for Community admission. What is closed itself never publishes a finding.
  if cu.group_source_intake_public is not true then return jsonb_build_object('ok', false, 'reason', 'message_closed'); end if;
  if cu.contributor_id is distinct from pf.identity_contributor_id then return jsonb_build_object('ok', false, 'reason', 'attribution_changed'); end if;
  if cu.private_reason is not null or cu.status not in ('live', 'intake') then return jsonb_build_object('ok', false, 'reason', 'message_private'); end if;
  if not exists (select 1 from public.channel_ingest_sources s where s.id = pf.source_id and s.channel = cu.channel and s.enabled and coalesce(s.intake_mode, 'off') <> 'off' and not s.admin_only and s.chat_id like '%@g.us') then
    return jsonb_build_object('ok', false, 'reason', 'group_not_public'); end if;
  select * into c from public.contributors where id = pf.identity_contributor_id and active and merged_into is null and not locked and not building
    and coalesce(dossier_settings->>'visibility', 'public') = 'public';
  if not found then return jsonb_build_object('ok', false, 'reason', 'researcher_not_public'); end if;
  select * into g from public.researcher_publish_grants where contributor_id = c.id and channel = cu.channel and capability = 'gematria_publish' and revoked_at is null for share;
  if not found then return jsonb_build_object('ok', false, 'reason', 'no_grant'); end if;
  if cu.created_at < g.effective_from then return jsonb_build_object('ok', false, 'reason', 'before_grant'); end if;
  if jsonb_typeof(p_claims) is distinct from 'array' or jsonb_array_length(p_claims) > 40 or jsonb_typeof(coalesce(p_unread, '[]')) <> 'array' then return jsonb_build_object('ok', false, 'reason', 'bad_input'); end if;
  v_text := public.fn_normalize_for_calc(translate(cu.text, '*_~־–—-', '       '));

  for x in select value from jsonb_array_elements(p_claims) loop
    v_phrase := public.fn_normalize_for_calc(translate(coalesce(x->>'phrase', ''), '*_~־–—-', '       '));
    v_value := case when x->>'value' ~ '^\d{1,6}$' then (x->>'value')::bigint end;
    v_reason := null; v_word := null; v_how := null; v_own := false; w := null; o := null;
    r := public.gematria_method_resolve_v1(v_phrase, v_value, x->>'method');
    if v_value is null or char_length(v_phrase) < 2 then v_reason := 'claim_not_read';
    elsif char_length(v_phrase) > 80 then v_reason := 'too_long';
    elsif position(v_phrase in v_text) = 0 or v_text !~ ('(^|\D)' || v_value || '(\D|$)') then v_reason := 'not_in_source';
    elsif r->>'state' <> 'ok' then v_reason := r->>'state';
    elsif (select count(*) from unnest(string_to_array(v_phrase, ' ')) t where char_length(t) = 1) >= 3 or v_phrase ~ '([א-ת])\1\1' then v_reason := 'spaced_or_drawn_letters';
    elsif v_phrase ~ '(^| )[ובהלשמכ]{0,2}(רצח|נרצח|נרצחה|נרצחו|נהרג|נהרגה|נהרגו|נפטר|נפטרה|התאבד|התאבדה|חולה|פצוע|פצועה|גוסס)( |$)' then v_reason := 'sensitive_person';
    elsif exists (select 1 from public.contributors p, unnest(array[p.display_name] || coalesce(p.wa_names, '{}')) n where public.fn_normalize_for_calc(n) ~ '^[א-ת]+( [א-ת]+)+$' and position(' ' || public.fn_normalize_for_calc(n) || ' ' in ' ' || v_phrase || ' ') > 0) then v_reason := 'person_of_the_system';
    elsif exists (select 1 from public.gematria_blocklist b where position(b.pattern in v_phrase) > 0) then v_reason := 'blocked';
    end if;

    if v_reason is null then
      perform pg_advisory_xact_lock(hashtextextended('gematria_intake:' || v_phrase, 0));
      gate := public.fn_corpus_admission_gate(v_phrase, c.display_name, null, null, null);
      if gate->>'action' = 'review' then v_reason := 'possible_variant';
      elsif gate->>'action' = 'existing' then
        select * into w from public.gematria_words where id = (gate->>'word_id')::uuid for update;
        v_own := w.source = c.display_name;
        if coalesce(w.is_encrypted, false) or w.space <> 'core' or w.visibility_reason = 'rejected_by_admin' then v_reason := 'word_closed_by_admin';
        elsif public.gematria_public_word_eligible(w.id) then v_word := w.id; v_how := 'linked';
        elsif v_own then v_word := w.id; v_how := 'published_pending';
        else v_reason := 'word_waits_from_other_source'; end if;
      end if;
    end if;

    -- The evidence of the claim: one per message and claim. An existing object for the same claim is used, never doubled.
    if v_reason is null then
      select * into o from public.research_objects ro where split_part(coalesce(ro.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id and ro.value = v_value
        and exists (select 1 from unnest(ro.terms) t where public.fn_normalize_for_calc(translate(t, '*_~־–—-', '       ')) = v_phrase)
        and coalesce(ro.engine_detail->>'method', r->>'method') = r->>'method' order by ro.created_at limit 1 for update;
      if o.id is not null and (o.private_reason is not null or o.status = 'rejected') then v_reason := 'research_closed'; end if;
    end if;

    if v_reason is not null then
      if v_reason <> 'claim_not_read' and v_reason <> 'not_in_source' then
        insert into public.word_review_queue (original_text, extracted, reason, kind, word_count, flags, similar_words, source, submitted_by)
        values (v_phrase, v_phrase, v_reason, 'phrase', cardinality(string_to_array(v_phrase, ' ')),
          jsonb_build_object('claim', jsonb_build_object('value', v_value, 'method', r->>'method', 'stated', x->>'method', 'resolve', r), 'update_id', cu.id, 'contributor_id', c.id),
          case when v_reason = 'possible_variant' then coalesce(gate->'identity'->'candidates', '[]') else '[]'::jsonb end, c.display_name, null)
        on conflict (extracted) do update set updated_at = now(), hits = word_review_queue.hits + 1
          where word_review_queue.flags->>'update_id' is distinct from excluded.flags->>'update_id';
      end if;
      v_out := v_out || jsonb_build_object('phrase', v_phrase, 'value', v_value, 'result', 'review', 'reason', v_reason, 'detail', r);
      continue;
    end if;

    if v_word is null then
      insert into public.gematria_words (phrase, source, category, tags, other_method, is_verified, is_published, visibility_reason, visibility_changed_at, notes)
      values (v_phrase, c.display_name, 'רמזי כתבים', array[c.display_name], r->>'method', true, true, 'standing_grant', now(), 'מקור: channel_updates:' || cu.id || '; שיטת המקור: ' || (r->>'label') || '; הרשאה: ' || g.id)
      returning id into v_word;
      v_how := 'published'; v_own := true;
    elsif v_how = 'published_pending' then
      update public.gematria_words set is_verified = true, is_published = true, other_method = coalesce(nullif(btrim(other_method), ''), r->>'method'),
        visibility_reason = 'standing_grant', visibility_changed_at = now(), updated_at = now() where id = v_word;
    elsif v_own and nullif(btrim(w.other_method), '') is null then
      update public.gematria_words set other_method = r->>'method', updated_at = now() where id = v_word;
    end if;
    if not public.gematria_public_word_eligible(v_word) then raise exception 'word % is not public after admission', v_word; end if;

    -- The word itself is the public finding. The object is public only when it says something the word does not: another method, or another finder.
    v_own := v_own and (select coalesce(nullif(btrim(gw.other_method), ''), '') = r->>'method' from public.gematria_words gw where gw.id = v_word);
    v_statement := '«' || v_phrase || '» = ' || v_value || ' · ' || (r->>'label');
    x := jsonb_build_object('governance', jsonb_build_object('standing_approval', true, 'standing_approval_rule', 'researcher_publish_grants', 'grant_id', g.id, 'decision_ref', g.decision_ref, 'human_gate', 'ZURIEL', 'approved_at', now(),
           'verification_preserved', true, 'canonicalized', false, 'published', not v_own, 'published_at', case when not v_own then now() end),
         'ext', jsonb_build_object('corpus_admission', jsonb_build_object('matched_word_id', v_word, 'gate', 'gematria_intake_message_v1'),
           'gematria_method', jsonb_build_object('method', r->>'method', 'label', r->>'label', 'basis', r->>'basis', 'value', v_value)));
    if o.id is not null then
      if o.meta #>> '{ext,corpus_admission,gate}' = 'gematria_intake_message_v1' then
        v_out := v_out || jsonb_build_object('phrase', v_phrase, 'value', v_value, 'method', r->>'method', 'result', 'already', 'word_id', v_word, 'research_object_id', o.id);
        continue;
      end if;
      update public.research_objects set status = case when status = 'canonical' then status else 'approved' end, engine_verified = true,
        privacy_scope = case when privacy_scope = 'public' or not v_own then 'public' else privacy_scope end,
        engine_detail = jsonb_build_object('claimed_expression', v_phrase, 'claimed_method', r->>'method') || coalesce(engine_detail, '{}'::jsonb) || jsonb_build_object('method', r->>'method', 'value', v_value),
        meta = coalesce(meta, '{}'::jsonb) || jsonb_build_object('governance', coalesce(meta->'governance', '{}'::jsonb) || (x->'governance'), 'ext', coalesce(meta->'ext', '{}'::jsonb) || (x->'ext'))
        where id = o.id;
      v_id := o.id;
    else
      insert into public.research_objects (kind, statement, terms, value, source, source_ref, contributor, confidence, engine_verified, engine_detail, status, privacy_scope, meta)
      values ('fact', v_statement, array[v_phrase], v_value, 'channel_updates', 'channel_updates:' || cu.id, c.display_name, 100, true,
        -- claimed_expression is what the shared readers join on: without it this evidence was counted as a second finding (found in the end-to-end test).
        jsonb_build_object('claimed_expression', v_phrase, 'claimed_method', r->>'method', 'method', r->>'method', 'value', v_value, 'basis', r->>'basis'), 'approved', case when v_own then 'public_candidate' else 'public' end, x)
      returning id into v_id;
    end if;
    v_out := v_out || jsonb_build_object('phrase', v_phrase, 'value', v_value, 'method', r->>'method', 'basis', r->>'basis', 'result', v_how, 'word_id', v_word, 'research_object_id', v_id);
  end loop;

  -- A line with a number that could not be read is shown to the owner, not dropped.
  for v_line in select left(btrim(value), 160) from jsonb_array_elements_text(coalesce(p_unread, '[]')) limit 20 loop
    continue when v_line = '' or position(v_line in cu.text) = 0 or v_line ~ '\d{7,}|https?:|www\.|\S@\S';
    insert into public.word_review_queue (original_text, extracted, reason, kind, flags, source)
      values (v_line, v_line, 'line_not_read', 'line', jsonb_build_object('update_id', cu.id, 'contributor_id', c.id), c.display_name) on conflict (extracted) do nothing;
  end loop;
  return jsonb_build_object('ok', true, 'claims', v_out);
end $f$;
revoke all on function public.gematria_intake_message_v1(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.gematria_intake_message_v1(uuid, jsonb, jsonb) to service_role;

-- 4. Every other intake path keeps the method too. Same names and same first arguments: existing callers continue to work.
drop function public.wa_add_word(text, text, text);
create function public.wa_add_word(p_phrase text, p_source text default 'wa-group', p_note text default null, p_value bigint default null, p_method text default null)
returns text language plpgsql security definer set search_path to 'public' as $f$
declare v text := btrim(coalesce(p_phrase,'')); v_gate jsonb; v_action text; r jsonb;
begin
  if v = '' or v !~ '[א-ת]' then return 'empty'; end if;
  if char_length(v) > 80 then return 'too_long'; end if;
  if _word_is_spam(v) then return 'rejected_spam'; end if;
  if exists (select 1 from gematria_blocklist b where v ilike '%'||b.pattern||'%') then return 'blocked'; end if;
  if p_value is not null or nullif(btrim(p_method), '') is not null then r := gematria_method_resolve_v1(v, p_value, p_method); end if;

  v_gate := fn_corpus_admission_gate(v, coalesce(p_source,'wa-group'), null, null, null);
  v_action := v_gate->>'action';
  if v_action = 'existing' then return 'exists'; end if;
  if v_action = 'review' then
    insert into word_review_queue (original_text, extracted, reason, kind, word_count, flags, similar_words, source, hits)
    values (v, v, coalesce(p_note,'possible_variant'), 'phrase', 1,
      jsonb_strip_nulls(jsonb_build_object('identity_classification','POSSIBLE_VARIANT','claim', case when r is not null then jsonb_build_object('value', p_value, 'stated', p_method, 'method', r->>'method', 'resolve', r) end)),
      v_gate->'identity'->'candidates', p_source, 1)
    on conflict (extracted) do update set hits = word_review_queue.hits + 1, updated_at = now(), flags = word_review_queue.flags || excluded.flags;
    return 'possible_variant_queued';
  end if;

  insert into gematria_words
    (phrase, ragil, misratar, miluy, kadmi, gadol, siduri, atbash, albam, ribua, is_verified, source, category, notes, visibility_reason, other_method, unverified_reason)
  values
    (v, ragil_calc(v), mistater_calc(v), miluy_calc(v), kadmi_calc(v), gadol_calc(v),
     siduri_calc(v), atbash_calc(v), albam_calc(v), ribua_calc(v),
     false, p_source, 'קבוצת וואטסאפ', p_note, 'pending_wa', case when r->>'state' = 'ok' then r->>'method' end, nullif(coalesce(r->>'state', 'method_missing'), 'ok'));
  return 'queued';
exception when others then return 'error';
end; $f$;
revoke all on function public.wa_add_word(text, text, text, bigint, text) from public, anon, authenticated;
grant execute on function public.wa_add_word(text, text, text, bigint, text) to service_role;

drop function public.admin_add_word(text, jsonb);
create function public.admin_add_word(p_phrase text, p_vals jsonb default '{}'::jsonb, p_method text default null, p_value bigint default null)
returns text language plpgsql security definer set search_path to 'public' as $f$
declare v_phrase text := btrim(p_phrase); v_gate jsonb; r jsonb; w record;
begin
  if not rd_is_admin() then return 'denied'; end if;
  if coalesce(v_phrase, '') = '' then return 'empty'; end if;
  if p_value is not null or nullif(btrim(p_method), '') is not null then
    r := gematria_method_resolve_v1(v_phrase, p_value, p_method);
    if r->>'state' <> 'ok' then return 'method_check:' || (r->>'state'); end if;
  end if;
  v_gate := fn_corpus_admission_gate(v_phrase, 'admin_curated', null, null, null);
  if v_gate->>'action' = 'existing' then
    -- One approval: a phrase that waits is published by the owner's own addition. A closed or private one stays closed.
    select * into w from gematria_words where id = (v_gate->>'word_id')::uuid for update;
    if gematria_public_word_eligible(w.id) or coalesce(w.is_encrypted, false) or w.space <> 'core' or w.visibility_reason = 'rejected_by_admin' then return 'exists'; end if;
    if r is null and nullif(btrim(w.other_method), '') is null then return 'method_missing'; end if;   -- it keeps waiting
    if not fn_verify_gematria_word_engine(w.id) then return 'engine_failed'; end if;
    update gematria_words set is_published = true, other_method = coalesce(nullif(btrim(other_method), ''), r->>'method'), visibility_reason = 'approved_by_admin', visibility_changed_at = now(), updated_at = now() where id = w.id;
    return 'added';
  end if;
  if r is null then return 'method_missing'; end if;
  -- The engine trigger computes every value column; numbers from the browser are not stored.
  insert into gematria_words (phrase, other_method, is_verified, is_published, source, category, created_by)
  values (v_phrase, r->>'method', true, true, 'admin_curated', 'מהחיפושים', auth.uid());
  return case when v_gate->>'action' = 'review' then 'added_possible_variant' else 'added' end;
end; $f$;
revoke all on function public.admin_add_word(text, jsonb, text, bigint) from public, anon;
grant execute on function public.admin_add_word(text, jsonb, text, bigint) to authenticated;

create or replace function public.promote_finding_to_dict(p_id uuid)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare
  v_claim text; v_author text; v_vals bigint[]; v_seg text; v_phrase text; v_val bigint; v_stated text; r jsonb; ok jsonb;
  v_added text[] := '{}'; v_dup text[] := '{}'; v_bad text[] := '{}'; v_variant text[] := '{}'; v_methods jsonb := '{}';
  v_gate jsonb; v_action text; v_names text;
begin
  if not exists(select 1 from users u where u.id=auth.uid() and u.role='admin') then
    return jsonb_build_object('ok', false, 'error', 'not_authorized');
  end if;
  select gematria_claim->>'claim', author_name into v_claim, v_author from research_contributions where id = p_id;
  if v_claim is null or v_claim = '' then return jsonb_build_object('ok', false, 'error', 'no_claim'); end if;
  select array_agg(m[1]::bigint) into v_vals from regexp_matches(v_claim, '(\d{1,7})', 'g') m;
  v_vals := coalesce(v_vals, '{}');
  -- The method the writer named, when the claim names exactly one («מסתתר», «ב-מילוי», «1445 אלבם»).
  select string_agg(l, '|' order by length(l) desc) into v_names from (select distinct unnest(array[method_key, display_label]) l from gematria_methods where active and in_engine and execution_kind = 'sql_function') q where l ~ '^[א-ת ]+$';
  select case when count(distinct m[1]) = 1 then min(m[1]) end into v_stated from regexp_matches(v_claim, '(?:^|[^א-ת])ב?-?(' || v_names || ')(?![א-ת])', 'g') m;
  for v_seg in select unnest(regexp_split_to_array(v_claim, '[=×xX*+()\[\]{}<>,;./\\\n–—-]')) loop
    v_phrase := btrim(regexp_replace(v_seg, '[^א-ת ]', '', 'g'));
    v_phrase := btrim(regexp_replace(v_phrase, ' +', ' ', 'g'));
    if v_stated is not null then v_phrase := btrim(regexp_replace(v_phrase, '(^|\s)ב?' || v_stated || '(\s|$)', ' ', 'g')); end if;
    if v_phrase = '' or char_length(replace(v_phrase, ' ', '')) < 2 then continue; end if;
    if v_phrase !~ '^[א-ת]+( [א-ת]+)*$' then continue; end if;
    ok := null;
    foreach v_val in array v_vals loop
      r := gematria_method_resolve_v1(v_phrase, v_val, v_stated);
      if r->>'state' = 'ok' then ok := r; exit; end if;
    end loop;
    if ok is null and v_stated is not null then   -- the name was part of the phrase («יום גדול»), not a method
      v_phrase := btrim(regexp_replace(regexp_replace(v_seg, '[^א-ת ]', '', 'g'), ' +', ' ', 'g'));
      foreach v_val in array v_vals loop
        r := gematria_method_resolve_v1(v_phrase, v_val, null);
        if r->>'state' = 'ok' then ok := r; exit; end if;
      end loop;
    end if;
    if ok is null then
      if not (v_phrase = any(v_bad)) then v_bad := array_append(v_bad, v_phrase); end if;
      continue;
    end if;
    v_methods := v_methods || jsonb_build_object(v_phrase, ok->>'method');
    v_gate := fn_corpus_admission_gate(v_phrase, 'contribution:'||coalesce(nullif(v_author,''),'כתב'), p_id::text, v_author, (ok->>'value')::int);
    v_action := v_gate->>'action';
    if v_action = 'existing' then
      if not (v_phrase = any(v_dup)) then v_dup := array_append(v_dup, v_phrase); end if;
      -- One approval: the owner has just approved it, so a waiting word is published with it.
      update gematria_words g set is_published = true, is_verified = true, other_method = coalesce(nullif(btrim(g.other_method), ''), ok->>'method'), visibility_reason = 'approved_by_admin', visibility_changed_at = now()
        where g.id = (v_gate->>'word_id')::uuid and not (g.is_verified and g.is_published) and g.space = 'core' and not coalesce(g.is_encrypted, false) and g.visibility_reason is distinct from 'rejected_by_admin';
      continue;
    end if;
    if v_action = 'review' then
      if not (v_phrase = any(v_variant)) then v_variant := array_append(v_variant, v_phrase); end if;
    end if;
    insert into gematria_words(phrase, source, category, tags, other_method, is_verified, is_published, notes, created_by)
      values(v_phrase, coalesce(nullif(v_author,''), 'כתב'), 'רמזי כתבים',
             array[coalesce(nullif(v_author,''), 'כתב')], ok->>'method', true, true, 'קודם מממצא-וואטסאפ (' || p_id || ')', auth.uid());
    v_added := array_append(v_added, v_phrase);
  end loop;
  return jsonb_build_object('ok', true, 'added', v_added, 'in_dict', v_dup, 'unverified', v_bad, 'possible_variant', v_variant, 'author', v_author, 'methods', v_methods);
end $f$;

drop function public.admin_promote_contrib_card(text, text, text[]);
CREATE OR REPLACE FUNCTION public.admin_promote_contrib_card(p_slug text, p_card_key text, p_phrases text[], p_claims jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_added int := 0; v_skipped int := 0; ph text; v_gate jsonb; r jsonb; v_no_method text[] := '{}'; v_mismatch text[] := '{}';
begin
  if not exists(select 1 from users where id = auth.uid() and role = 'admin') then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  foreach ph in array coalesce(p_phrases, array[]::text[]) loop
    ph := btrim(ph);
    continue when ph = '' or ph !~ '[א-ת]' or char_length(ph) > 60;
    -- p_claims: [{phrase, value, method}] as written on the card. A phrase without a method is kept waiting, not published and never guessed.
    r := null;
    select gematria_method_resolve_v1(ph, case when e->>'value' ~ '^\d{1,7}$' then (e->>'value')::bigint end, e->>'method') into r from jsonb_array_elements(coalesce(p_claims, '[]'::jsonb)) e where btrim(e->>'phrase') = ph limit 1;
    if r is not null and r->>'state' = 'mismatch' then v_mismatch := array_append(v_mismatch, ph); continue; end if;
    if r->>'state' is distinct from 'ok' then v_no_method := array_append(v_no_method, ph); end if;
    v_gate := fn_corpus_admission_gate(ph, 'contributor:'||p_slug, null, p_slug, null);
    if v_gate->>'action' = 'existing' then
      v_skipped := v_skipped + 1;
      update gematria_words g set is_published = true, is_verified = true, other_method = coalesce(nullif(btrim(g.other_method), ''), case when r->>'state' = 'ok' then r->>'method' end), visibility_reason = 'approved_by_admin', visibility_changed_at = now()
        where g.id = (v_gate->>'word_id')::uuid and (r->>'state' = 'ok' or nullif(btrim(g.other_method), '') is not null) and not (g.is_verified and g.is_published) and g.space = 'core' and not coalesce(g.is_encrypted, false) and g.visibility_reason is distinct from 'rejected_by_admin';
    else
      insert into gematria_words(phrase, ragil, misratar, gadol, siduri, miluy, kadmi, atbash, albam, ribua,
                                 miluy_demiluy, ribua_gadol, kadmi_gadol, hakpala, hakpala_gadol,
                                 all_values, source, category, notes, is_verified, is_published, created_by, other_method, visibility_reason, unverified_reason)
      values (ph, fn_ragil(ph), fn_misratar(ph), fn_gadol(ph), fn_siduri(ph), fn_miluy(ph), fn_kadmi(ph),
              fn_atbash(ph), fn_albam(ph), fn_ribua(ph),
              miluy_demiluy_calc(ph), ribua_gadol_calc(ph), kadmi_gadol_calc(ph), hakpala_calc(ph), hakpala_gadol_calc(ph),
              (select array_agg(distinct v order by v) from unnest(array[
                 fn_ragil(ph)::bigint, fn_misratar(ph)::bigint, fn_gadol(ph)::bigint, fn_siduri(ph)::bigint,
                 fn_miluy(ph)::bigint, fn_kadmi(ph)::bigint, fn_atbash(ph)::bigint, fn_albam(ph)::bigint,
                 fn_ribua(ph)::bigint, miluy_demiluy_calc(ph)::bigint, ribua_gadol_calc(ph)::bigint, kadmi_gadol_calc(ph)::bigint]) v where v is not null),
              'contributor:'||p_slug, 'מאגר_ערכים', 'אושר מדף-החוקר '||p_slug||' ע"י אדמין', coalesce(r->>'state' = 'ok', false), coalesce(r->>'state' = 'ok', false), auth.uid(), case when r->>'state' = 'ok' then r->>'method' end,
              case when r->>'state' = 'ok' then 'approved_by_admin' else 'pending_wa' end, case when r->>'state' is distinct from 'ok' then coalesce(r->>'state', 'method_missing') end);
      v_added := v_added + 1;
    end if;
  end loop;

  update contributors set
    media = (select jsonb_agg(case when (e->>'f' = p_card_key or e->>'msg_id' = p_card_key)
              then e || jsonb_build_object('status','approved','approved_at', now()::text)
              else e end)
             from jsonb_array_elements(media) e),
    updated_at = now()
  where slug = p_slug;

  return jsonb_build_object('ok', true, 'added', v_added, 'skipped_existing', v_skipped, 'no_method', v_no_method, 'mismatch', v_mismatch);
end $function$;
revoke all on function public.admin_promote_contrib_card(text, text, text[], jsonb) from public, anon;
grant execute on function public.admin_promote_contrib_card(text, text, text[], jsonb) to authenticated;
-- The wizard checks fn_ragil(phrase) = value, so its method is regular by its own check.
CREATE OR REPLACE FUNCTION public.wizard_build_convergence(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_admin text; v_slug text; v_value int; v_insight uuid; v_author text; v_cross text;
  v_core text[] := '{}'; v_cand text[] := '{}'; v_warn text[] := '{}';
  v_event bigint; v_card uuid; v_contrib uuid; v_decision uuid; v_node uuid;
  v_p text; v_r int; v_anchor text; v_bullets jsonb; v_cands jsonb;
  v_auid uuid; v_acid uuid; v_gate jsonb;
begin
  select coalesce(nullif(u.email,''),'admin') into v_admin from users u where u.id=auth.uid() and u.role='admin';
  if v_admin is null then return jsonb_build_object('error','forbidden'); end if;

  v_value  := (p->>'value')::int;
  v_slug   := nullif(p->>'slug','');
  v_insight := nullif(p->>'insight_id','')::uuid;
  v_author := coalesce(nullif(p->>'author',''),'חבר הקהילה');
  v_cross  := nullif(p->>'cross_note','');
  if v_value is null or v_slug is null then return jsonb_build_object('error','missing_value_or_slug'); end if;
  if exists (select 1 from topic_cards where slug=v_slug) then return jsonb_build_object('error','slug_exists','slug',v_slug); end if;

  for v_p in select jsonb_array_elements_text(coalesce(p->'core_phrases','[]'::jsonb)) loop
    v_r := fn_ragil(v_p);
    if v_r = v_value then
      v_core := array_append(v_core, v_p);
      v_gate := fn_corpus_admission_gate(v_p, 'wizard:'||v_author, v_slug, v_author, v_value);
      if v_gate->>'action' <> 'existing' then
        insert into gematria_words(phrase,source,category,is_verified,is_published,space,scale_level,created_by,other_method)
        values(v_p,'wizard:'||v_author, coalesce(p->>'domain','חידושי גולשים'), true, true,'core',0, auth.uid(), 'רגיל');
      else
        update gematria_words set is_verified=true, is_published=true, unverified_reason=null, other_method=coalesce(nullif(btrim(other_method), ''), 'רגיל')
          where id = (v_gate->'identity'->>'word_id')::uuid and not is_verified;
      end if;
    else
      v_warn := array_append(v_warn, v_p||' = '||v_r||' ≠ '||v_value);
    end if;
  end loop;

  for v_p in select jsonb_array_elements_text(coalesce(p->'candidate_phrases','[]'::jsonb)) loop
    v_r := fn_ragil(v_p);
    if v_r = v_value then
      v_cand := array_append(v_cand, v_p);
      v_gate := fn_corpus_admission_gate(v_p, 'wizard:'||v_author, v_slug, v_author, v_value);
      if v_gate->>'action' = 'new' or v_gate->>'action' = 'review' then
        insert into gematria_words(phrase,source,category,is_verified,space,scale_level,created_by,other_method)
        values(v_p,'wizard:'||v_author, coalesce(p->>'domain','חידושי גולשים'), false,'core',0, auth.uid(), 'רגיל');
      end if;
    else
      v_warn := array_append(v_warn, v_p||' = '||v_r||' ≠ '||v_value);
    end if;
  end loop;

  if array_length(v_core,1) is null then
    return jsonb_build_object('error','no_valid_core','warnings',to_jsonb(v_warn));
  end if;
  v_anchor := v_core[1];

  insert into discovery_events(value,kind,member_count,sample,title,status)
  values(v_value,'contributor_finding', coalesce(array_length(v_core,1),0)+coalesce(array_length(v_cand,1),0),
         coalesce(v_core,'{}') || coalesce(v_cand,'{}'), 'אשכול '||v_value||' — '||v_author,'new')
  returning id into v_event;

  foreach v_p in array v_core loop
    if v_p <> v_anchor then
      insert into relation_evidence(relation_type,method,a_phrase,b_phrase,value,note,source,engine_verified,status)
      values('convergence_candidate','רגיל',v_anchor,v_p,v_value,'גרעין אשכול-'||v_value||'. מאומת במנוע.','wizard:'||v_slug,true,'confirmed');
    end if;
  end loop;
  if array_length(v_cand,1) is not null then
    foreach v_p in array v_cand loop
      insert into relation_evidence(relation_type,method,a_phrase,b_phrase,value,note,source,engine_verified,status)
      values('convergence_candidate','רגיל',v_anchor,v_p,v_value,'מורחב — מועמד.','wizard:'||v_slug,true,'candidate');
    end loop;
  end if;
  if v_cross is not null then
    insert into relation_evidence(relation_type,method,a_phrase,b_phrase,value,note,source,engine_verified,status)
    values('cross_anchor','רגיל',v_anchor,v_cross,v_value,'חוליית-הצלבה: '||v_cross,'wizard:'||v_slug,true,'confirmed');
  end if;

  select coalesce(jsonb_agg(x||' = '||v_value),'[]'::jsonb) from unnest(v_core) x into v_bullets;
  select coalesce(jsonb_agg(x||' = '||v_value||' (מועמד)'),'[]'::jsonb) from unnest(v_cand) x into v_cands;

  insert into decision_ledger(decision_type,subject_type,subject_ref,domain,methods,candidate,ai_model,ai_score,ai_reasoning,
    rules_version,human_decision,decided_by,human_reason,provenance,source_event_id,result_ref,agents_involved,created_by_agent,status)
  values('convergence','number',v_value::text, coalesce(p->>'domain','gematria'), array['רגיל'],
    jsonb_build_object('theme',coalesce(p->>'title','אשכול '||v_value),'confirmed_core',v_bullets,'left_as_candidate',v_cands,'cross',coalesce(v_cross,'')),
    'wizard (admin)', 0.8, 'אשכול ragil='||v_value||' אושר דרך אשף-האדמין. כל הערכים אומתו ב-fn_ragil.',
    to_jsonb(array['equality_vs_convergence','partial_convergence_approval','unified_discovery_architecture']),
    case when array_length(v_cand,1) is null then 'approve' else 'modify' end, v_admin,
    'אושר דרך אשף התקנון. גרעין: '||array_to_string(v_core,' · '), jsonb_build_object('who',v_author,'value',v_value,'source',coalesce(v_insight::text,'')),
    v_event, jsonb_build_object('writer',v_author,'topic_card_slug',v_slug), array['wizard','metatron'], 'admin:'||v_admin,'applied')
  returning id into v_decision;

  insert into topic_cards(slug,title,subtitle,search_terms,numbers,highlight_numbers,findings,status,quality,meter_score,created_by,approved_at)
  values(v_slug, coalesce(nullif(p->>'title',''),'התכנסות '||v_value), coalesce(p->>'subtitle',''),
    v_core, array[v_value], array[v_value],
    jsonb_build_object('headline','הגרעין המאושר — עובדה מאומתת במנוע',
      'hint',coalesce(nullif(p->>'hint',''),'המספר '||v_value||' מקשר בין הביטויים. רמז בלבד, לא נבואה.'),
      'writer',v_author,'writer_convergence',true,'bullets',v_bullets,'candidates',v_cands,
      'caveat','עובדה = ערכי הגימטריה במנוע הרשמי. הקישורים התמטיים = רמז משלים, לא נבואה.'),
    'approved', coalesce((p->>'quality')::int,7), coalesce((p->>'meter')::int,72), v_author, now())
  returning id into v_card;

  begin v_node := sync_convergence(v_card); exception when others then v_node := null; end;

  v_auid := nullif(p->>'author_user_id','')::uuid;
  v_acid := nullif(p->>'author_contributor_id','')::uuid;
  if v_auid is null or v_acid is null then
    select c.user_id, c.id into v_auid, v_acid from contributors c
     where c.display_name = v_author or v_author = any(coalesce(c.wa_names,'{}')) limit 1;
  end if;

  insert into research_contributions(author_user_id,author_contributor_id,author_name,intent,origin,research_state,status,
    target_type,target_id,title,body,gematria_claim,convergence_slug,projected_insight_id)
  values(v_auid, v_acid, v_author,'חידוש','beit_midrash','validated','approved',
    'number', v_value::text, coalesce(nullif(p->>'title',''),'אשכול '||v_value),
    coalesce(nullif(p->>'body',''), array_to_string(v_core,' = ')||' = '||v_value),
    jsonb_build_object('value',v_value,'claim',array_to_string(v_core,' = ')||' = '||v_value,'verified',true),
    v_slug, v_insight)
  returning id into v_contrib;

  if v_insight is not null then
    update insights set
      panel_data = coalesce(panel_data,'{}'::jsonb) || jsonb_build_object('convergence_slug',v_slug,'contribution_id',v_contrib::text,'author',v_author),
      related_phrases = coalesce(related_phrases, coalesce(v_core,'{}') || coalesce(v_cand,'{}')),
      related_numbers = coalesce(related_numbers, array[v_value]),
      method_tags = coalesce(nullif(method_tags,'{}'), array['רגיל']),
      gematria_pairs = case when gematria_pairs is null or gematria_pairs = '{}'::jsonb
        then jsonb_build_object('members', jsonb_build_array(
               jsonb_build_object('phrase',v_core[1],'ragil',v_value),
               jsonb_build_object('phrase',coalesce(v_core[2],v_core[1]),'ragil',v_value)))
        else gematria_pairs end,
      convergence_score = greatest(coalesce(convergence_score,0),6), updated_at=now()
    where id=v_insight;
  end if;

  return jsonb_build_object('ok',true,'slug',v_slug,'topic_id',v_card,'contribution_id',v_contrib,
    'event_id',v_event,'decision_id',v_decision,'node_id',v_node,
    'core',to_jsonb(v_core),'candidates',to_jsonb(v_cand),'warnings',to_jsonb(v_warn));
end; $function$;

-- 5. One approval. wa_word_review(approve) used to verify without publishing, so an approved word stayed hidden. Without a method it waits for clarification.
drop function public.wa_word_review(uuid, text);
create function public.wa_word_review(p_id uuid, p_action text, p_method text default null, p_value bigint default null)
returns text language plpgsql security definer set search_path to 'public' as $f$
declare w record; r jsonb;
begin
  if not public.rd_is_admin() then raise exception 'admin only'; end if;
  if p_action = 'approve' then
    select * into w from gematria_words where id = p_id for update;
    if not found then return 'not_found'; end if;
    if coalesce(w.is_encrypted, false) or w.space = 'private' then return 'private_not_published'; end if;
    if exists (select 1 from gematria_blocklist b where position(b.pattern in w.phrase) > 0) then return 'blocked'; end if;
    if p_value is not null or nullif(btrim(p_method), '') is not null then
      r := gematria_method_resolve_v1(w.phrase, p_value, p_method);
      if r->>'state' <> 'ok' then return 'method_check:' || (r->>'state'); end if;
    elsif nullif(btrim(w.other_method), '') is null then   -- no method known: it waits for clarification and is never published as regular
      update gematria_words set unverified_reason = 'method_missing', updated_at = now() where id = p_id and not coalesce(is_published, false);
      return 'method_missing';
    end if;
    if not fn_verify_gematria_word_engine(p_id) then return 'engine_failed'; end if;
    update gematria_words
       set is_published = true, other_method = coalesce(r->>'method', nullif(btrim(other_method), '')),
           unverified_reason = null, space = case when space = 'held' then 'core' else space end,
           visibility_reason = 'approved_by_admin', visibility_changed_at = now(), updated_at = now()
     where id = p_id;
    return 'approved';
  elsif p_action = 'reject' then
    update gematria_words set is_verified=false, visibility_reason='rejected_by_admin', visibility_changed_at=now() where id=p_id;
    return 'rejected';
  elsif p_action = 'delete' then
    delete from gematria_words where id=p_id;
    return 'deleted';
  end if;
  return 'noop';
end; $f$;
revoke all on function public.wa_word_review(uuid, text, text, bigint) from public, anon;
grant execute on function public.wa_word_review(uuid, text, text, bigint) to authenticated, service_role;

create or replace function public.resolve_word_review(p_id uuid, p_action text, p_edit text default null, p_by text default 'admin')
returns text language plpgsql security definer set search_path to 'public' as $f$
declare v record; v_phrase text; v_word uuid; v_res text; v_actor text; r jsonb;
begin
  if not public.rd_is_admin() then raise exception 'admin only'; end if;
  v_actor := auth.uid()::text;
  select * into v from public.word_review_queue where id = p_id for update;
  if not found then return 'not_found'; end if;
  if v.status <> 'pending' and p_action in ('approve','edit') then return 'already_decided:' || v.status; end if;
  v_phrase := btrim(coalesce(nullif(p_edit,''), v.extracted));
  if p_action in ('approve','edit') then
    if _word_is_spam(v_phrase) or v_phrase !~ '^[א-ת]+( [א-ת]+)*$' then return 'edit_needed'; end if;
    -- The claim travels with the queue row, so approving keeps the method. A claim the engine does not confirm is not stored as one.
    if v.flags ? 'claim' then r := gematria_method_resolve_v1(v_phrase, nullif(v.flags #>> '{claim,value}', '')::bigint, nullif(v.flags #>> '{claim,stated}', ''));
      if r->>'state' <> 'ok' then return 'method_check:' || (r->>'state'); end if; end if;
    select id into v_word from gematria_words where phrase = v_phrase limit 1;
    if v_word is null then select id into v_word from gematria_words where fn_normalize_for_calc(phrase) = fn_normalize_for_calc(v_phrase) limit 1; end if;
    if exists (select 1 from gematria_words where id = v_word and visibility_reason = 'rejected_by_admin') then return 'blocked_by_prior_admin_rejection'; end if;
    if v_word is null then
      insert into gematria_words (phrase, source, category, other_method, visibility_reason) values (v_phrase, coalesce(v.source, 'review'), 'רמזי כתבים', case when r->>'state' = 'ok' then r->>'method' end, 'pending_wa') returning id into v_word;
    end if;
    -- A method that is already recorded on the word stays; the claim's method fills an empty one.
    if r->>'state' = 'ok' and exists (select 1 from gematria_words where id = v_word and nullif(btrim(other_method), '') is null) then
      v_res := public.wa_word_review(v_word, 'approve', r->>'method', (r->>'value')::bigint);
    else v_res := public.wa_word_review(v_word, 'approve'); end if;
    if v_res <> 'approved' then return v_res; end if;
    update public.word_review_queue set status='approved', extracted=v_phrase, entity_word_id=v_word, decided_by=v_actor, decided_at=now(), updated_at=now() where id=p_id;
    return 'approved:queued:engine_verified=true';
  elsif p_action = 'reject' then
    update public.word_review_queue set status='rejected', decided_by=v_actor, decided_at=now() where id=p_id; return 'rejected';
  elsif p_action in ('block','hide') then
    update public.word_review_queue set status='blocked', decided_by=v_actor, decided_at=now() where id=p_id; return 'blocked';
  elsif p_action = 'merge' then
    update public.word_review_queue set status='merged', decided_by=v_actor, decided_at=now() where id=p_id; return 'merged';
  elsif p_action = 'delete' then
    delete from public.word_review_queue where id=p_id; return 'deleted';
  end if;
  return 'noop';
end; $f$;

-- 6. Readers. The recorded method also when it has no column (אותיות אחרי, משולש מילה): before, such a word was shown as «רגיל» with another number.
--    A word with no recorded method keeps its regular value and says so in the label. No consumer changes shape.
create or replace function public.gematria_word_method_value_v1(p_word_id uuid, p_method text default null)
returns table(method_key text, value bigint, label text) language sql stable security definer set search_path to 'public' as $f$
with g as (
  select w.* from public.gematria_words w
  where w.id = p_word_id and (w.is_encrypted = false or w.is_encrypted is null) and w.is_verified and w.is_published and public.gematria_public_word_eligible(w.id)
), req as (
  select coalesce(nullif(btrim(p_method), ''), nullif(btrim((select other_method from g)), '')) as k
), pick as (
  select gm.method_key, gm.db_column, gm.display_label as label from public.gematria_methods gm, req where gm.method_key = req.k and gm.active and gm.in_engine
  union all
  select 'רגיל', 'ragil', 'חישוב רגיל · שיטת הגילוי לא נרשמה' from req where req.k is null
)
select p.method_key, x.v, p.label from g, pick p
cross join lateral (select case when p.db_column is not null then (to_jsonb(g) ->> p.db_column)::bigint else public.fn_method_value(p.method_key, public.fn_normalize_for_calc(g.phrase)) end as v) x
where x.v is not null;
$f$;

-- 7. The two researchers ZURIEL chose (24.12.2026), in the public groups whose sender identity is proven. From this moment on only.
insert into public.researcher_publish_grants (contributor_id, channel, decision_ref)
select c.id, ch, 'ZURIEL 2026-12-24 · GEMATRIA_INTAKE_METHOD_337_20261224'
from public.contributors c cross join unnest(array['gilui-yomi', 'torat-haremez', 'blaze-888']) ch
where c.id in ('e4fc2c19-9669-49e5-9564-d27cc3558f67', 'd0fe09cd-ccc2-4f37-9c94-0de9e75e2b86');
do $c$ begin if (select count(*) from public.researcher_publish_grants where revoked_at is null) <> 6 then raise exception 'expected 6 grants'; end if; end $c$;
commit;
