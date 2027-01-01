-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4).
-- traffic_intelligence_law v17 -> v18: the text catches up with what the server does since 31.12.2026. v17 stays word for word as history. No threshold, permission or function changes.
begin;
set local lock_timeout='5s';
do $v18$
declare v17 public.nodes%rowtype; v_text text; v_day text := to_char(now() at time zone 'Asia/Jerusalem','YYYY-MM-DD');
begin
  select * into v17 from public.nodes where type='rule' and rule_id='traffic_intelligence_law' and is_active for update;
  if v17.rule_version is distinct from 17 or md5(v17.description) <> '77c623fb7798c6fc9e3eb6b734ba9b77' then
    raise exception 'traffic_intelligence_law changed since it was read; read it again before applying';
  end if;
  v_text := v17.description || E'\n\n' || $text$[UPDATE v18 · הסף חל על כל מדד בנפרד · Human Gate ZURIEL]
1. הסף הקיים, 10 אירועים ו־5 מבקרים שונים, חל על כל מדד בנפרד ולא רק על הסך שהוא חלק ממנו. זה הדין לכל מדד ב־research_pulse_2029.totals, לפעילות אנושית ולפעילות לא ידועה, ולכל קורא ציבורי חדש של פעילות מבקרים.
2. מדד מתחת לסף נמסר ריק (null). הוא אינו אפס ואינו הערכה, והמסך אינו מציג אותו כאפס.
3. הבדיקה נעשית בשרת, לפני שהתשובה נשמרת ונמסרת. הסתרה במסך היא הגנה נוספת ואינה תחליף.
4. הספים עצמם אינם משתנים. החריגים הקיימים נשארים כפי שהם: המגמות של שלושה מבקרים, ושכבת הפעילות הפתוחה. ספירת סורקים וגודל המאגר הציבורי אינם פעילות מבקרים, והסעיף אינו חל עליהם.$text$;
  if md5(v_text) <> '00831db7a7eb4b929c4535c29013f818' then raise exception 'the new text is not the approved text'; end if;
  update public.nodes set is_active=false where id=v17.id;
  insert into public.nodes(type,label,description,metadata,is_active,rule_id,rule_version,supersedes_version,depends_on,weight)
  values ('rule','Traffic Intelligence v18 — The Floor Holds For Every Measure',v_text,
    (v17.metadata - 'rule_guard') || jsonb_build_object('change','FLOOR_PER_MEASURE','supersedes','v17','locked_at',v_day,'human_gate','ZURIEL '||v_day,'owner_check','EXTEND_EXISTING'),
    true,'traffic_intelligence_law',18,17,v17.depends_on,v17.weight);
end $v18$;
commit;
