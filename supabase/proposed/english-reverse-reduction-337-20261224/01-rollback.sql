-- PROPOSAL. Rollback of 01-activate.sql: the exact previous row.
begin;
set local lock_timeout = '3s';
do $$
declare n int;
begin
  update public.gematria_methods
     set active = false, dependency_verified_at = null,
         sub = 'RECONSTRUCTED · CONFLICT OPEN: canonical Reverse Ordinal→1..9 reduction disagrees with legacy bridge scanner rows · inactive/non-scannable',
         input_schema = input_schema || '{"formula_status": "reconstructed_conflict_open"}', output_schema = output_schema || '{"status": "reconstructed_unverified"}',
         source_of_truth = replace(source_of_truth, E'\n[CONFLICT CLOSED 2026-12-24] The registered function stands. The old scanner was one place off, was corrected, and its two bridges were withdrawn.', '')
   where method_key = 'en_reverse_reduction' and active and input_schema ->> 'formula_status' = 'engine_verified' and source_of_truth like '%[CONFLICT CLOSED 2026-12-24]%';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'reverse-reduction-337: the activated state changed; stop and re-read'; end if;
end $$;
commit;
