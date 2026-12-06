-- 337 · שמירת השיטה שנבחרה בקליטה (essence_method) לשני הביטויים של יניב לוי. NOT APPLIED — ממתין לאישור מפורש של ZURIEL.
-- מנגנון קיים בלבד (תקדימים: "ימין ושמאול תפרצי" = מילוי/2026; "רוסיה איראן סין ארהב" = מסתתר/1237): other_value + other_method + essence_method + essence_locked.
-- אין קשרים, אין מנגנון חדש. שאר השיטות (548, 1426, 1169, 1819...) נשארות ב-all_values להעמקה.
do $es$
declare v_a uuid; v_b uuid; r int;
begin
  select id into v_a from public.gematria_words where phrase='הימין נגד השמאל' and vip_source='יניב לוי' and is_published and is_verified;
  select id into v_b from public.gematria_words where phrase='הימין נגד השמאל תשפז' and vip_source='יניב לוי' and is_published and is_verified;
  if v_a is null or v_b is null then raise exception 'guard: expected both Yaniv words'; end if;
  if public.fn_method_value('מסתתר','הימין נגד השמאל') is distinct from 776 then raise exception 'engine: mistater != 776'; end if;
  if public.fn_method_value('רגיל','הימין נגד השמאל תשפז') is distinct from 1335 then raise exception 'engine: ragil != 1335'; end if;
  update public.gematria_words set other_value=776, other_method='מסתתר', essence_method='מסתתר', essence_locked=true where id=v_a and other_method is null;
  get diagnostics r = row_count; if r<>1 then raise exception 'guard: word A already has other_method'; end if;
  update public.gematria_words set other_value=1335, other_method='רגיל', essence_method='רגיל', essence_locked=true where id=v_b and other_method is null;
  get diagnostics r = row_count; if r<>1 then raise exception 'guard: word B already has other_method'; end if;
  if (select count(*) from public.gematria_words where essence_method='מסתתר' and essence_locked) <> 2 then raise exception 'guard: unexpected locked-mistater count'; end if;
end $es$;
