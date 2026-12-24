-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4).
-- After package 20A (#1808: files 01, 03 and 04 of research-activity-layers-337-20261224), before any page is connected to the readers.
-- ZURIEL 24.12.2026: an expression without a method must not disappear from the administrator's follow-up, and must not be counted under a wrong number.
--
-- 1. Method. gematria_word_method_value_v1 answers with the regular value when no method is registered. The readers no longer take that answer for a word that has none:
--      a) another public source states this very expression with a value the engine gives it: the word is one more source of that finding. It adds no approval, no check
--         and no publication to the value, because none was recorded for a method.
--      b) nobody states a value: one finding, the expression itself, counted once in the total and for its researcher, under no number.
--    The moment a method is registered the same word is read with its value. The count stays one.
-- 2. Freshness. The stored answer lived 10 minutes. After its first minute it is served only while nothing it counts has changed, so an approval or a publication
--    is in every total within a minute, whoever wrote it. A number's own answer was never stored.
-- 3. The list says the method of every evidence. A word without one says null.
-- No new permission: the two new functions are internal. No table, no trigger, no data change. No visitor function changes its name, arguments or existing fields.
begin;
do $gate$ declare r record; begin
  if to_regprocedure('public.fn_research_word_method_v1(text)') is not null then raise exception 'already applied'; end if;
  for r in select * from (values ('fn_research_finding_records_v1(integer)', '9dc17bba9b5ae732d89e4f89fbe7b687'), ('research_findings_v1(text,text)', '49e26e0a8efd715d74e0810f7982ff99'),
    ('research_findings_list_v1(integer,integer,text)', '522ef78a704382bdbff28b7665b00278')) x(f, h) loop
    if to_regprocedure('public.' || r.f) is null or (select md5(prosrc) from pg_proc where oid = to_regprocedure('public.' || r.f)) <> r.h then raise exception 'drift or missing: %', r.f; end if;
  end loop;
end $gate$;

-- The registered method of a word, or null. The one place that says "no method"; it never answers "regular" instead.
create function public.fn_research_word_method_v1(p_registered text)
returns text
language sql
stable
as $function$
  select m.method_key from public.gematria_methods m where m.method_key = nullif(btrim(p_registered), '') and m.active and m.in_engine and m.db_column is not null
$function$;

-- A short mark of everything the stored totals are made of. Two equal marks mean the same answer. A link added in the tree without any other change is seen when the 10 minutes end.
create function public.fn_research_findings_mark_v1()
returns text
language sql
stable
as $function$
  select md5(concat_ws('|', (select concat_ws(',', count(*), max(created_at)) from public.research_objects), (select max(occurred_at) from public.research_object_revisions),
    (select concat_ws(',', count(*), max(updated_at), count(*) filter (where is_verified and is_published), count(other_method)) from public.gematria_words),
    (select concat_ws(',', count(*), max(updated_at)) from public.research_contributions where origin in ('whatsapp_group', 'beit_midrash', 'number', 'els', 'community', 'forum')),
    (select count(*) from public.els_records where status = 'published' and visibility = 'public'),
    (select concat_ws(',', count(private_reason), count(*) filter (where status in ('off', 'hidden')), count(*) filter (where status = 'live')) from public.channel_updates),
    (select count(held_at) from public.channel_update_group_proof)))
$function$;
revoke all on function public.fn_research_word_method_v1(text), public.fn_research_findings_mark_v1() from public, anon, authenticated;

create function pg_temp.once(p_src text, p_old text, p_new text, p_times int default 1) returns text language plpgsql as $f$ begin
  if (length(p_src) - length(replace(p_src, p_old, ''))) <> length(p_old) * p_times then raise exception 'anchor is not there exactly % time(s): %', p_times, left(p_old, 80); end if;
  return replace(p_src, p_old, p_new);
end $f$;

