-- PROPOSAL ONLY. NOT APPLIED. Needs explicit owner approval for this exact file and SHA (CLAUDE.md 0.4).
-- post-units-337, file 1 of 1: the marked discovery units of a post become findings in the one findings store (public.research_objects).
--
--   fn_post_units_v1            reads the units a writer marked in a post's stored HTML (pure; no table)
--   fn_post_unit_claims_v1      reads the gematria claims written inside one unit (pure; no table)
--   fn_post_is_public_v1        is this post public: the rule of fn_research_open_findings_v1, for one post
--   fn_post_unit_row_says_v1    does a row of another writer state the same claims (expression, method, value) as a unit
--   post_unit_intake_v1         a post's units -> PRIVATE CANDIDATES, each claim checked by gematria_method_resolve_v1. It never approves and never opens.
--                               A row of another writer is used for a unit only when its segment and its claims are proven equal; a doubt waits for a decision.
--   trg_post_unit_intake_v1     runs the intake after a post is saved or deleted. A failure or a timeout of the intake never stops the save.
--   admin_post_unit_publish_v1  the owner's one act: approve, open, mark as published and (when asked) place on the number, through the
--                               existing functions only, with one receipt the existing desk can undo.
--   admin_post_unit_decide_v1   the owner's answer to such a doubt: the same finding, or a separate one. It never approves, opens or publishes.
--
-- No table, column, index, policy or stored row is added or changed by this file. Existing posts are not read by it: a post is read when it is next saved.
-- New permission: authenticated may call admin_post_unit_publish_v1 and admin_post_unit_decide_v1 (the first line of each refuses everyone but an
-- administrator). service_role may call post_unit_intake_v1.
-- The file may be applied again: it replaces its own eight functions and two triggers and touches nothing else.
-- Rollback: 01-intake.rollback.sql (the functions and triggers go; every row stays as it is).
begin;
set local lock_timeout = '5s';

do $gate$
declare
  x text;
  v_rule text;
begin
  foreach x in array array['public.posts', 'public.research_objects', 'public.research_object_revisions', 'public.word_review_queue', 'public.contributors', 'public.nodes',
                           'public.decision_ledger', 'public.gematria_methods', 'public.research_objects_source_ref_base_idx'] loop
    if to_regclass(x) is null then raise exception 'post-units: % is missing', x; end if;
  end loop;
  foreach x in array array['public.gematria_method_resolve_v1(text,bigint,text)', 'public.fn_normalize_for_calc(text)', 'public.rd_is_admin()',
                           'public.fn_research_open_findings_v1()', 'public.fn_research_source_uid(text)', 'public.fn_research_claim_uid(text)',
                           'public.admin_research_review(uuid,text,text,boolean)', 'public.admin_research_set_publication_v1(uuid,boolean,text)',
                           'public.admin_research_attach_existing_graph_node_v1(uuid,uuid,text)', 'public.admin_material_bulk_v1(text,uuid[],jsonb,text)'] loop
    if to_regprocedure(x) is null then raise exception 'post-units: % is missing', x; end if;
  end loop;
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'research_objects' and column_name = 'private_reason') then
    raise exception 'post-units: research_objects.private_reason is missing';
  end if;
  -- fn_post_is_public_v1 below repeats the reader's rule for one post. If the reader's rule is no longer this text, this file is out of date and must not be applied.
  v_rule := regexp_replace(pg_get_functiondef('public.fn_research_open_findings_v1()'::regprocedure), '\s+', ' ', 'g');
  if position($rule$select 'posts:' || post.id::text from public.posts post where nullif(btrim(post.slug), '') is not null and not coalesce(post.home_hidden, false) and not coalesce(post.tags, '{}') && array['טיוטה', 'פורום'] and coalesce(lower(post.source), '') not in ('gpt-draft', 'web') and post.date <= now())$rule$ in v_rule) = 0 then
    raise exception 'post-units: the public-post rule of fn_research_open_findings_v1 changed; fn_post_is_public_v1 must be brought in line first';
  end if;
end $gate$;

