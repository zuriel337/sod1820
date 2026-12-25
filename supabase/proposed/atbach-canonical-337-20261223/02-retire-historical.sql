-- PROPOSAL. Not applied. Run only after the site that shows Rabenu Hananel is live; needs ZURIEL's exact approval of this file.
-- The historical table stops being offered. Its row, its function and every stored result stay as history; nothing is deleted.
-- The two rows trade places in the registry's order, so the site's Atbach stands where Atbach always stood (after Albam).
begin;
set local lock_timeout = '3s';
do $$
begin
  if (select count(*) from public.gematria_methods where method_key = 'אטבח_רבנו_חנאל' and active and version = 2 and sort_order = 31 and display_label = 'אטב״ח') <> 1
     or (select count(*) from public.gematria_methods where method_key = 'אטבח' and version = 1 and active and sort_order = 10 and display_label = 'אטבח' and function = 'fn_atbach') <> 1
  then raise exception 'atbach-337: the baseline changed; stop and re-read'; end if;
end $$;
update public.gematria_methods set active = false, display_label = 'אטב״ח · הטבלה הישנה', sort_order = 31 where method_key = 'אטבח';
update public.gematria_methods set sort_order = 10 where method_key = 'אטבח_רבנו_חנאל';
do $$
begin
  if public.fn_method_value('אטבח_רבנו_חנאל', 'משיח') is distinct from 352 or public.fn_method_value('אטבח', 'משיח') is not null
  then raise exception 'atbach-337: the site is not left with one Atbach; stop'; end if;
end $$;
commit;
-- Rollback (one transaction):
-- update public.gematria_methods set active = true, display_label = 'אטבח', sort_order = 10 where method_key = 'אטבח';
-- update public.gematria_methods set sort_order = 31 where method_key = 'אטבח_רבנו_חנאל';
