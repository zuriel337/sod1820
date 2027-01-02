-- PROPOSAL, not applied. Adds one section to the live document "publishing_conventions" (project_codex id 4), approved in words by ZURIEL on 29.12.2026.
-- It changes the document only: no post, table, function, permission or notification. It stops when the document was edited since it was read.
begin;
do $do$
declare
  addition constant text := $dim5$
## מימד חמש · חדר אחד לכל סרטון ועדכון אוטומטי · 29.12.2026 (החלטת ZURIEL · DIMENSION_FIVE_ROOMS_20261229)
1. חמישה חדרים: ה התעוררות (הניצוץ הפנימי, גילוי עצמי ואור) · מ מחשבה (בחירה, דמיון ותודעה) · ש שפה (מילים, אותיות, מספרים, סמלים ותדרים) · י יקום (כוכבים, עולמות וממדים) · ח חיבור (אהבה, סליחה, רגשות, גוף ונפש, אחדות).
2. לכל סרטון ציבורי בקטגוריה «מימד חמש» חדר ראשי אחד. החדר מחושב מחדש בכל טעינה מהתגיות, מהכותרת ומהתקציר של הפוסט. סרטון שאינו ברור אינו משויך בניחוש: הוא מופיע ברשימה «ממתינים לשיוך» במרכז הניהול, ובינתיים מוצג בין האחרונים בלי חדר.
3. קביעה ידנית נשמרת בתגית פנימית אחת בפוסט: 2029-dim5-room- ואחריה awakening, mind, language, universe או connection. היא גוברת על החישוב, נשמרת בעריכות הבאות ואינה מוצגת לקורא. מי שמעדכן תגיות של פוסט, אדם או סוכן, משאיר תגיות שמתחילות ב־2029- כפי שהן.
4. בפרסום חדש אין צעד נוסף: כותרת, תקציר ותגיות שמתארים את הנושא מספיקים. אין לרשום מזהי פוסטים בקוד, ליצור עותק של פוסט או לשנות ייחוס כדי להכניסו לחדר.
5. החדש ביותר מוביל לפי תאריך הפרסום. הסרטון המוביל אינו חוזר ברשימת ההמשך, והבא אחריו עולה כשהוא יורד. המונים מחושבים מהפריטים עצמם. בפוסט עם שני סרטונים כל סרטון נספר ומוצג בנפרד, בשמו הקבוע.
6. תת־הסדרה «מעבר לכוכבים» עומדת בחדר היקום, מהחדש לישן, ולצידה כל הפרקים לפי סדר פרסומם.
7. חדר, קטגוריה, סדרה, מפרסם וסוג מדיה הם חמישה דברים נפרדים. שיוך לחדר אינו חברות בסדרה ואינו משנה מפרסם או קרדיט. סרטון של יוצר אורח עומד בחדר כפריט של הקטגוריה.
בעל הכלל בקוד: src/lib/research/dimensionFiveRooms.js. בחוזה התוכן: SOD1820_CONTENT_FOUNDATION_CONTRACT.md §5.1.
$dim5$;
  now_body text;
begin
  select body into strict now_body from public.project_codex where id = 4 and slug = 'publishing_conventions' for update;
  if position('DIMENSION_FIVE_ROOMS_20261229' in now_body) > 0 then raise exception 'already applied'; end if;
  if md5(now_body) <> '57a396ed53e3b8123433d04a07de4663' then raise exception 'the document changed since 29.12.2026: read it again and update the hash'; end if;
  update public.project_codex set body = now_body || addition, updated_at = now() where id = 4;
end $do$;
commit;
