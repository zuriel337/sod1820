-- CANDIDATE — NOT APPLIED. Needs ZURIEL's exact approval of THIS file (CLAUDE.md §0.4: DB write via execute_sql).
-- Yaniv's two gematria expressions + six engine-verified findings, using ONLY objects that already exist in production.
-- No new function, no permission change, no RLS change. One DO block = one transaction: any failed guard raises and NOTHING is written.
-- Mirrors what resolve_word_review(approve) does (wa_add_word -> fn_verify_gematria_word_engine -> visibility_reason='approved_by_admin')
-- and what was done for Yaniv's earlier public words (source = credit name, is_published, visibility_tier 3, "גילוי מאת …").
-- Not included on purpose: R7 (מקדש יורד משמים מסתתר ↔ המשיח יתגלה מסתתר) — the table has no per-side method column, so a non-regular B side would be shown as regular.
do $oa$
declare
  v_credit constant text := 'יניב לוי';
  v_actor  constant text := 'zuriel-approved-sql-337-20261206';
  r record; w uuid; v_res text; v_ok boolean; v_n int; v_rel text; v_calc_a int; v_calc_b int; v_before jsonb := public.one_tree_stats(); v_after jsonb;
begin
  -- ---- guards: exact objects and clean baseline
  if (select count(*) from public.word_review_queue where status = 'pending' and flags->>'vip_source' = v_credit and source = 'wa-vip'
        and id in ('f0a42947-1be7-42b1-baa8-6c92e2babf19','c0aa9c54-3ccd-4d5d-a440-85d4e185f237')) <> 2 then raise exception 'guard: queue items are not exactly the two pending Yaniv items'; end if;
  if exists (select 1 from public.gematria_words where phrase in ('הימין נגד השמאל','הימין נגד השמאל תשפז')) then raise exception 'guard: a word already exists (duplicate prevention)'; end if;
  if not exists (select 1 from public.contributors where slug = 'yaniv-levi' and display_name = v_credit and active and merged_into is null and not coalesce(locked, false) and coalesce(dossier_settings->>'visibility', 'public') = 'public') then raise exception 'guard: public contributor yaniv-levi not found'; end if;
  if exists (select 1 from public.relation_evidence where a_phrase in ('הימין נגד השמאל','חשך ואור','יעקב ועשו','המשיח יתגלה') and b_phrase in ('ביאת המשיח','תפילת עלינו לשבח','כח במרחשון התשפז')) then raise exception 'guard: a relation already exists (duplicate prevention)'; end if;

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

  -- ---- S3: six findings, every value recomputed by the canonical engine on BOTH sides; B side is the regular method
  for r in select * from (values
      ('מסתתר','הימין נגד השמאל','ביאת המשיח',776), ('מסתתר','חשך ואור','ביאת המשיח',776), ('מסתתר','יעקב ועשו','ביאת המשיח',776),
      ('מסתתר גדול','הימין נגד השמאל','תפילת עלינו לשבח',1426), ('מסתתר גדול','הימין נגד השמאל','כח במרחשון התשפז',1426), ('מסתתר','המשיח יתגלה','תפילת עלינו לשבח',1426)
    ) t(m, a, b, v) loop
    v_calc_a := public.fn_method_value(r.m, r.a); v_calc_b := public.fn_method_value('רגיל', r.b);
    if v_calc_a is distinct from r.v or v_calc_b is distinct from r.v then raise exception 'engine mismatch % % % (% / %)', r.m, r.a, r.b, v_calc_a, v_calc_b; end if;
    if (select count(*) from public.gematria_words g where g.phrase in (r.a, r.b) and g.is_verified and g.is_published and not coalesce(g.is_encrypted, false)) <> 2 then raise exception 'endpoint not verified+published: % / %', r.a, r.b; end if;
    select relation_type into v_rel from public.method_semantics where method = r.m limit 1;
    insert into public.relation_evidence (relation_type, method, a_phrase, b_phrase, value, note, source, engine_verified, status, updated_at)
    values (coalesce(v_rel, 'unknown'), r.m, r.a, r.b, r.v, r.a || ' ב' || r.m || ' = ' || r.v || ' = ' || r.b || ' ברגיל (מאומת במנוע; אושר ע״י בעל האתר 6.12.2026)', 'vip', true, 'confirmed', now())
    on conflict (method, a_phrase, b_phrase) do nothing;
    get diagnostics v_n = row_count; if v_n <> 1 then raise exception 'relation not inserted (duplicate): % %', r.m, r.a; end if;
    insert into public.decision_ledger (decision_type, subject_type, subject_ref, candidate, domain, created_by_agent, evidence, human_decision, human_reason, decided_by, result_ref, status)
    values ('owner_direct_sql_337', 'relation_evidence', md5(r.m || '|' || r.a || '|' || r.b), jsonb_build_object('method', r.m, 'a', r.a, 'b', r.b, 'b_method', 'רגיל', 'value', r.v), 'relation_confirmation', 'claude',
            jsonb_build_object('basis', 'ZURIEL explicit approval of this exact SQL (CLAUDE.md 0.4)', 'engine_a', v_calc_a, 'engine_b', v_calc_b), 'approve', 'confirm engine-verified relation', 'ZURIEL', jsonb_build_object('value', r.v), 'executed');
  end loop;

  -- ---- readback guard: statistics must have moved exactly as expected
  v_after := public.one_tree_stats();
  if (v_after->>'axis_words')::int <> (v_before->>'axis_words')::int + 2 or (v_after->>'findings_total')::int <> (v_before->>'findings_total')::int + 6 then
    raise exception 'statistics guard: before % after %', v_before, v_after; end if;
end
$oa$;
