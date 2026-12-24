-- SUPERSEDED (24.12.2026). DO NOT APPLY. Replaced by the canonical identity of package 20A (fn_research_claim_uid) and the shared eligibility core (fn_research_open_findings_v1).
-- Reason (package 20A, read-only audit of 10,292 public research rows): this rule merged findings with a different numeric value (124 groups) and mixed approved with pending (98 groups).
-- ZURIEL, 24.12.2026: no competing identity; evidence approval is per evidence; different values and calculation methods stay different findings.
-- Kept only as history. Any change of the identity belongs to 20A and goes to the owner as a separate decision with before/after counts.
-- PROPOSAL ONLY. NOT APPLIED. Needs ZURIEL's explicit approval for this exact file and SHA (CLAUDE.md 0.4). Task 337, 24.12.2026.
-- ZURIEL, 24.12.2026: the same finding in different wordings is ONE finding; keep every wording, source, researcher and credit; never merge two
-- findings only because they share a gematria value. Identity owner: package 20A (fn_research_claim_uid). This file is the rule proposed to 20A.
-- The identity of a finding is the SET of expressions it speaks about (quoted terms, or the two sides of an unquoted "A ↔ B"). If it quotes none, it is
-- its own normalized text. «שבנו ↔ משיח» worded three ways, in two messages, is one finding; a single expression and a pair are two findings.
-- Pure and immutable: it reads nothing, writes nothing, and is the only object this file creates. Intended use: in research_findings_v1 and in
-- research_findings_list_v1, replace the claim key  fn_research_claim_uid(statement)  by  fn_finding_identity_v1(statement)  (one change, both readers).
-- JS twin for the preview: src/lib/community/communityFindingIdentity2029.js (the isolated test asserts they agree on every frozen statement).
begin;
do $gate$ begin
  if to_regprocedure('public.fn_finding_identity_v1(text)') is not null then raise exception 'fn_finding_identity_v1 already exists'; end if;
end $gate$;

create function public.fn_finding_norm_v1(p text) returns text
language sql immutable parallel safe
set search_path to 'public', 'pg_temp'
as $$ select btrim(regexp_replace(regexp_replace(translate(regexp_replace(coalesce(p, ''), '[\u0591-\u05C7]', '', 'g'), 'ךםןףץ', 'כמנפצ'), '[^א-תa-zA-Z0-9 ]', ' ', 'g'), ' +', ' ', 'g')) $$;

create function public.fn_finding_terms_v1(p text) returns text[]
language plpgsql immutable parallel safe
set search_path to 'public', 'pg_temp'
as $function$
declare v_src text := coalesce(p, ''); v_terms text[];
begin
  select array_agg(distinct t order by t) into v_terms from (
    select public.fn_finding_norm_v1(m[1]) as t from regexp_matches(v_src, '[«“]([^»”]{1,80})[»”]', 'g') m
    union all
    select public.fn_finding_norm_v1(m[1]) from regexp_matches(v_src, '(?:^|[\s(])"([^"]{1,80})"(?=$|[\s.,;:)])', 'g') m
  ) q where t <> '';
  if v_terms is not null then return v_terms; end if;
  if position('↔' in v_src) > 0 then
    select array_agg(distinct t order by t) into v_terms from (
      select public.fn_finding_norm_v1(regexp_replace(part, '\([^)]*\)', '', 'g')) as t from unnest(string_to_array(v_src, '↔')) part) q where t <> '';
    return v_terms;
  end if;
  return null;
end
$function$;

create function public.fn_finding_identity_v1(p text) returns text
language sql immutable parallel safe
set search_path to 'public', 'pg_temp'
as $$ select case when public.fn_finding_terms_v1(p) is not null then 'set:' || array_to_string(public.fn_finding_terms_v1(p), '|') else 'text:' || public.fn_finding_norm_v1(p) end $$;

revoke all on function public.fn_finding_norm_v1(text), public.fn_finding_terms_v1(text), public.fn_finding_identity_v1(text) from public;
grant execute on function public.fn_finding_identity_v1(text) to anon, authenticated;
commit;
