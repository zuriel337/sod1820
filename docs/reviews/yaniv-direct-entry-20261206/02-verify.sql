-- READ-ONLY. Run before and after 01-apply.sql.
select 'stats' k, public.one_tree_stats() v;   -- before: axis_words 1911, findings_total 118 · after (words only): 1913, 118
select 'queue' k, id, status, decided_by from public.word_review_queue where id in ('f0a42947-1be7-42b1-baa8-6c92e2babf19','c0aa9c54-3ccd-4d5d-a440-85d4e185f237');
select 'words' k, phrase, is_verified, is_published, visibility_tier, source as credit, vip_source, visibility_reason, public.gematria_public_word_eligible(id) reader_eligible,
       public.fn_method_value('רגיל', phrase) regular, public.fn_method_value('מסתתר', phrase) mistater, public.fn_method_value('מסתתר גדול', phrase) mistater_gadol, notes
  from public.gematria_words where phrase in ('הימין נגד השמאל','הימין נגד השמאל תשפז');
select 'relations' k, value, method, a_phrase, b_phrase, status, engine_verified, source from public.relation_evidence where a_phrase in ('הימין נגד השמאל','חשך ואור','יעקב ועשו','המשיח יתגלה') and b_phrase in ('ביאת המשיח','תפילת עלינו לשבח','כח במרחשון התשפז') order by value, a_phrase;
select 'relations_for_1335' k, count(*) must_be_zero from public.relation_evidence where a_phrase = 'הימין נגד השמאל תשפז' or b_phrase = 'הימין נגד השמאל תשפז';
select 'anchor_nodes_unchanged' k, label, metadata->>'tier' tier from public.nodes where id in ('9e59d335-0e40-4646-817f-f683d30d6619','90d7c092-bd43-48c1-9dac-6f890095a666','749d39f0-c3b2-4126-bec3-64b9381cf9a6');
select 'ledger' k, subject_type, count(*) from public.decision_ledger where decision_type = 'owner_direct_sql_337' group by 2;
