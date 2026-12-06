-- READ-ONLY readback for the Yaniv route (no writes). Run before and after the tickets.
select 'stats' k, public.one_tree_stats() v;
select 'queue' k, id::text, status from public.word_review_queue where id in ('f0a42947-1be7-42b1-baa8-6c92e2babf19','c0aa9c54-3ccd-4d5d-a440-85d4e185f237');
select 'words' k, phrase, is_verified, is_published, visibility_tier, source, vip_source, public.gematria_public_word_eligible(id) public_eligible from public.gematria_words where phrase in ('הימין נגד השמאל','הימין נגד השמאל תשפז');
select 'relations' k, value, method, a_method, b_method, a_phrase, b_phrase, status, engine_verified from public.relation_evidence where value in (776,1426,1335) order by value, updated_at desc;
select 'anchor_unchanged' k, label, metadata->>'tier' tier, is_active from public.nodes where id in ('9e59d335-0e40-4646-817f-f683d30d6619','90d7c092-bd43-48c1-9dac-6f890095a666','749d39f0-c3b2-4126-bec3-64b9381cf9a6');
select 'number_page_evidence' k, v, jsonb_array_length(public.fn_number_dossier(v)->'evidence') n from (values (776),(1426),(1335)) t(v);
