-- Undoes 01-method-and-freshness.sql: every replacement in the opposite direction, and the result must be the text of package 20A to the letter.
begin;
create function pg_temp.once(p_src text, p_old text, p_new text, p_times int default 1) returns text language plpgsql as $f$ begin
  if (length(p_src) - length(replace(p_src, p_old, ''))) <> length(p_old) * p_times then raise exception 'anchor is not there exactly % time(s): %', p_times, left(p_old, 80); end if;
  return replace(p_src, p_old, p_new);
end $f$;
do $undo$ declare s text; r record; begin
  s := pg_get_functiondef('public.research_findings_list_v1(integer,integer,text)'::regprocedure);
  s := pg_temp.once(s, $t$'text', left(s.text, 600), 'method', s.method, 'origin'$t$, $t$'text', left(s.text, 600), 'origin'$t$);
  s := pg_temp.once(s, $t$coalesce(ro.engine_detail->>'method', ro.engine_detail->>'claimed_method') when c.source = 'words' then (select m.display_label from public.gematria_methods m where m.method_key = public.fn_research_word_method_v1(gw.other_method)) end as method$t$, $t$coalesce(ro.engine_detail->>'method', ro.engine_detail->>'claimed_method') end as method$t$);
  execute s;
  s := pg_get_functiondef('public.research_findings_v1(text,text)'::regprocedure);
  s := pg_temp.once(s, $t$jsonb_build_object('_sig', v_sig, '_mark', v_mark)$t$, $t$jsonb_build_object('_sig', v_sig)$t$);
  s := pg_temp.once(s, $t$if v_out->>'_sig' = v_sig and v_out->>'_mark' = v_mark then return v_out - '{_sig,_mark}'::text[]; end if;$t$, $t$if v_out is not null and v_out->>'_sig' = v_sig then return v_out - '_sig'; end if;$t$, 2);
  s := pg_temp.once(s, $t$    v_sig := v_sig || v_day::text;
    v_out := public.analytics_cache_get_v1(v_key, 'research_findings_v1');   -- in its first minute it is served as it is
    if v_out->>'_sig' = v_sig and (v_out->>'generated_at')::timestamptz > now() - interval '1 minute' then return v_out - '{_sig,_mark}'::text[]; end if;
    v_mark := public.fn_research_findings_mark_v1();
$t$, E'    v_sig := v_sig || v_day::text;\n');
  s := pg_temp.once(s, E'  v_sig text;\n  v_mark text;\n', E'  v_sig text;\n');
  execute s;
  s := pg_get_functiondef('public.fn_research_finding_records_v1(integer)'::regprocedure);
  s := pg_temp.once(s, $t$from gw cross join lateral public.gematria_word_method_value_v1(gw.id, null) mv where gw.method is not null
    union all   -- a source of a stated finding; the method was not registered, so it brings no approval, check or publication of the value
    select 'words', 'words:' || bare.id, bare.contribution, bare.created_at, bare.cid, backed.k, false, false, false, false, null, false, p_number is null or backed.v = p_number
      from bare join backed using (id)
    union all   -- the expression itself: approved and public, under no number
    select 'words', 'words:' || bare.id, bare.contribution, bare.created_at, bare.cid, bare.own, false, false, true, false, bare.node_id, true, true
      from bare where p_number is null and not exists (select 1 from backed where backed.id = bare.id)$t$, 'from gw cross join lateral public.gematria_word_method_value_v1(gw.id, null) mv');
  s := pg_temp.once(s, $t$  ), said as materialized (   -- an expression and a value, as a public source itself states them
    select public.fn_research_claim_uid(case when ro.expression is not null and ro.value is not null then ro.expression || '=' || ro.value else ro.statement end) as k from ro
    union select public.fn_research_claim_uid(co.pair) from co where co.pair is not null
    union select parts.k from parts
  ), bare as materialized (   -- expressions with no registered method: no value is assumed for them
    select gw.*, 'phrase:' || coalesce(nullif(public.fn_research_claim_uid(gw.phrase), ''), gw.id::text) as own from gw where gw.method is null and public.gematria_public_word_eligible(gw.id)
  ), backed as materialized (   -- and those of them that a source states with a value the engine gives them
    select distinct bare.id, said.k, v from bare cross join lateral unnest(bare.all_values) v join said on said.k = public.fn_research_claim_uid(bare.phrase || '=' || v)
  ), base as materialized ($t$, '  ), base as materialized (');
  s := pg_temp.once(s, 'select g.id, g.phrase, g.all_values, public.fn_research_word_method_v1(g.other_method) as method, g.created_at,', 'select g.id, g.phrase, g.created_at,');
  execute s;
  for r in select * from (values ('fn_research_finding_records_v1(integer)', '9dc17bba9b5ae732d89e4f89fbe7b687'), ('research_findings_v1(text,text)', '49e26e0a8efd715d74e0810f7982ff99'),
    ('research_findings_list_v1(integer,integer,text)', '522ef78a704382bdbff28b7665b00278')) x(f, h) loop
    if (select md5(prosrc) from pg_proc where oid = to_regprocedure('public.' || r.f)) <> r.h then raise exception 'not the text of package 20A: %', r.f; end if;
  end loop;
end $undo$;
drop function public.fn_research_word_method_v1(text);
drop function public.fn_research_findings_mark_v1();
delete from public.analytics_cache where producer = 'research_findings_v1';
commit;