do $patch$ declare s text; begin
  -- the records
  s := pg_get_functiondef('public.fn_research_finding_records_v1(integer)'::regprocedure);
  s := pg_temp.once(s, 'select g.id, g.phrase, g.created_at,', 'select g.id, g.phrase, g.all_values, public.fn_research_word_method_v1(g.other_method) as method, g.created_at,');
  s := pg_temp.once(s, '  ), base as materialized (', $t$  ), said as materialized (   -- an expression and a value, as a public source itself states them
    select public.fn_research_claim_uid(case when ro.expression is not null and ro.value is not null then ro.expression || '=' || ro.value else ro.statement end) as k from ro
    union select public.fn_research_claim_uid(co.pair) from co where co.pair is not null
    union select parts.k from parts
  ), bare as materialized (   -- expressions with no registered method: no value is assumed for them
    select gw.*, 'phrase:' || coalesce(nullif(public.fn_research_claim_uid(gw.phrase), ''), gw.id::text) as own from gw where gw.method is null and public.gematria_public_word_eligible(gw.id)
  ), backed as materialized (   -- and those of them that a source states with a value the engine gives them
    select distinct bare.id, said.k, v from bare cross join lateral unnest(bare.all_values) v join said on said.k = public.fn_research_claim_uid(bare.phrase || '=' || v)
  ), base as materialized ($t$);
  s := pg_temp.once(s, 'from gw cross join lateral public.gematria_word_method_value_v1(gw.id, null) mv', $t$from gw cross join lateral public.gematria_word_method_value_v1(gw.id, null) mv where gw.method is not null
    union all   -- a source of a stated finding; the method was not registered, so it brings no approval, check or publication of the value
    select 'words', 'words:' || bare.id, bare.contribution, bare.created_at, bare.cid, backed.k, false, false, false, false, null, false, p_number is null or backed.v = p_number
      from bare join backed using (id)
    union all   -- the expression itself: approved and public, under no number
    select 'words', 'words:' || bare.id, bare.contribution, bare.created_at, bare.cid, bare.own, false, false, true, false, bare.node_id, true, true
      from bare where p_number is null and not exists (select 1 from backed where backed.id = bare.id)$t$);
  execute s;

  -- the totals: the stored answer
  s := pg_get_functiondef('public.research_findings_v1(text,text)'::regprocedure);
  s := pg_temp.once(s, E'  v_sig text;\n', E'  v_sig text;\n  v_mark text;\n');
  s := pg_temp.once(s, E'    v_sig := v_sig || v_day::text;\n', $t$    v_sig := v_sig || v_day::text;
    v_out := public.analytics_cache_get_v1(v_key, 'research_findings_v1');   -- in its first minute it is served as it is
    if v_out->>'_sig' = v_sig and (v_out->>'generated_at')::timestamptz > now() - interval '1 minute' then return v_out - '{_sig,_mark}'::text[]; end if;
    v_mark := public.fn_research_findings_mark_v1();
$t$);
  s := pg_temp.once(s, $t$if v_out is not null and v_out->>'_sig' = v_sig then return v_out - '_sig'; end if;$t$, $t$if v_out->>'_sig' = v_sig and v_out->>'_mark' = v_mark then return v_out - '{_sig,_mark}'::text[]; end if;$t$, 2);
  s := pg_temp.once(s, $t$jsonb_build_object('_sig', v_sig)$t$, $t$jsonb_build_object('_sig', v_sig, '_mark', v_mark)$t$);
  execute s;

  -- the list: the method of a word, beside its evidence
  s := pg_get_functiondef('public.research_findings_list_v1(integer,integer,text)'::regprocedure);
  s := pg_temp.once(s, $t$coalesce(ro.engine_detail->>'method', ro.engine_detail->>'claimed_method') end as method$t$,
    $t$coalesce(ro.engine_detail->>'method', ro.engine_detail->>'claimed_method') when c.source = 'words' then (select m.display_label from public.gematria_methods m where m.method_key = public.fn_research_word_method_v1(gw.other_method)) end as method$t$);
  s := pg_temp.once(s, $t$'text', left(s.text, 600), 'origin'$t$, $t$'text', left(s.text, 600), 'method', s.method, 'origin'$t$);
  execute s;
end $patch$;
delete from public.analytics_cache where producer = 'research_findings_v1';   -- its own stored answers only
do $grants$ begin
  if has_function_privilege('anon', 'public.fn_research_finding_records_v1(integer)', 'execute') or has_function_privilege('authenticated', 'public.fn_research_finding_records_v1(integer)', 'execute')
     or not has_function_privilege('anon', 'public.research_findings_v1(text,text)', 'execute') or not has_function_privilege('anon', 'public.research_findings_list_v1(integer,integer,text)', 'execute') then raise exception 'grant drift'; end if;
end $grants$;
commit;
