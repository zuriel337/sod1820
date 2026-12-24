-- PROPOSAL. Not applied. Needs ZURIEL's exact approval of this file (CLAUDE.md §0.4).
-- Three verified English methods become active: en_ordinal, en_full_reduction, en_reverse_ordinal.
-- Only the lifecycle flag and the one-line description change. No formula, value or stored result changes, and scanning stays closed.
-- en_reverse_reduction stays inactive: its conflict is open (see README.md).
-- Run only after the site with the reader change of the same branch is live.
begin;
set local lock_timeout = '3s';
do $$
begin
  perform 1 from public.gematria_methods where method_key like 'en\_%' for update;
  if exists (
    select 1 from (values
      ('fn_en_ordinal(text)', '65503f7c46d39f00f9095e6fc97bca21'),
      ('fn_en_full_reduction(text)', '53a7e0b955ddc274b5c300023f72b84b'),
      ('fn_en_reverse_ordinal(text)', 'e129d2b4b6a47f051b9b47a245d7fad1'),
      ('fn_en_reverse_reduction(text)', 'b5afad7804c6b7f394e5747eb7e6338d'),
      ('fn_dispatch_method(text,text)', '0fe84176047d7a445118ac1cd2205d12'),
      ('fn_method_value(text,text)', 'd49ac2c890c4be0454c911d535a6fe5e')
    ) f(sig, hash)
    where md5(pg_get_functiondef(to_regprocedure('public.' || f.sig))) is distinct from f.hash
  ) then raise exception 'english-337: a function changed; stop and re-read'; end if;
  if (select count(*) from public.gematria_methods where method_key like 'en\_%') <> 4
     or (select count(*) from public.gematria_methods m
         join (values ('en_ordinal', 'English Ordinal', 'fn_en_ordinal'), ('en_full_reduction', 'Full Reduction', 'fn_en_full_reduction'),
                      ('en_reverse_ordinal', 'Reverse Ordinal', 'fn_en_reverse_ordinal')) w(k, label, fn)
           on w.k = m.method_key and w.label = m.display_label and w.fn = m.function
         where not m.active and not m.scannable and m.in_engine and m.version = 1 and m.dependency_version = 1 and m.dependency_verified_at is not null
           and m.execution_kind = 'sql_function' and m.required_entitlement = 'public' and m.input_schema ->> 'formula_status' = 'engine_verified'
           and m.sub = 'CANONICAL SQL IMPLEMENTATION · GOLDEN FIXTURES VERIFIED · inactive/non-scannable') <> 3
     or (select count(*) from public.gematria_methods where method_key = 'en_reverse_reduction' and not active and not scannable
           and dependency_verified_at is null and input_schema ->> 'formula_status' = 'reconstructed_conflict_open') <> 1
  then raise exception 'english-337: the baseline changed; stop and re-read'; end if;
  -- The five approved, human-verified pairs that attest these methods in language_links.
  if public.fn_en_ordinal('Secret') <> 70 or public.fn_en_ordinal('throne') <> 80 or public.fn_en_full_reduction('glory') <> 32
     or public.fn_en_reverse_ordinal('priest') <> 75 or public.fn_en_reverse_ordinal('slave') <> 76
  then raise exception 'english-337: a source value is not reproduced; stop'; end if;
end $$;
update public.gematria_methods m
   set active = true, sub = w.sub
  from (values ('en_ordinal', 'מיקום האות באלף־בית האנגלי: A=1 עד Z=26'),
               ('en_full_reduction', 'מיקום האות מצומצם לספרה אחת: A=1 עד I=9, ושוב מ־J=1'),
               ('en_reverse_ordinal', 'האלף־בית האנגלי הפוך: A=26 עד Z=1')) w(k, sub)
 where m.method_key = w.k;
do $$
begin
  if public.fn_method_value('en_ordinal', 'Secret') is distinct from 70 or public.fn_method_value('en_full_reduction', 'glory') is distinct from 32
     or public.fn_method_value('en_reverse_ordinal', 'priest') is distinct from 75
  then raise exception 'english-337: an active method does not answer'; end if;
  if public.fn_method_value('en_reverse_reduction', 'good') is not null
     or exists (select 1 from public.gematria_methods where method_key like 'en\_%' and public.fn_method_is_scannable(method_key))
  then raise exception 'english-337: something else opened; stop'; end if;
end $$;
commit;
