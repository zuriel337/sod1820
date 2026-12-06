-- CANDIDATE — NOT APPLIED. Needs ZURIEL's exact approval of THIS file (CLAUDE.md §0.4: DB write via execute_sql).
-- WORDS ONLY (ZURIEL 6.12.2026: "רק את שני הביטויים"): Yaniv's two gematria expressions, using ONLY objects that already exist in production. No relations/findings.
-- No new function, no permission change, no RLS change. One DO block = one transaction: any failed guard raises and NOTHING is written.
-- Mirrors what resolve_word_review(approve) does (wa_add_word -> fn_verify_gematria_word_engine -> visibility_reason='approved_by_admin')
-- and what was done for Yaniv's earlier public words (source = credit name, is_published, visibility_tier 3, "גילוי מאת …").
-- Not included on purpose: any relation/finding (6 candidate findings stay in 01-apply.sql, not to be applied).
do $oa$
declare
  v_credit constant text := 'יניב לוי';
  v_actor  constant text := 'zuriel-approved-sql-337-20261206';
  r record; w uuid; v_res text; v_ok boolean; v_n int; v_before jsonb := public.one_tree_stats(); v_after jsonb;
begin
  -- ---- guards: exact objects and clean baseline
  if (select count(*) from public.word_review_queue where status = 'pending' and flags->>'vip_source' = v_credit and source = 'wa-vip'
        and id in ('f0a42947-1be7-42b1-baa8-6c92e2babf19','c0aa9c54-3ccd-4d5d-a440-85d4e185f237')) <> 2 then raise exception 'guard: queue items are not exactly the two pending Yaniv items'; end if;
  if exists (select 1 from public.gematria_words where phrase in ('הימין נגד השמאל','הימין נגד השמאל תשפז')) then raise exception 'guard: a word already exists (duplicate prevention)'; end if;
  if not exists (select 1 from public.contributors where slug = 'yaniv-levi' and display_name = v_credit and active and merged_into is null and not coalesce(locked, false) and coalesce(dossier_settings->>'visibility', 'public') = 'public') then raise exception 'guard: public contributor yaniv-levi not found'; end if;

  -- ---- S1+S2: approve, verify in the engine, credit and publish — each word separately
  for r in select id, extracted, case extracted when 'הימין נגד השמאל תשפז' then 'מקור ציטוט (נמסר ע״י בעל האתר, לא נבדק במנוע): דניאל יב׳ 12' end as citation
           from public.word_review_queue where id in ('f0a42947-1be7-42b1-baa8-6c92e2babf19','c0aa9c54-3ccd-4d5d-a440-85d4e185f237') order by extracted loop
    v_res := public.wa_add_word(r.extracted, 'wa-vip', null);
    if v_res = 'possible_variant_queued' then
      -- The identity gate treats "…תשפז" as a POSSIBLE_VARIANT of the first expression once that exists (human_gate_required).
      -- The owner's explicit approval of this file IS that human decision: insert exactly what wa_add_word inserts for a NEW word.
      insert into public.gematria_words (phrase, ragil, misratar, miluy, kadmi, gadol, siduri, atbash, albam, ribua, is_verified, source, category, notes, visibility_reason)
      values (r.extracted, ragil_calc(r.extracted), mistater_calc(r.extracted), miluy_calc(r.extracted), kadmi_calc(r.extracted), gadol_calc(r.extracted), siduri_calc(r.extracted), atbash_calc(r.extracted), albam_calc(r.extracted), ribua_calc(r.extracted), false, 'wa-vip', 'קבוצת וואטסאפ', null, 'pending_wa');
      v_res := 'queued';
    end if;
    if v_res <> 'queued' then raise exception 'wa_add_word(%) returned %', r.extracted, v_res; end if;
    select id into w from public.gematria_words where phrase = r.extracted;
    v_ok := public.fn_verify_gematria_word_engine(w);
    if v_ok is not true then raise exception 'engine verification failed for %', r.extracted; end if;
    update public.gematria_words set is_published = true, visibility_tier = 3, source = v_credit, vip_source = v_credit, visibility_reason = 'approved_by_admin', visibility_changed_at = now(),
      notes = concat_ws(E'\n', nullif(notes, ''), 'גילוי מאת ' || v_credit || ' (מקור קליטה: wa-vip); אושר ופורסם 6.12.2026', r.citation) where id = w;
    update public.word_review_queue set status = 'approved', decided_by = v_actor, decided_at = now(), updated_at = now() where id = r.id and status = 'pending';
    get diagnostics v_n = row_count; if v_n <> 1 then raise exception 'queue item % not updated', r.id; end if;
    if not public.gematria_public_word_eligible(w) then raise exception 'word % is not reader-eligible after publish', r.extracted; end if;
    insert into public.decision_ledger (decision_type, subject_type, subject_ref, candidate, domain, created_by_agent, evidence, human_decision, human_reason, decided_by, result_ref, status)
    values ('owner_direct_sql_337', 'gematria_words', w::text, jsonb_build_object('phrase', r.extracted, 'credit', v_credit, 'intake_source', 'wa-vip', 'queue_id', r.id), 'word_approval', 'claude',
            jsonb_build_object('basis', 'ZURIEL explicit approval of this exact SQL (CLAUDE.md 0.4)', 'sql_file', 'docs/reviews/yaniv-direct-entry-20261206/01-apply.sql'), 'approve', 'approve + credit + publish (Yaniv)', 'ZURIEL', jsonb_build_object('word_id', w, 'is_published', true, 'tier', 3), 'executed');
  end loop;

  -- ---- readback guard: statistics must have moved exactly as expected
  v_after := public.one_tree_stats();
  if (v_after->>'axis_words')::int <> (v_before->>'axis_words')::int + 2 or (v_after->>'findings_total')::int <> (v_before->>'findings_total')::int then
    raise exception 'statistics guard: before % after %', v_before, v_after; end if;
end
$oa$;
