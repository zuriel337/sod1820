-- PROPOSAL. Not applied. Needs ZURIEL's exact approval of this file (CLAUDE.md §0.4).
-- Reverse Reduction, the fourth registered English method: the conflict is closed in favour of the registered function, and it becomes active.
-- Run only after methods-trace-scanner-337-20261224/02-scanner.sql: until then a scanner that disagrees with it, and two approved bridges built on that error, are still live.
-- Only the registry row changes. No formula and no stored value changes, and scanning stays closed.
begin;
set local lock_timeout = '3s';
do $$
begin
  perform 1 from public.gematria_methods where method_key = 'en_reverse_reduction' for update;
  if md5(pg_get_functiondef('public.fn_en_reverse_reduction(text)'::regprocedure)) <> 'b5afad7804c6b7f394e5747eb7e6338d'
     or md5(pg_get_functiondef('public.direct_bridge_scan(jsonb)'::regprocedure)) <> '45c8c66cc0afd38de8785494bcbe2b24'
     or md5(pg_get_functiondef('public.run_direct_scan(text,text,jsonb)'::regprocedure)) <> 'd037d0ecde4386714f86548a2469b6e4'
  then raise exception 'reverse-reduction-337: a function changed, or 02-scanner was not applied; stop'; end if;
  if exists (select 1 from public.language_links where method = 'Reverse Reduction' and status = 'approved')
  then raise exception 'reverse-reduction-337: an approved bridge still rests on the old scanner; stop'; end if;
  if (select count(*) from public.gematria_methods where method_key = 'en_reverse_reduction' and not active and not scannable and in_engine and version = 1 and dependency_version = 1
        and dependency_verified_at is null and execution_kind = 'sql_function' and function = 'fn_en_reverse_reduction' and required_entitlement = 'public'
        and input_schema ->> 'formula_status' = 'reconstructed_conflict_open' and output_schema ->> 'status' = 'reconstructed_unverified'
        and sub = 'RECONSTRUCTED · CONFLICT OPEN: canonical Reverse Ordinal→1..9 reduction disagrees with legacy bridge scanner rows · inactive/non-scannable') <> 1
  then raise exception 'reverse-reduction-337: the baseline changed; stop and re-read'; end if;
  -- The definition itself, on all 26 letters: Reverse Ordinal, reduced to one digit.
  if exists (select 1 from generate_series(0, 25) i where public.fn_en_reverse_reduction(chr(97 + i)) <> (public.fn_en_reverse_ordinal(chr(97 + i)) - 1) % 9 + 1)
     or public.fn_en_reverse_reduction('good') <> 13 or public.fn_en_reverse_reduction('promise') <> 40
  then raise exception 'reverse-reduction-337: the definition is not reproduced; stop'; end if;
end $$;
update public.gematria_methods
   set active = true, dependency_verified_at = now(), sub = 'Reverse Ordinal מצומצם לספרה אחת: A=8 עד H=1, ושוב מ־I=9',
       input_schema = input_schema || '{"formula_status": "engine_verified"}', output_schema = output_schema || '{"status": "engine_verified"}',
       source_of_truth = source_of_truth || E'\n[CONFLICT CLOSED 2026-12-24] The registered function stands. The old scanner was one place off, was corrected, and its two bridges were withdrawn.'
 where method_key = 'en_reverse_reduction';
do $$
begin
  if public.fn_method_value('en_reverse_reduction', 'good') is distinct from 13 or public.fn_method_is_scannable('en_reverse_reduction')
  then raise exception 'reverse-reduction-337: the active method does not answer, or scanning opened; stop'; end if;
end $$;
commit;
