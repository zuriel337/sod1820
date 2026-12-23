-- PROPOSAL. Not applied. Run only after the site that shows Rabenu Hananel is live; needs ZURIEL's exact approval of this file.
-- The historical table stops being offered. Its row, its function and every stored result stay as history; nothing is deleted.
begin;
set local lock_timeout = '3s';
do $$
begin
  if (select count(*) from public.gematria_methods where method_key = 'אטבח_רבנו_חנאל' and active) <> 1
     or (select count(*) from public.gematria_methods where method_key = 'אטבח' and version = 1 and active and function = 'fn_atbach') <> 1
  then raise exception 'atbach-337: the baseline changed; stop and re-read'; end if;
end $$;
update public.gematria_methods set active = false, display_label = 'אטב״ח · הטבלה הישנה' where method_key = 'אטבח';
commit;
-- Rollback:
-- update public.gematria_methods set active = true, display_label = 'אטבח' where method_key = 'אטבח';
