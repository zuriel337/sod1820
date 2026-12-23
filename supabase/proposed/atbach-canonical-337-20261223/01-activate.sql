-- PROPOSAL. Not applied. Needs ZURIEL's exact approval of this file (CLAUDE.md §0.4).
-- Atbach by Rabenu Hananel becomes the active Atbach. The function already exists and is verified; only its registry row changes.
-- The historical row «אטבח» and its stored results are not touched here (see 02-retire-historical.sql).
begin;
set local lock_timeout = '3s';
do $$
begin
  if (select md5(pg_get_functiondef('public.fn_atbach_rabenu_hananel(text)'::regprocedure))) <> 'd701be29f3e17fc9282ca9ec9ade7c3f'
     or (select md5(pg_get_functiondef('public.fn_atbach_rabenu_hananel_transform(text)'::regprocedure))) <> '118c452cb97aa8f9ddc187753e3560ad'
     or (select count(*) from public.gematria_methods where method_key = 'אטבח_רבנו_חנאל' and version = 2 and active = false and scannable = false and function = 'fn_atbach_rabenu_hananel') <> 1
  then raise exception 'atbach-337: the baseline changed; stop and re-read'; end if;
  -- Five values printed by the source software or published in the site's posts.
  if public.fn_atbach_rabenu_hananel('סוף יצר הרע') <> 844 or public.fn_atbach_rabenu_hananel('יהוה ומשיח ילחמו') <> 776
     or public.fn_atbach_rabenu_hananel('משיח בן יוסף בימינו') <> 776 or public.fn_atbach_rabenu_hananel('מקדש אדני') <> 776
     or public.fn_atbach_rabenu_hananel('משיח') <> 352
  then raise exception 'atbach-337: a source value is not reproduced; stop'; end if;
end $$;
update public.gematria_methods
   set active = true, display_label = 'אטב״ח', sub = 'רבנו חננאל · כל אות מתחלפת בבת זוגה המשלימה'
 where method_key = 'אטבח_רבנו_חנאל';
do $$
begin
  if public.fn_method_value('אטבח_רבנו_חנאל', 'סוף יצר הרע') is distinct from 844 then raise exception 'atbach-337: the active method does not answer'; end if;
end $$;
commit;
-- Rollback:
-- update public.gematria_methods set active = false, display_label = 'א״ט־ב״ח · רבנו חנאל',
--   sub = 'SOURCE-EXACT RECONSTRUCTION · Rabenu Chananel · verified fixtures · inactive/non-scannable' where method_key = 'אטבח_רבנו_חנאל';
