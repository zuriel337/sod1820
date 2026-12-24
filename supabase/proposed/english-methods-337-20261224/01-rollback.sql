-- PROPOSAL. Not applied. Undoes 01-activate.sql exactly; needs ZURIEL's exact approval of this file (CLAUDE.md §0.4).
begin;
set local lock_timeout = '3s';
do $$
begin
  perform 1 from public.gematria_methods where method_key like 'en\_%' for update;
  if (select count(*) from public.gematria_methods m
      join (values ('en_ordinal', 'מיקום האות באלף־בית האנגלי: A=1 עד Z=26'),
                   ('en_full_reduction', 'מיקום האות מצומצם לספרה אחת: A=1 עד I=9, ושוב מ־J=1'),
                   ('en_reverse_ordinal', 'האלף־בית האנגלי הפוך: A=26 עד Z=1')) w(k, sub) on w.k = m.method_key and w.sub = m.sub
      where m.active and not m.scannable and m.version = 1) <> 3
  then raise exception 'english-337: the activated state changed; stop and re-read'; end if;
end $$;
update public.gematria_methods
   set active = false, sub = 'CANONICAL SQL IMPLEMENTATION · GOLDEN FIXTURES VERIFIED · inactive/non-scannable'
 where method_key in ('en_ordinal', 'en_full_reduction', 'en_reverse_ordinal');
do $$
begin
  if public.fn_method_value('en_ordinal', 'Secret') is not null then raise exception 'english-337: rollback did not take'; end if;
end $$;
commit;