-- 1. The units of a post -------------------------------------------------------------------------------------------------------------------
-- A unit is an element whose opening tag carries data-sod-unit="X" and id="X" with the same X. X is an authored, stable id.
-- The content is HTML as it is stored and need not be well formed, so no XML parser is used: the end of an element is found by counting the
-- opening and closing tags of its own tag name. Quoted attribute values are read whole, so a ">" or an attribute name inside a value is not markup.
-- One row for everything that looks like a unit. A refused one comes back with its problem and no body:
--   id_invalid     X is not an id of the allowed form (^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$)
--   id_reserved    X is "a" or "batch" and digits. fn_research_source_uid drops such an ending from an address, so the address would not name the unit
--   id_mismatch    the element's id is missing or is not X
--   id_not_unique  id="X" is written more than once in the content; capital and small letters count as the same, as in fn_research_source_uid
--   hidden         the element itself carries hidden or aria-hidden="true"
--   not_closed     the element never closes
-- body is the unit's own inside: a unit nested in it is cut out, so its claims belong to the inner unit only.
-- in_stack: the unit is, or lies inside, an element that carries both data-sod-update-stack and data-reading-timeline (the World reader's rule for an authored unit).
create or replace function public.fn_post_units_v1(p_content text)
returns table(unit_id text, title_id text, label text, added_on text, body text, problem text, in_stack boolean)
language plpgsql
immutable
set search_path to 'public', 'pg_temp'
as $function$
declare
  c_rest constant text := $re$(?:[^<>"']|"[^"]*"|'[^']*')*$re$;   -- the rest of a tag, quoted values whole
  c_mark constant text := '<[A-Za-z][A-Za-z0-9]*' || c_rest || $re$\s(?:data-sod-unit\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>]+)|data-sod-update-stack(?=[\s=/>]))$re$ || c_rest || '>';
  c_attr constant text := $re$\s([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?$re$;
  c_id constant text := '^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$';
  v_len int := length(coalesce(p_content, ''));
  v_from int := 1; v_pos int; v_tag text; v_name text; v_attrs jsonb; v_x text; v_rest text; v_pat text;
  v_toks text[]; v_pieces text[]; v_depth int; v_off int; v_out int; v_end int;
  a_start int[] := '{}'; a_in int[] := '{}'; a_out int[] := '{}'; a_end int[] := '{}';
  a_id text[] := '{}'; a_problem text[] := '{}'; a_title text[] := '{}';
  s_start int[] := '{}'; s_end int[] := '{}';
  n int := 0; i int; j int; k int; v_cur int; v_body text; v_tid text; v_p int; v_t text; v_q int; v_html text;
begin
  if p_content is null or position('data-sod-unit' in lower(p_content)) = 0 then return; end if;

  loop
    v_pos := regexp_instr(p_content, c_mark, v_from, 1, 0, 'i');
    exit when v_pos = 0;
    v_tag := regexp_substr(p_content, c_mark, v_pos, 1, 'i');
    v_from := v_pos + length(v_tag);
    v_name := lower(substring(v_tag from '^<([A-Za-z][A-Za-z0-9]*)'));
    select coalesce(jsonb_object_agg(lower(t.m[1]), coalesce(t.m[2], t.m[3], t.m[4], '') order by t.ord desc), '{}'::jsonb) into v_attrs
      from regexp_matches(v_tag, c_attr, 'g') with ordinality as t(m, ord);   -- written first wins, as in a browser

    -- where this element ends
    v_rest := substr(p_content, v_from);
    v_pat := '<(/?)' || v_name || $re$(?=[\s/>])$re$ || c_rest || '>';
    v_toks := array(select t.m[1] from regexp_matches(v_rest, '(' || v_pat || ')', 'gi') with ordinality as t(m, ord) order by t.ord);
    v_pieces := regexp_split_to_array(v_rest, v_pat, 'i');
    v_depth := 1; v_off := 0; v_out := null; v_end := null;
    for k in 1 .. coalesce(cardinality(v_toks), 0) loop
      v_off := v_off + length(v_pieces[k]);
      if v_toks[k] like '</%' then v_depth := v_depth - 1; else v_depth := v_depth + 1; end if;
      if v_depth = 0 then v_out := v_from + v_off; v_end := v_out + length(v_toks[k]); exit; end if;
      v_off := v_off + length(v_toks[k]);
    end loop;

    if v_attrs ? 'data-sod-update-stack' and v_attrs ? 'data-reading-timeline' then
      s_start := s_start || v_pos; s_end := s_end || coalesce(v_end, v_len + 1);   -- an element that never closes holds everything after it
    end if;
    continue when not (v_attrs ? 'data-sod-unit');

    v_x := v_attrs->>'data-sod-unit';
    n := n + 1;
    a_start := a_start || v_pos; a_in := a_in || v_from; a_out := a_out || v_out; a_end := a_end || v_end;
    a_id := a_id || left(v_x, 121);
    a_title := a_title || case when v_attrs->>'aria-labelledby' ~ '^[A-Za-z0-9][A-Za-z0-9_.:-]{0,160}$' then v_attrs->>'aria-labelledby' end;
    a_problem := a_problem || case
      when v_x !~ c_id then 'id_invalid'
      when v_x ~ '^(batch|a)[0-9]+$' then 'id_reserved'
      when coalesce(v_attrs->>'id', '') <> v_x then 'id_mismatch'
      when regexp_count(p_content, $re$\s[iI][dD]\s*=\s*(?:"$re$ || v_x || $re$"|'$re$ || v_x || $re$'|$re$ || v_x || $re$(?=[\s/>]))$re$, 1, 'i') <> 1 then 'id_not_unique'
      when v_attrs ? 'hidden' or lower(coalesce(v_attrs->>'aria-hidden', '')) = 'true' then 'hidden'
      when v_out is null then 'not_closed' end;
  end loop;

  for i in 1 .. n loop
    unit_id := a_id[i]; problem := a_problem[i]; title_id := null; label := null; added_on := null; body := null;
    in_stack := exists (select 1 from generate_subscripts(s_start, 1) s where s_start[s] <= a_start[i] and a_start[i] < s_end[s]);
    if problem is not null then return next; continue; end if;

    -- the unit's own inside, without the units nested in it
    v_cur := a_in[i]; v_body := '';
    for j in i + 1 .. n loop
      exit when a_start[j] >= a_out[i];
      if a_start[j] >= v_cur then
        v_body := v_body || substr(p_content, v_cur, a_start[j] - v_cur);
        v_cur := least(coalesce(a_end[j], a_out[i]), a_out[i]);
      end if;
    end loop;
    v_body := v_body || substr(p_content, v_cur, a_out[i] - v_cur);
    body := v_body;

    -- the heading: the element the unit names as its title, else its first h2 or h3
    title_id := a_title[i]; v_html := null;
    if title_id is not null then
      v_tid := replace(title_id, '.', '\.');
      v_pat := '<[A-Za-z][A-Za-z0-9]*' || c_rest || $re$\s[iI][dD]\s*=\s*(?:"$re$ || v_tid || $re$"|'$re$ || v_tid || $re$')$re$ || c_rest || '>';
      v_p := regexp_instr(v_body, v_pat);
      if v_p > 0 then
        v_t := regexp_substr(v_body, v_pat, v_p);
        v_q := regexp_instr(substr(v_body, v_p + length(v_t)), '</' || substring(v_t from '^<([A-Za-z][A-Za-z0-9]*)') || '\s*>', 1, 1, 0, 'i');
        if v_q > 0 then v_html := substr(v_body, v_p + length(v_t), v_q - 1); end if;
      end if;
    end if;
    if v_html is null then
      v_pat := $re$<h[23](?=[\s>])$re$ || c_rest || '>';
      v_p := regexp_instr(v_body, v_pat, 1, 1, 0, 'i');
      if v_p > 0 then
        v_t := regexp_substr(v_body, v_pat, v_p, 1, 'i');
        v_q := regexp_instr(substr(v_body, v_p + length(v_t)), '</h[23]\s*>', 1, 1, 0, 'i');
        if v_q > 0 then v_html := substr(v_body, v_p + length(v_t), v_q - 1); end if;
      end if;
    end if;
    label := nullif(left(btrim(regexp_replace(replace(replace(replace(replace(replace(replace(replace(replace(
      regexp_replace(coalesce(v_html, ''), '<[^>]*>', '', 'g'),
      '&nbsp;', ' '), chr(160), ' '), '&quot;', '"'), '&#39;', ''''), '&apos;', ''''), '&lt;', '<'), '&gt;', '>'), '&amp;', '&'), '\s+', ' ', 'g')), 200), '');

    -- the date the writer wrote, exactly as written; never a date of our own
    added_on := (regexp_match(v_body, $re$<time(?=\s)$re$ || c_rest || $re$\sdatetime\s*=\s*["']([0-9]{4}-[0-9]{2}-[0-9]{2})["']$re$, 'i'))[1];
    return next;
  end loop;
end
$function$;

-- 2. The claims written in a unit -----------------------------------------------------------------------------------------------------------
-- One row for each tag that carries data-expression, in the order written. The attributes may come in any order.
create or replace function public.fn_post_unit_claims_v1(p_body text)
returns table(ord integer, expression text, method text, result_text text)
language sql
immutable
set search_path to 'public', 'pg_temp'
as $function$
  select (row_number() over (order by t.ord))::int, d.v[1], nullif(btrim(d.v[2]), ''), d.v[3]
    from regexp_matches(coalesce(p_body, ''), $re$<[A-Za-z][A-Za-z0-9]*(?:[^<>"']|"[^"]*"|'[^']*')*\sdata-expression\s*=(?:[^<>"']|"[^"]*"|'[^']*')*>$re$, 'gi') with ordinality as t(m, ord)
   cross join lateral (
     select coalesce(jsonb_object_agg(lower(a.m[1]), coalesce(a.m[2], a.m[3], a.m[4], '') order by a.i desc), '{}'::jsonb) as attrs
       from regexp_matches(t.m[1], $re$\s([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?$re$, 'g') with ordinality as a(m, i)) tg
   cross join lateral (
     select array_agg(replace(replace(replace(replace(replace(replace(replace(replace(u.x,
              '&nbsp;', ' '), chr(160), ' '), '&quot;', '"'), '&#39;', ''''), '&apos;', ''''), '&lt;', '<'), '&gt;', '>'), '&amp;', '&') order by u.i) as v
       from unnest(array[tg.attrs->>'data-expression', tg.attrs->>'data-method', tg.attrs->>'data-result']) with ordinality as u(x, i)) d
   where tg.attrs ? 'data-expression'
   order by t.ord
$function$;

-- 3. Is this post public --------------------------------------------------------------------------------------------------------------------
create or replace function public.fn_post_is_public_v1(p_post_id bigint)
returns boolean
language sql
stable
set search_path to 'public', 'pg_temp'
as $function$
  select exists (
    select 1 from public.posts post
     where post.id = p_post_id
       and nullif(btrim(post.slug), '') is not null and not coalesce(post.home_hidden, false) and not coalesce(post.tags, '{}') && array['טיוטה', 'פורום']
       and coalesce(lower(post.source), '') not in ('gpt-draft', 'web') and post.date <= now())
$function$;
comment on function public.fn_post_is_public_v1(bigint) is
  'Is this post public. The owner of this rule is fn_research_open_findings_v1 (its posts branch); this function only asks it for one post. When that rule changes, this one changes with it: 01-intake.sql refuses to apply while the two differ.';

-- 4. What a row of another writer says, beside one group of claims of a unit --------------------------------------------------------------------
-- p_lines are the unit's claims, each as expression|method|value. The method is read only from what the row itself states, wherever engine_detail
-- states it: beside a word (in any list or object of it, also where the word or the method is itself the key), or once for the whole row; a word without
-- a method of its own takes the one of the row.
-- Each name of a method goes through the engine's own resolver. Every statement is read before anything is concluded, so what is missing beside one
-- word never hides what is said beside another.
--   null           other words or another number: not this claim
--   other_claims   the same words and number, and at least one word by another method: another claim
--   unknown        it cannot be told: something in the row does not agree with this claim (its list speaks of words its terms do not have, or gives a word
--                  another number by the same method; a method nobody knows; the sentence, the engine or another part of the row names another method; the
--                  sentence has other numbers only), or the row does not say by which method, or its sentence is this claim and its terms or number are not
--   same           exactly these claims: every (expression, method, value), none missing and none more. Where the row states no method, its sentence must
--                  have the claim identity (fn_research_claim_uid) of this group, whose words name the method
create or replace function public.fn_post_unit_row_says_v1(p_row public.research_objects, p_lines text[], p_value integer, p_statement text)
returns text
language plpgsql
stable
set search_path to 'public', 'pg_temp'
as $function$
declare
  c_marks constant text := '*_~־–—-';
  v_detail jsonb := case when jsonb_typeof(p_row.engine_detail) = 'object' then p_row.engine_detail else '{}'::jsonb end;
  v_terms text[] := array(select distinct split_part(l, '|', 1) from unnest(p_lines) l order by 1);
  v_methods text[] := array(select distinct split_part(l, '|', 2) from unnest(p_lines) l);
  v_same_uid boolean := public.fn_research_claim_uid(p_row.statement) = public.fn_research_claim_uid(p_statement);
  v_said text[] := '{}'; v_whole text; v_two boolean := false; v_other boolean := false; v_doubt boolean := false;
  v_c record; v_key text; v_line text; v_text text;
begin
  -- some rows list their own number among the terms; a number is not an expression
  if p_row.value is distinct from p_value or v_terms is distinct from array(
       select distinct q.x from (select public.fn_normalize_for_calc(translate(coalesce(t, ''), c_marks, '       ')) as x from unnest(p_row.terms) t) q where q.x !~ '^[0-9 ]*$' order by 1) then
    return case when v_same_uid then 'unknown' end;
  end if;

  for v_c in
    with a as (select distinct e, e = v_detail as whole from jsonb_path_query(v_detail, 'strict $.**') e where jsonb_typeof(e) = 'object'),
    k as (   -- the keys that are a word of ours or a method: {word: {method, value}}, {word: {method: number}}, {method: {word: number}}, {word: number}, {method: number}
      select a.e, q.value as v, case when q.x = any(v_terms) then q.x end as word, (select gm.method_key from public.gematria_methods gm where q.key in (gm.method_key, gm.db_column) order by 1 limit 1) as method
        from a cross join lateral (select j.key, j.value, public.fn_normalize_for_calc(translate(j.key, c_marks, '       ')) as x from jsonb_each(a.e) j) q
       where jsonb_typeof(q.value) = 'object' or q.value #>> '{}' ~ '^[0-9]+$'),
    o as (
      select a.whole, a.e, null::text as word from a
      union select false, case when jsonb_typeof(k.v) = 'object' then k.v else jsonb_build_object('value', k.v) end, k.word from k where k.word is not null
      union select false, jsonb_build_object('method', k.method), null from k where k.method is not null and k.v #>> '{}' = p_value::text
      union select false, jsonb_build_object('method', i.method, 'value', i.v), k.word from k join k i on i.e = k.v where k.word is not null and i.method is not null and jsonb_typeof(i.v) <> 'object'
      union select false, jsonb_build_object('method', k.method, 'value', i.v), i.word from k join k i on i.e = k.v where k.method is not null and i.word is not null and jsonb_typeof(i.v) <> 'object')
    select distinct o.whole, w.x, m.m, coalesce(o.e->>'value', o.e->>'result', o.e->>'claimed_value', p_value::text) = p_value::text as this_number
      from o
      left join lateral (
        select public.fn_normalize_for_calc(translate(q.t, c_marks, '       ')) as x
          from (select unnest(array[o.word, o.e->>'expression', o.e->>'phrase', o.e->>'claimed_expression', o.e->>'term', o.e->>'input'])
                union all select jsonb_array_elements_text(case when jsonb_typeof(o.e->'phrases') = 'array' then o.e->'phrases' else '[]'::jsonb end)) q(t)
         where q.t ~ '[א-ת]') w on true
      left join lateral (select btrim(q.t) as m from unnest(array[o.e->>'method', o.e->>'claimed_method', o.e->>'method_key']) q(t) where btrim(q.t) <> '') m on true
     where w.x is not null or m.m is not null
  loop
    v_key := case when v_c.m is not null then public.gematria_method_resolve_v1(case when v_c.x = any(v_terms) then v_c.x else v_terms[1] end, p_value,
               coalesce((select gm.method_key from public.gematria_methods gm where gm.db_column = lower(v_c.m) order by gm.method_key limit 1), v_c.m))->>'method' end;
    v_line := v_c.x || '|' || v_key || '|' || p_value;
    if v_c.whole and v_c.m is not null then   -- the method of the whole row
      if v_key is null or not v_key = any(v_methods) then v_doubt := true; end if;
      v_two := v_two or coalesce(v_whole <> v_key, false);
      v_whole := coalesce(v_whole, v_key);
    end if;
    if v_c.x is null then   -- a method named somewhere in the details beside no word
      if v_key is null or not v_key = any(v_methods) then v_doubt := true; end if;
    elsif not v_c.this_number then   -- a word by another method may have another number; by this method, or by none, it may not
      if v_c.x = any(v_terms) and (v_key is null or v_line = any(p_lines)) then v_doubt := true; end if;
    elsif not v_c.x = any(v_terms) then v_doubt := true;
    elsif v_c.m is null then null;
    elsif v_key is null then v_doubt := true;
    elsif v_line = any(p_lines) then v_said := v_said || v_line;
    else v_other := true;
    end if;
  end loop;
  if v_two then v_doubt := true;
  elsif v_whole is not null then
    for v_line in select t || '|' || v_whole || '|' || p_value from unnest(v_terms) t where not exists (select 1 from unnest(v_said) x where split_part(x, '|', 1) = t) loop
      if v_line = any(p_lines) then v_said := v_said || v_line; else v_other := true; end if;
    end loop;
  end if;

  -- the engine and the sentence of the row are read only for what does not agree. The names of the registry are looked for from the longest to the
  -- shortest, each taken out once found, so that a name inside a longer one is not read as a method of its own.
  if exists (select 1 from public.gematria_methods gm where v_detail->>'engine' ~ ('\m' || gm.function || '\M'))
     and not exists (select 1 from public.gematria_methods gm where v_detail->>'engine' ~ ('\m' || gm.function || '\M') and gm.method_key = any(v_methods)) then v_doubt := true; end if;
  v_text := regexp_replace(coalesce(p_row.statement, ''), '([0-9]),([0-9]{3})', '\1\2', 'g');
  if v_text ~ '[0-9]' and v_text !~ ('(^|[^0-9])' || p_value || '([^0-9]|$)') then v_doubt := true; end if;
  v_text := public.fn_normalize_for_calc(translate(v_text, c_marks, '       '));
  for v_c in
    select q.x, bool_or(q.ours) as ours, bool_or(q.word) as word
      from (select t as x, true as ours, true as word from unnest(v_terms) t
            union all
            select btrim(regexp_replace(public.fn_normalize_for_calc(n.t), '[^א-ת]+', ' ', 'g')), gm.method_key = any(v_methods), false
              from public.gematria_methods gm cross join lateral unnest(array[gm.method_key, gm.display_label]) n(t) where gm.active and gm.in_engine) q
     where q.x <> '' group by q.x order by bool_or(q.word) desc, length(q.x) desc, q.x
  loop
    v_line := '(?<![א-ת])' || case when v_c.word then '' else '[ובה]{0,2}' end || v_c.x || '(?![א-ת])';
    if v_text ~ v_line then
      if not v_c.ours then v_doubt := true; end if;
      v_text := regexp_replace(v_text, v_line, '|', 'g');
    end if;
  end loop;

  return case when v_other then 'other_claims' when v_doubt then 'unknown'
              when v_said @> p_lines or v_same_uid then 'same'
              when exists (select 1 from unnest(v_terms) t where not exists (select 1 from unnest(v_said) x where split_part(x, '|', 1) = t)) then 'unknown'
              else 'other_claims' end;
end
$function$;

-- 5. The intake -------------------------------------------------------------------------------------------------------------------------------
create or replace function public.post_unit_intake_v1(p_post_id bigint)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  c_intake constant text := 'post_unit_intake_v1';
  c_follow constant text[] := array['title_id', 'label', 'added_on', 'update_fragment', 'in_stack'];   -- what follows the post without changing the claim
  v_base text := 'posts:' || p_post_id;
  v_post public.posts; v_found boolean; v_public boolean; v_author text; v_credit text;
  v_u record; v_c record; v_g record; v_o public.research_objects;
  r jsonb; v_phrase text; v_value bigint; v_reason text; v_shown text;
  v_claims jsonb; v_review jsonb; v_groups jsonb; v_units jsonb := '[]'::jsonb; v_closed jsonb := '[]'::jsonb;
  v_plan jsonb := '[]'::jsonb; v_now text[] := '{}'; v_waits text[] := '{}'; v_held uuid[] := '{}'; v_live text[] := '{}';
  v_ref text; v_kind text; v_statement text; v_terms text[]; v_detail jsonb; v_pu jsonb; v_new_pu jsonb; v_meta jsonb; v_fp text; v_result text; v_id uuid; v_parent uuid;
  v_same_method boolean; v_n int; v_was jsonb; v_priv text; v_kept boolean;
  v_says text; v_frag text; v_mine int; v_named int; v_any uuid[]; v_fit uuid[]; v_unsure uuid[]; v_why text; v_need text; v_rows uuid[]; v_adopt uuid; v_dec uuid; v_args jsonb; v_basis text;
  v_lines text[]; v_key text; v_bind record; v_old jsonb;
begin
  if p_post_id is null then return jsonb_build_object('ok', false, 'error', 'post_required'); end if;
  perform pg_advisory_xact_lock(hashtextextended('post_unit_intake:' || p_post_id, 0));   -- one reader of a post at a time
  select * into v_post from public.posts where id = p_post_id;
  v_found := found;
  v_public := v_found and public.fn_post_is_public_v1(p_post_id);

  if v_public then
    -- Credit: the one public researcher the post's writer names. The same rule of names as fn_research_finding_records_v1. Otherwise nobody.
    v_author := coalesce(nullif(btrim(v_post.author), ''), case when cardinality(v_post.authors) = 1 then nullif(btrim(v_post.authors[1]), '') end);
    if v_author is not null then
      with pubw as (
        select w.id, w.slug, w.display_name, w.wa_names from public.contributors w
         where w.active and w.merged_into is null and not coalesce(w.locked, false) and not coalesce(w.building, false)
           and coalesce(w.dossier_settings->>'visibility', 'public') = 'public'
      ), names as (
        select p.id, lower(btrim(x)) as nm from pubw p, lateral unnest(array[p.display_name, 'contributor:' || p.slug] || coalesce(p.wa_names, '{}')) x where nullif(btrim(x), '') is not null
      ), uq as (
        select nm, (array_agg(id))[1] as cid from names group by nm having count(distinct id) = 1
      )
      select p.display_name into v_credit from uq join pubw p on p.id = uq.cid where uq.nm = lower(btrim(v_author));
    end if;

    -- First the whole post is read. Which row belongs to which unit depends on all the units together, never on the order they are met in.
    for v_u in select * from public.fn_post_units_v1(v_post.content) loop
      v_claims := '[]'::jsonb; v_review := '[]'::jsonb;
      if v_u.problem is not null then
        v_plan := v_plan || jsonb_build_object('unit_id', v_u.unit_id, 'title_id', v_u.title_id, 'label', v_u.label, 'added_on', v_u.added_on, 'in_stack', v_u.in_stack, 'problem', v_u.problem);
        continue;
      end if;
      v_live := v_live || v_u.unit_id;

      -- every claim is checked by the engine; the engine is the only authority for a calculation
      for v_c in select * from public.fn_post_unit_claims_v1(v_u.body) loop
        v_phrase := public.fn_normalize_for_calc(translate(coalesce(v_c.expression, ''), '*_~־–—-', '       '));
        v_value := case when btrim(coalesce(v_c.result_text, '')) ~ '^[0-9]{1,10}$' and btrim(v_c.result_text)::bigint between 1 and 2147483647 then btrim(v_c.result_text)::bigint end;
        r := null; v_reason := null;
        if v_value is null or char_length(v_phrase) < 2 then v_reason := 'claim_not_read';
        elsif char_length(v_phrase) > 80 then v_reason := 'too_long';
        else
          r := public.gematria_method_resolve_v1(v_phrase, v_value, v_c.method);
          if coalesce(r->>'state', '') <> 'ok' then v_reason := coalesce(r->>'state', 'not_verified');
          elsif (r->>'value')::bigint is distinct from v_value or nullif(r->>'method', '') is null then v_reason := 'not_verified';
          end if;
        end if;

        if v_reason is not null then   -- not a finding: shown to the owner in the existing review queue
          v_shown := left(coalesce(nullif(v_phrase, ''), nullif(btrim(v_c.expression), ''), '—'), 160);
          insert into public.word_review_queue (original_text, extracted, reason, kind, word_count, flags, source)
          values (left(coalesce(nullif(btrim(v_c.expression), ''), v_shown), 300), v_shown, v_reason, 'phrase', cardinality(string_to_array(v_shown, ' ')),
            jsonb_build_object('claim', jsonb_strip_nulls(jsonb_build_object('value', v_value, 'written', left(v_c.result_text, 40), 'method', r->>'method', 'stated', v_c.method, 'resolve', r)),
                               'post_unit', jsonb_build_object('post_id', p_post_id, 'unit_id', v_u.unit_id)), v_base)
          on conflict (extracted) do update   -- the phrase already waits there: one more hit, once for this unit however often its post is saved
            set updated_at = now(), hits = public.word_review_queue.hits + 1,
                flags = public.word_review_queue.flags || jsonb_build_object('post_unit', excluded.flags->'post_unit')
            where public.word_review_queue.flags->'post_unit' is distinct from excluded.flags->'post_unit';
          v_review := v_review || jsonb_strip_nulls(jsonb_build_object('expression', v_shown, 'value', v_value, 'reason', v_reason));
          continue;
        end if;

        if not exists (select 1 from jsonb_array_elements(v_claims) e where e->>'expression' = v_phrase and e->>'method' = r->>'method' and (e->>'value')::bigint = v_value) then
          v_claims := v_claims || jsonb_strip_nulls(jsonb_build_object('expression', v_phrase, 'method', r->>'method', 'label', r->>'label', 'value', v_value, 'basis', r->>'basis', 'stated', v_c.method));
        end if;
      end loop;
      v_plan := v_plan || jsonb_build_object('unit_id', v_u.unit_id, 'title_id', v_u.title_id, 'label', v_u.label, 'added_on', v_u.added_on, 'in_stack', v_u.in_stack, 'claims', v_claims, 'review', v_review);
    end loop;

    -- what the post says now: one address and fingerprint of claims for each unit and number
    v_now := array(select v_base || '#' || p.unit_id || '|' || md5(string_agg(q.line, E'\n' order by q.line collate "C"))
      from jsonb_to_recordset(v_plan) as p(unit_id text, claims jsonb)
     cross join lateral (select i->>'value' as val, (i->>'expression') || '|' || (i->>'method') || '|' || (i->>'value') as line from jsonb_array_elements(p.claims) i) q
     group by p.unit_id, q.val);

    for v_u in select * from jsonb_to_recordset(v_plan) as p(unit_id text, title_id text, label text, added_on text, in_stack boolean, problem text, claims jsonb, review jsonb) loop
      if v_u.problem is not null then
        v_units := v_units || jsonb_build_object('unit_id', v_u.unit_id, 'in_stack', v_u.in_stack, 'problem', v_u.problem, 'groups', '[]'::jsonb, 'review', '[]'::jsonb);
        continue;
      end if;
      v_ref := v_base || '#' || v_u.unit_id;
      v_claims := v_u.claims; v_review := v_u.review; v_groups := '[]'::jsonb;

      -- one finding for each number the unit speaks of
      for v_g in
        select (e.c->>'value')::int as val, min(e.ord) as first_ord, jsonb_agg(e.c order by e.ord) as items
          from jsonb_array_elements(v_claims) with ordinality as e(c, ord) group by 1 order by 2
      loop
        v_n := jsonb_array_length(v_g.items);
        v_terms := array(select q.t from (select i.c->>'expression' as t, min(i.ord) as o from jsonb_array_elements(v_g.items) with ordinality as i(c, ord) group by 1) q order by q.o);
        v_same_method := (select count(distinct i->>'method') = 1 from jsonb_array_elements(v_g.items) i);
        v_kind := case when cardinality(v_terms) >= 2 then 'relation' else 'fact' end;
        v_statement := case when v_same_method
          then (select string_agg('«' || (i.c->>'expression') || '»', ' = ' order by i.ord) from jsonb_array_elements(v_g.items) with ordinality as i(c, ord))
               || ' = ' || v_g.val || ' · ' || coalesce(v_g.items->0->>'label', v_g.items->0->>'method')
          else (select string_agg('«' || (i.c->>'expression') || '» (' || coalesce(i.c->>'label', i.c->>'method') || ')', ' = ' order by i.ord) from jsonb_array_elements(v_g.items) with ordinality as i(c, ord))
               || ' = ' || v_g.val end;
        v_lines := array(select q.line from (select (i->>'expression') || '|' || (i->>'method') || '|' || (i->>'value') as line from jsonb_array_elements(v_g.items) i) q order by q.line collate "C");
        v_fp := md5(array_to_string(v_lines, E'\n'));
        v_detail := jsonb_build_object('verification_state', 'match', 'engine', 'gematria_method_resolve_v1', 'verified_at', now(), 'claimed_value', v_g.val, 'results', v_g.items)
          || case when v_same_method then jsonb_build_object('method', v_g.items->0->>'method', 'claimed_method', v_g.items->0->>'method') else '{}'::jsonb end
          || case when v_n = 1 then jsonb_build_object('claimed_expression', v_g.items->0->>'expression') else '{}'::jsonb end;
        v_pu := jsonb_strip_nulls(jsonb_build_object('intake', c_intake, 'unit_id', v_u.unit_id, 'unit_ref', v_ref, 'title_id', v_u.title_id, 'label', v_u.label,
          'added_on', v_u.added_on, 'in_stack', v_u.in_stack, 'fingerprint', v_fp,
          -- the name the identity law gives a dated update, kept as provenance only; made only from what the writer wrote
          'update_fragment', case when v_u.added_on is not null and v_u.label is not null then 'update:' || v_u.added_on || ':' || replace(v_u.label, ' ', '-') end));
        v_key := v_ref || '|' || v_fp;
        v_id := null; v_result := null; v_kept := false; v_need := null; v_rows := null; v_dec := null;

        -- a. Rows other writers recorded for this post with the same number and the same words. They are weighed on every save, also the one the unit has
        --    already: a heading, a date or an id may have moved since. So the same post gives the same answer, whatever was saved before it.
        --    Such a row is the unit's own finding only when it names the same segment (its fragment is the unit's id, its title's id, or the name the
        --    identity law gives its dated update, and no other unit of the post has that name) and states the same claims. A row of another segment, or
        --    by another method, is another finding. When neither can be shown, or two rows fit, nothing is taken and no second row is made: the case
        --    waits for the owner's answer.
        --    An administrator's act is above all this. A row an answer gave to a unit is that unit's for as long as the unit, by its id, is in the post
        --    and says the same claims, wherever its heading went; while it is not, the row is weighed as any other. And a row of the unit's own that an
        --    administrator approved, rejected or withheld stays the unit's row.
        v_any := '{}'; v_fit := '{}'; v_unsure := '{}'; v_why := null; v_adopt := null; v_basis := null; v_args := null;
        for v_o in
          select * from public.research_objects ro
           where split_part(coalesce(ro.source_ref, ''), '#', 1) = v_base and (coalesce(ro.meta #>> '{ext,post_unit,intake}', '') <> c_intake or ro.meta #> '{ext,post_unit,adopted}' is not null)
             and (ro.value = v_g.val or public.fn_research_claim_uid(ro.statement) = public.fn_research_claim_uid(v_statement))
           order by ro.created_at, ro.id for update
        loop
          v_says := public.fn_post_unit_row_says_v1(v_o, v_lines, v_g.val, v_statement);
          continue when v_says is null;
          select d.id, (d.candidate #>> '{args,unit_ref}') || '|' || (d.candidate #>> '{args,fingerprint}') as key into v_bind from public.decision_ledger d
           where d.decision_type = 'material_bulk' and d.subject_ref = 'post_unit_decision' and d.status = 'executed'
             and d.candidate #>> '{args,answer}' = 'same' and d.candidate #>> '{args,row}' = v_o.id::text
             and (d.candidate #>> '{args,unit_ref}') || '|' || (d.candidate #>> '{args,fingerprint}') = any(v_now)
           order by d.created_at desc, d.id limit 1;
          if v_bind.id is not null then
            continue when v_bind.key <> v_key;   -- the administrator gave this row to another unit, and that unit still says it
            v_adopt := v_o.id; v_basis := 'administrator_decision'; v_dec := v_bind.id;
            exit;
          end if;
          v_any := v_any || v_o.id;
          v_frag := nullif(substr(regexp_replace(v_o.source_ref, '#(batch|a)[0-9]+$', ''), length(v_base) + 2), '');   -- an extraction number is not a segment (the identity law)
          v_mine := 0; v_named := 0;
          if v_frag is not null then
            select count(*) filter (where n.unit_id = v_u.unit_id), count(*) into v_mine, v_named
              from jsonb_to_recordset(v_plan) as n(unit_id text, title_id text, label text, added_on text)
             where v_frag in (n.unit_id, n.title_id)
                or (n.added_on is not null and n.label is not null
                    and regexp_replace(translate(v_frag, $q$"'״׳`“”‘’$q$, ''), '[\s_־–—-]+', '-', 'g')
                      = regexp_replace(translate('update:' || n.added_on || ':' || n.label, $q$"'״׳`“”‘’$q$, ''), '[\s_־–—-]+', '-', 'g'));
          end if;
          if v_says = 'other_claims' or (v_named > 0 and v_mine = 0) then null;   -- another claim, or another segment
          elsif v_says = 'same' and v_mine = 1 and v_named = 1 then v_fit := v_fit || v_o.id;
          else
            v_unsure := v_unsure || v_o.id;
            v_why := coalesce(v_why, case when v_frag is null then 'no_segment' when v_named = 1 then 'claims_unclear' else 'segment_unknown' end);
          end if;
        end loop;

        if v_adopt is null and cardinality(v_fit || v_unsure) > 0 and not exists (
             select 1 from public.research_objects ro
              where split_part(coalesce(ro.source_ref, ''), '#', 1) = v_base and ro.meta #>> '{ext,post_unit,intake}' = c_intake and ro.meta #> '{ext,post_unit,adopted}' is null
                and ro.meta #>> '{ext,post_unit,unit_id}' = v_u.unit_id and ro.meta #>> '{ext,post_unit,fingerprint}' = v_fp and (ro.status <> 'candidate' or ro.private_reason is not null)) then
          -- the owner's last answer about this unit and these claims, unless it was undone
          select d.id, d.candidate->'args' into v_dec, v_args from public.decision_ledger d
           where d.decision_type = 'material_bulk' and d.subject_ref = 'post_unit_decision' and d.status = 'executed'
             and d.candidate #>> '{args,unit_ref}' = v_ref and d.candidate #>> '{args,fingerprint}' = v_fp
           order by d.created_at desc, d.id limit 1;
          v_rows := array(select x from unnest(v_fit || v_unsure) x where not coalesce(v_args->>'answer' = 'separate' and v_args->'rows' ? x::text, false));
          if v_args->>'answer' is distinct from 'separate' or cardinality(v_rows) > 0 then v_dec := null; end if;
          if cardinality(v_fit) = 1 and v_fit[1] = any(v_rows) then v_adopt := v_fit[1]; v_basis := 'segment_and_claims';
          elsif cardinality(v_rows) > 0 then v_need := case when cardinality(v_rows) > 1 then 'several_rows' else v_why end;
          end if;
        end if;

        -- b. The unit has its row: the one just named, or the intake's own that already says exactly this. An adopted row keeps its own address and
        --    everything it says; the unit is written beside it, in meta.ext.post_unit. One that was already open was published on its own; own_visibility
        --    says so, and the intake never changes who sees it. Nothing is written when nothing changed.
        if v_need is null then
          select * into v_o from public.research_objects ro
           where case when v_adopt is not null then ro.id = v_adopt
                      else split_part(coalesce(ro.source_ref, ''), '#', 1) = v_base and ro.meta #>> '{ext,post_unit,intake}' = c_intake and ro.meta #> '{ext,post_unit,adopted}' is null
                       and ro.meta #>> '{ext,post_unit,unit_id}' = v_u.unit_id and ro.meta #>> '{ext,post_unit,fingerprint}' = v_fp end
           order by (ro.meta #> '{ext,post_unit,closed}' is null) desc, ro.created_at, ro.id limit 1 for update;
          if found then
            v_id := v_o.id; v_result := 'same'; v_priv := v_o.privacy_scope;
            v_old := v_o.meta #> '{ext,post_unit}';
            v_meta := coalesce(v_o.meta, '{}'::jsonb) || jsonb_build_object('ext', coalesce(v_o.meta->'ext', '{}'::jsonb));
            if v_adopt is null then
              v_new_pu := (v_old - c_follow) || (v_pu - array['intake', 'unit_id', 'unit_ref', 'fingerprint']);
            else
              -- what the row was before the intake met it, and what it was when it was closed, stay with the row when it moves from one unit to another
              if (v_old->>'unit_ref') || '|' || (v_old->>'fingerprint') is distinct from v_key then v_result := 'adopted'; end if;
              v_new_pu := v_pu || jsonb_strip_nulls(jsonb_build_object('adopted', true, 'basis', v_basis, 'row_ref', v_o.source_ref, 'decision', v_dec, 'closed', v_old->'closed',
                'own_visibility', coalesce((v_old->>'own_visibility')::boolean, v_o.privacy_scope in ('public', 'public_candidate')),
                'results', case when v_result = 'same' then coalesce(v_old->'results', v_g.items) else v_g.items end));
            end if;
            if v_new_pu ? 'closed' then
              -- The intake closed this row and the post says it again: the mark goes. A row that was open to every visitor is opened again, as it
              -- was, unless an administrator decided otherwise meanwhile: a withheld row, or one that is no longer approved, stays private, and
              -- no later save opens it either. Opening it is then the administrator's act.
              v_was := v_new_pu #> '{closed,was}';
              v_new_pu := v_new_pu - 'closed';
              if v_result = 'same' then v_result := 'restored'; end if;
              if v_was->>'privacy_scope' = 'public' then
                if v_o.privacy_scope = 'private' and v_o.private_reason is null and v_o.status in ('approved', 'canonical') then
                  v_priv := 'public';
                  v_meta := jsonb_set(v_meta, '{governance}', case when jsonb_typeof(v_was->'published') = 'boolean'
                    then coalesce(v_meta->'governance', '{}'::jsonb) || jsonb_build_object('published', v_was->'published')
                    else coalesce(v_meta->'governance', '{}'::jsonb) - 'published' end);
                elsif v_o.privacy_scope <> 'public' then
                  v_kept := true;
                  if v_result = 'restored' then v_result := 'same'; end if;
                end if;
              end if;
            end if;
            v_meta := jsonb_set(v_meta, '{ext,post_unit}', v_new_pu);
            if v_meta is distinct from v_o.meta or v_priv is distinct from v_o.privacy_scope then
              update public.research_objects set privacy_scope = v_priv, meta = v_meta where id = v_o.id;
              if v_result = 'same' and not v_kept then v_result := 'updated'; end if;
            end if;
          end if;
        end if;

        -- c. a candidate of this intake for the same unit and number is still open to change: it is corrected in place. After an answer "a separate
        --    finding" a new row is written instead, so that undoing the answer takes back exactly that row.
        if v_id is null and v_need is null and v_dec is null then
          select * into v_o from public.research_objects ro
           where split_part(coalesce(ro.source_ref, ''), '#', 1) = v_base and ro.meta #>> '{ext,post_unit,intake}' = c_intake
             and ro.meta #>> '{ext,post_unit,unit_id}' = v_u.unit_id and ro.value = v_g.val and ro.status = 'candidate'
             and ro.private_reason is null and ro.meta #> '{ext,post_unit,adopted}' is null
           order by (ro.meta #> '{ext,post_unit,closed}' is null) desc, ro.created_at desc, ro.id limit 1 for update;
          if found then
            begin
              update public.research_objects
                 set kind = v_kind, statement = v_statement, terms = v_terms, contributor = v_credit, confidence = 100, engine_verified = true, engine_detail = v_detail,
                     meta = jsonb_set(v_o.meta, '{ext,post_unit}', (((v_o.meta #> '{ext,post_unit}') - c_follow) - array['closed', 'fingerprint', 'decision']) || v_pu)
               where id = v_o.id;
              v_id := v_o.id; v_result := 'updated';
            exception when unique_violation then null;   -- another row already says exactly this; d finds the same
            end;
          end if;
        end if;

        -- d. a new private candidate. When the unit changed what an approved row says, the new row names it as its parent.
        if v_id is null and v_need is null then
          select ro.id into v_parent from public.research_objects ro
           where split_part(coalesce(ro.source_ref, ''), '#', 1) = v_base and ro.meta #>> '{ext,post_unit,intake}' = c_intake
             and ro.meta #>> '{ext,post_unit,unit_id}' = v_u.unit_id and ro.value = v_g.val and ro.status in ('approved', 'canonical')
             and ro.meta #>> '{ext,post_unit,fingerprint}' is distinct from v_fp
           order by ro.created_at desc, ro.id limit 1;
          begin
            insert into public.research_objects (kind, statement, terms, value, source, source_ref, contributor, confidence, engine_verified, engine_detail, status, privacy_scope, parent_id, meta)
            values (v_kind, v_statement, v_terms, v_g.val, 'posts', v_ref, v_credit, 100, true, v_detail, 'candidate', 'private', v_parent,
              jsonb_build_object('governance', jsonb_build_object('human_gate', 'ZURIEL', 'published', false, 'canonicalized', false, 'verification_preserved', true),
                                 'ext', jsonb_build_object('post_unit', v_pu || case when v_dec is not null then jsonb_build_object('decision', v_dec) else '{}'::jsonb end)))
            returning id into v_id;
            v_result := case when v_parent is not null then 'successor' else 'created' end;
          exception when unique_violation then
            -- The identity law holds one row for an address and its words, and that row was not shown to be this finding (for example it states another
            -- method beside the same words). The save never fails on it and the row is not taken: this too waits for the owner.
            v_need := 'address_taken';
            v_rows := array(select ro.id from public.research_objects ro
              where public.fn_research_source_uid(ro.source_ref) = public.fn_research_source_uid(v_ref) and public.fn_research_claim_uid(ro.statement) = public.fn_research_claim_uid(v_statement)
                and ro.created_at >= '2026-08-29 21:00:00+00'::timestamptz order by ro.created_at, ro.id);
          end;
        end if;

        if v_id is not null then v_held := v_held || v_id; end if;
        if v_need is not null then   -- shown to the owner in the existing review queue, once for the same case
          v_result := 'needs_decision'; v_waits := v_waits || v_key;
          insert into public.word_review_queue (original_text, extracted, reason, kind, flags, source)
          values (left(v_statement, 300), v_ref || ' = ' || v_g.val, v_need, 'post_unit_decision',
            jsonb_build_object('post_unit', jsonb_build_object('post_id', p_post_id, 'unit_id', v_u.unit_id, 'value', v_g.val, 'fingerprint', v_fp, 'needs_decision', v_need, 'rows', to_jsonb(v_rows))), v_base)
          on conflict (extracted) do update
            set original_text = excluded.original_text, reason = excluded.reason, flags = excluded.flags, status = 'pending', decided_by = null, decided_at = null,
                updated_at = now(), hits = public.word_review_queue.hits + 1
            where public.word_review_queue.flags is distinct from excluded.flags;
        end if;

        v_groups := v_groups || jsonb_strip_nulls(jsonb_build_object('value', v_g.val, 'result', v_result, 'id', v_id, 'kept_closed', case when v_kept then 'administrator_decision' end,
          'reason', v_need, 'rows', case when v_need is not null then to_jsonb(v_rows) end, 'fingerprint', case when v_need is not null then v_fp end));
      end loop;
      v_units := v_units || jsonb_build_object('unit_id', v_u.unit_id, 'in_stack', v_u.in_stack, 'groups', v_groups, 'review', v_review);
    end loop;
  end if;

  -- e. Every row with a unit's mark that no unit was given above. Nothing is deleted, and what an approved row says is never edited.
  --    The post no longer says it, or is no longer public: the row is closed. If it was open to the public it becomes private and remembers what it was,
  --    so that it can return. One that was open before the intake met it is only marked: its publication was decided on its own.
  --    The unit still says it, but the row of another writer is no longer shown to be this unit's (a question waits, or it is another unit's or nobody's):
  --    the mark goes, and the row is as if the intake had never met it. Only a row that was published through the unit keeps the mark, closed for its
  --    place alone (place_only): the post still says the claim, so who sees it does not change, and the intake can still close it later.
  for v_o in
    select * from public.research_objects ro
     where split_part(coalesce(ro.source_ref, ''), '#', 1) = v_base and ro.meta #>> '{ext,post_unit,intake}' = c_intake and ro.id <> all(v_held)
     order by ro.created_at, ro.id for update
  loop
    v_old := v_o.meta #> '{ext,post_unit}';
    v_key := (v_old->>'unit_ref') || '|' || (v_old->>'fingerprint');
    v_kept := v_o.privacy_scope in ('public', 'public_candidate') and coalesce(v_old->>'own_visibility', '') <> 'true';   -- open, and open through the unit
    v_reason := case when not v_found then 'post_missing' when not v_public then 'post_unpublished'
                     when v_key = any(v_waits) then 'needs_decision' when v_key = any(v_now) then 'not_this_unit'
                     when (v_old->>'unit_id') = any(v_live) then 'claim_changed' else 'unit_removed' end;
    if v_old ? 'adopted' and v_reason in ('needs_decision', 'not_this_unit') then
      if v_kept or v_old #> '{closed,was}' is not null then
        continue when v_old ? 'closed';
        update public.research_objects set meta = jsonb_set(v_o.meta, '{ext,post_unit,closed}', jsonb_build_object('at', now(), 'reason', v_reason, 'place_only', true)) where id = v_o.id;
      else
        update public.research_objects set meta = v_o.meta #- '{ext,post_unit}' where id = v_o.id;
      end if;
    elsif v_old ? 'closed' and not (v_kept and v_old #> '{closed,place_only}' is not null) then continue;
    elsif v_kept then
      update public.research_objects
         set privacy_scope = 'private',
             meta = jsonb_set(jsonb_set(v_o.meta, '{governance}', coalesce(v_o.meta->'governance', '{}'::jsonb) || jsonb_build_object('published', false)), '{ext,post_unit,closed}',
                      jsonb_build_object('at', now(), 'reason', v_reason, 'was', jsonb_build_object('privacy_scope', v_o.privacy_scope, 'published', v_o.meta #> '{governance,published}')))
       where id = v_o.id;
    else
      update public.research_objects set meta = jsonb_set(v_o.meta, '{ext,post_unit,closed}', jsonb_build_object('at', now(), 'reason', v_reason)) where id = v_o.id;
    end if;
    v_closed := v_closed || jsonb_build_object('id', v_o.id, 'reason', v_reason);
  end loop;

  return jsonb_build_object('ok', true, 'post_id', p_post_id, 'public', v_public, 'units', v_units, 'closed', v_closed);
end
$function$;

-- 6. After a post is saved or deleted -------------------------------------------------------------------------------------------------------
create or replace function public.trg_post_unit_intake_v1()
returns trigger
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_id bigint;
  v_marked boolean := false;
begin
  begin
    if tg_op = 'DELETE' then v_id := old.id;
    else v_id := new.id; v_marked := position('data-sod-unit' in lower(coalesce(new.content, ''))) > 0;
    end if;
    -- a post with no unit and no row of this intake is not read at all
    if v_marked or exists (select 1 from public.research_objects ro
                            where split_part(coalesce(ro.source_ref, ''), '#', 1) = 'posts:' || v_id and ro.meta #>> '{ext,post_unit,intake}' = 'post_unit_intake_v1') then
      perform public.post_unit_intake_v1(v_id);
    end if;
  exception   -- the save of a post never depends on the intake: whatever the intake did in this save is taken back as a whole, and the save goes on
    when query_canceled then   -- a statement timeout (or a cancel request) reached the intake; "when others" does not catch this one
      raise warning 'post_unit_intake_v1 did not complete for post %: % (%)', v_id, sqlerrm, sqlstate;
    when others then
      raise warning 'post_unit_intake_v1 did not complete for post %: % (%)', v_id, sqlerrm, sqlstate;
  end;
  return null;
end
$function$;

create or replace trigger trg_post_unit_intake_v1
  after insert or update of content, slug, tags, home_hidden, date, source, author, authors on public.posts
  for each row execute function public.trg_post_unit_intake_v1();
create or replace trigger trg_post_unit_intake_delete_v1
  after delete on public.posts
  for each row execute function public.trg_post_unit_intake_v1();

-- 7. The owner's one act ------------------------------------------------------------------------------------------------------------------------
-- The same two steps as admin_material_bulk_v1: without a code it shows what would happen, by really doing it and taking it back, and returns the code;
-- with that code it does it. Every row goes through the existing single-row functions. One receipt in decision_ledger, in the format of the desk,
-- so admin_material_bulk_v1('undo', ...) returns every row to where it was.
create or replace function public.admin_post_unit_publish_v1(p_ids uuid[], p_place boolean, p_code text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  c_intake constant text := 'post_unit_intake_v1';
  c_note constant text := 'post unit: publication approval';
  v_actor uuid := auth.uid();
  v_ids uuid[] := (select array_agg(distinct x order by x) from unnest(p_ids) x);
  v_place boolean := coalesce(p_place, false);
  v_code text; v_apply boolean; v_id uuid; v_o public.research_objects; r jsonb; v_post bigint; v_node uuid; v_receipt uuid;
  v_ok int := 0; v_refused jsonb := '{}'::jsonb; v_sample jsonb := '[]'::jsonb; v_touched jsonb := '[]'::jsonb; v_items jsonb := '[]'::jsonb;
  v_err text; v_tree text; v_changed boolean; v_results jsonb; v_stack boolean;
begin
  if not coalesce(public.rd_is_admin(), false) then raise exception 'admin only' using errcode = '42501'; end if;
  if coalesce(cardinality(v_ids), 0) not between 1 and 500 then return jsonb_build_object('ok', false, 'error', 'between_1_and_500_rows'); end if;
  v_code := md5(concat_ws('|', 'post_unit_publish', v_place::text, array_to_string(v_ids, ',')));
  v_apply := p_code is not null;
  if v_apply and p_code <> v_code then return jsonb_build_object('ok', false, 'error', 'selection_changed_since_preview'); end if;

  begin
    -- each post is read again first, so the decision is about what the post says now
    for v_post in
      select distinct substring(split_part(coalesce(ro.source_ref, ''), '#', 1) from '^posts:([0-9]{1,18})$')::bigint
        from public.research_objects ro where ro.id = any(v_ids) and ro.meta #>> '{ext,post_unit,intake}' = c_intake order by 1
    loop
      if v_post is not null then perform public.post_unit_intake_v1(v_post); end if;
    end loop;

    foreach v_id in array v_ids loop
      v_err := null; v_tree := null; v_changed := false; v_stack := null;
      begin   -- a refused row is left exactly as it was
        select * into v_o from public.research_objects where id = v_id for update;
        if not found then raise exception using errcode = 'P1821', message = 'not_found'; end if;
        if coalesce(v_o.meta #>> '{ext,post_unit,intake}', '') <> c_intake then raise exception using errcode = 'P1821', message = 'not_a_post_unit'; end if;
        v_stack := (v_o.meta #>> '{ext,post_unit,in_stack}')::boolean;
        v_post := substring(split_part(coalesce(v_o.source_ref, ''), '#', 1) from '^posts:([0-9]{1,18})$')::bigint;
        if v_post is null then raise exception using errcode = 'P1821', message = 'not_a_post_unit'; end if;
        if not public.fn_post_is_public_v1(v_post) then raise exception using errcode = 'P1821', message = 'post_not_public'; end if;
        if v_o.meta #> '{ext,post_unit,closed}' is not null then raise exception using errcode = 'P1821', message = 'not_in_the_post'; end if;
        if v_o.status = 'rejected' then raise exception using errcode = 'P1821', message = 'rejected'; end if;
        if v_o.owner_person_id is not null then raise exception using errcode = 'P1821', message = 'belongs_to_a_person'; end if;

        -- the claim is checked again by the engine at the moment of the decision
        v_results := coalesce(v_o.meta #> '{ext,post_unit,results}', v_o.engine_detail->'results');
        if jsonb_typeof(v_results) is distinct from 'array' or jsonb_array_length(v_results) = 0
           or exists (select 1 from jsonb_array_elements(v_results) e
                       where (e->>'value')::bigint is distinct from v_o.value::bigint
                          or coalesce(public.gematria_method_resolve_v1(e->>'expression', (e->>'value')::bigint, e->>'method')->>'state', '') <> 'ok') then
          raise exception using errcode = 'P1821', message = 'claim_not_verified';
        end if;

        if v_o.status = 'candidate' then
          r := public.admin_research_review(v_id, 'approve', null, false);
          if not coalesce((r->>'ok')::boolean, false) then raise exception using errcode = 'P1821', message = coalesce(r->>'error', 'refused'); end if;
          v_changed := true;
        end if;
        if v_o.privacy_scope <> 'public' then
          r := public.admin_research_set_publication_v1(v_id, true, c_note);
          if not coalesce((r->>'ok')::boolean, false) then raise exception using errcode = 'P1821', message = coalesce(r->>'error', 'refused'); end if;
          v_changed := true;
        end if;
        if coalesce(v_o.meta #>> '{governance,published}', '') <> 'true' then
          update public.research_objects o
             set meta = jsonb_set(coalesce(o.meta, '{}'::jsonb), '{governance}', coalesce(o.meta->'governance', '{}'::jsonb)
                          || jsonb_build_object('published', true, 'published_at', now(), 'publication_rule', 'owner_publication_approval'))
           where o.id = v_id;
          v_changed := true;
        end if;

        if v_place then
          select * into v_o from public.research_objects where id = v_id;
          if v_o.status = 'approved' then
            r := public.admin_research_review(v_id, 'canonicalize', 'match', false);
            if not coalesce((r->>'ok')::boolean, false) then raise exception using errcode = 'P1821', message = coalesce(r->>'error', 'refused'); end if;
            v_changed := true;
          end if;
          if v_o.promoted_node_id is not null then v_tree := 'placed';
          else
            select n.id into v_node from public.nodes n where n.type = 'number' and n.is_active and n.label = v_o.value::text order by n.id limit 1;
            if v_node is null then v_tree := 'number_not_in_tree';   -- reported; the publication stays
            else
              r := public.admin_research_attach_existing_graph_node_v1(v_id, v_node, c_note);
              if coalesce((r->>'ok')::boolean, false) then v_tree := 'placed'; v_changed := true; else v_tree := coalesce(r->>'error', 'refused'); end if;
            end if;
          end if;
        end if;
        if not v_changed then
          raise exception using errcode = 'P1821', message = case when v_tree is null then 'already_published' when v_tree = 'placed' then 'already_placed' else v_tree end;
        end if;
      exception
        when sqlstate 'P1821' then v_err := sqlerrm;
        when others then v_err := 'refused_by_the_database';
      end;

      if v_err is null then
        v_ok := v_ok + 1; v_touched := v_touched || to_jsonb(v_id);
        v_items := v_items || jsonb_strip_nulls(jsonb_build_object('id', v_id, 'published', true, 'in_stack', v_stack, 'tree', v_tree,
          -- a unit outside the stack reaches the World only through the client's own list of units; nothing else depends on it
          'world', case when v_stack is not true then 'needs_stack_or_registry' end));
      else
        v_refused := v_refused || jsonb_build_object(v_err, coalesce((v_refused->>v_err)::int, 0) + 1);
        if jsonb_array_length(v_sample) < 20 then v_sample := v_sample || jsonb_strip_nulls(jsonb_build_object('id', v_id, 'why', v_err, 'in_stack', v_stack)); end if;
      end if;
    end loop;

    if v_apply and v_ok > 0 then
      insert into public.decision_ledger (decision_type, subject_type, subject_ref, candidate, domain, human_decision, human_reason, decided_by, status)
      values ('material_bulk', 'research_material', 'post_unit_publish',
        jsonb_build_object('action', 'post_unit_publish', 'args', jsonb_build_object('place', v_place), 'at', now(), 'ids', to_jsonb(v_ids), 'findings', v_touched,
                           'messages', '[]'::jsonb, 'created', '[]'::jsonb, 'done', v_ok, 'refused', v_refused),
        'reality_graph', 'approve', c_note, v_actor::text, 'executed')
      returning id into v_receipt;
    end if;
    if not v_apply then raise exception using errcode = 'P1820', message = 'preview'; end if;   -- take back everything this block did
  exception when sqlstate 'P1820' then null;
  end;

  return jsonb_build_object('ok', true, 'applied', v_apply, 'action', 'post_unit_publish', 'place', v_place, 'rows', cardinality(v_ids), 'done', v_ok,
    'refused', v_refused, 'refused_sample', v_sample, 'items', v_items, 'code', case when not v_apply then v_code end, 'receipt', v_receipt);
end
$function$;

-- 8. The owner's answer to a doubt ----------------------------------------------------------------------------------------------------------------
-- The intake found a row of another writer that may be the same finding as a unit (needs_decision). The answer is one of two:
--   same       with the row: that row is the unit's finding. It keeps its address and its words and gets the unit's mark
--   separate   without a row: none of the rows is. The unit gets its own private candidate
-- The same two steps as above: a preview that takes everything back and returns a code, then the code. The receipt in decision_ledger is the memory of
-- the answer (who, when, the unit, the claims by their fingerprint, the rows): the next intake reads it there. admin_material_bulk_v1('undo', ...)
-- takes the answer back, and the case waits again. Nothing is approved, opened or published here.
create or replace function public.admin_post_unit_decide_v1(p_post_id bigint, p_unit_id text, p_value integer, p_answer text, p_row uuid default null, p_code text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_actor uuid := auth.uid();
  v_apply boolean := p_code is not null;
  v_ref text := 'posts:' || p_post_id || '#' || p_unit_id;
  v_case jsonb; v_after jsonb; v_rows jsonb; v_code text; v_receipt uuid; v_err text;
begin
  if not coalesce(public.rd_is_admin(), false) then raise exception 'admin only' using errcode = '42501'; end if;
  if v_ref is null or p_value is null or coalesce(p_answer, '') not in ('same', 'separate') or (p_answer = 'same') is distinct from (p_row is not null) then
    return jsonb_build_object('ok', false, 'error', 'same_with_a_row_or_separate_without');
  end if;

  begin
    -- the post is read again first, so the answer is about what it says now
    select g into v_case from jsonb_array_elements(public.post_unit_intake_v1(p_post_id)->'units') u, jsonb_array_elements(u->'groups') g
     where u->>'unit_id' = p_unit_id and (g->>'value')::int = p_value limit 1;
    if v_case->>'result' is distinct from 'needs_decision' then raise exception using errcode = 'P1821', message = 'no_decision_waits'; end if;
    if p_row is not null and not v_case->'rows' ? p_row::text then raise exception using errcode = 'P1821', message = 'row_not_in_the_case'; end if;
    v_code := md5(concat_ws('|', 'post_unit_decision', v_ref, v_case->>'fingerprint', p_answer, p_row, v_case->>'rows'));
    if v_apply and p_code <> v_code then raise exception using errcode = 'P1821', message = 'selection_changed_since_preview'; end if;
    select jsonb_agg(jsonb_build_object('id', o.id, 'statement', o.statement, 'source_ref', o.source_ref, 'status', o.status, 'privacy_scope', o.privacy_scope) order by o.created_at, o.id)
      into v_rows from public.research_objects o where v_case->'rows' ? o.id::text;

    insert into public.decision_ledger (decision_type, subject_type, subject_ref, candidate, domain, human_decision, human_reason, decided_by, status)
    values ('material_bulk', 'research_material', 'post_unit_decision',
      jsonb_build_object('action', 'post_unit_decision', 'at', now(), 'ids', v_case->'rows', 'findings', '[]'::jsonb, 'messages', '[]'::jsonb, 'created', '[]'::jsonb, 'done', 1, 'refused', '{}'::jsonb,
        'args', jsonb_build_object('unit_ref', v_ref, 'value', p_value, 'fingerprint', v_case->>'fingerprint', 'answer', p_answer, 'row', p_row, 'rows', v_case->'rows', 'reason', v_case->>'reason')),
      'reality_graph', 'modify', 'post unit: ' || p_answer || ' finding', v_actor::text, 'executed')
    returning id into v_receipt;

    -- the intake follows the answer
    select g into v_after from jsonb_array_elements(public.post_unit_intake_v1(p_post_id)->'units') u, jsonb_array_elements(u->'groups') g
     where u->>'unit_id' = p_unit_id and (g->>'value')::int = p_value limit 1;
    if v_after->>'id' is null then raise exception using errcode = 'P1821', message = coalesce(v_after->>'reason', 'refused'); end if;
    -- a candidate of the unit that was closed while the case waited is not created by the answer: undoing the answer returns it, and does not delete it
    update public.decision_ledger d
       set candidate = d.candidate || jsonb_build_object(case when p_answer = 'separate' and exists (select 1 from public.research_objects o where o.id = (v_after->>'id')::uuid and o.created_at = now())
                                                              then 'created' else 'findings' end, jsonb_build_array(v_after->>'id'))
     where d.id = v_receipt;
    update public.word_review_queue q
       set status = case when p_answer = 'same' then 'merged' else 'rejected' end, decided_by = v_actor::text, decided_at = now(), updated_at = now(),
           flags = jsonb_set(q.flags, '{post_unit,decision}', to_jsonb(v_receipt))
     where q.extracted = v_ref || ' = ' || p_value;
    if not v_apply then raise exception using errcode = 'P1820', message = 'preview'; end if;   -- take back everything this block did
  exception
    when sqlstate 'P1820' then v_receipt := null;
    when sqlstate 'P1821' then return jsonb_build_object('ok', false, 'error', sqlerrm);
  end;

  return jsonb_strip_nulls(jsonb_build_object('ok', true, 'applied', v_apply, 'action', 'post_unit_decision', 'unit_ref', v_ref, 'value', p_value, 'answer', p_answer, 'reason', v_case->>'reason',
    'rows', v_rows, 'result', v_after->>'result', 'id', case when v_apply or p_answer = 'same' then v_after->>'id' end, 'code', case when not v_apply then v_code end, 'receipt', v_receipt));
end
$function$;

revoke all on function public.fn_post_units_v1(text), public.fn_post_unit_claims_v1(text), public.fn_post_is_public_v1(bigint),
  public.fn_post_unit_row_says_v1(public.research_objects, text[], integer, text),
  public.post_unit_intake_v1(bigint), public.trg_post_unit_intake_v1() from public, anon, authenticated;
grant execute on function public.post_unit_intake_v1(bigint) to service_role;
revoke all on function public.admin_post_unit_publish_v1(uuid[], boolean, text), public.admin_post_unit_decide_v1(bigint, text, integer, text, uuid, text) from public, anon;
grant execute on function public.admin_post_unit_publish_v1(uuid[], boolean, text), public.admin_post_unit_decide_v1(bigint, text, integer, text, uuid, text) to authenticated;   -- the first line of each refuses everyone but an administrator
commit;
