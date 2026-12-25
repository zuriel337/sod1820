-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4). Step 1, before apply.sql.
-- traffic_intelligence_law v15 -> v16. A new version is a new row; v15 stays, inactive, unchanged.
begin;
set local lock_timeout = '5s';
do $run$
declare v_n int;
begin
  update public.nodes set is_active = false where id = 'ca89f7e8-8f83-44d6-8b49-28c82ff43853' and type = 'rule' and rule_id = 'traffic_intelligence_law' and rule_version = 15
    and is_active and md5(description) = '46a80ab6f4d26a42ae647d3d6f80d81b';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'drift: traffic_intelligence_law v15 is not the approved base'; end if;
  insert into public.nodes(type, label, description, metadata, is_active, rule_id, rule_version, supersedes_version, depends_on, weight)
  select 'rule', 'Traffic Intelligence v16 — Public Research Trends', rtrim(n.description, E'\n') || E'\n\n' || $v16$[UPDATE · מחקר ציבורי, מחקר פרטי ומגמות · אישור ZURIEL, 25.12.2026]

1. חיפוש וחישוב פתוחים גם לאורחים. ברירת המחדל היא מחקר ציבורי. מתג "מחקר פרטי" אחד זמין לכולם, גם לאורחים, במחשבון ובצופן.

2. במחקר פרטי לא נשלחים חישוב, חיפוש, מספר או ביטוי. פתיחת דף מספר נספרת כצפייה בדף, בלי המספר. מסע החיים אינו נכלל במגמות בשום מצב.

3. מגמה ציבורית היא מספר, או ביטוי שכבר פורסם באתר, ששלושה מבקרים שונים לפחות חקרו ב־14 הימים המלאים האחרונים (שעון ישראל).
   מציגים מקום ברשימה, וכיוון רק כשיש שלושה מבקרים לפחות בכל אחד משני השבועות. אין מציגים כמות, שם, שעה, מכשיר או מקום.
   הרשימה מתעדכנת פעם ביום. ביטוי שהוסתר או ירד מפרסום יורד ממנה מיד. המקור היחיד הוא research_pulse_2029 בחלון של 336 שעות.
   זהו חריג מפורש לרצפה של 10 אירועים ו־5 מבקרים ולכלל המסכה, ורק למגמה הזאת. בכל מדד אחר הם נשארים כפי שהם.

4. מחיפוש ציבורי שהסתיים נשמרים רק ערכו הרגיל, ומזהה הביטוי אם הוא כבר פורסם באתר. הטקסט שהוקלד אינו נשמר במדידה.
   אין שימוש לאחור ב־search_log או בחיפושים שקדמו לגרסה הזאת. צפיות קודמות בדפי מספר ציבוריים נכללות.

5. מגמה אומרת מה אנשים חוקרים. היא אינה ממצא, אינה אימות ואינה פרסום, ואין מחברים אותה עם ממצאים או עם פרסומים של חוקרים.
   שמות של מחפשים אינם מוצגים, גם לא של מחוברים. חוקר מופיע בשמו רק בפרסום שיזם.

6. חריג יחיד לכלל "אירועים, לא אנשים": מותר להציג לציבור כמה מבקרים שונים חישבו גימטריה או חיפשו בצופן בחלון ובשעה האחרונה, מתוך research_pulse_2029.researchers בלבד. הרצפה היא 10 פעולות ו־5 מבקרים. המסך אומר שמבקר משני מכשירים נספר פעמיים. אין פילוח לפי מספר, ביטוי, חוקר או מקום.$v16$,
    (n.metadata - 'rule_guard') || jsonb_build_object('change', 'PUBLIC_RESEARCH_TRENDS', 'supersedes', 'v15', 'locked_at', '2026-12-25', 'human_gate', 'ZURIEL 2026-12-25', 'owner_check', 'EXTEND_EXISTING'),
    true, 'traffic_intelligence_law', 16, 15, n.depends_on, n.weight from public.nodes n where n.id = 'ca89f7e8-8f83-44d6-8b49-28c82ff43853';
end $run$;
commit;
