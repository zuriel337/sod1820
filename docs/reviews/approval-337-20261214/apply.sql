-- PROPOSAL ONLY · 337 · 1bc01f3b-3dee-40dd-aee0-3a0b3af36e1e
-- Separate exact authorization required before execution. No migration runner.
begin;
set local lock_timeout = '3s';
do $package$
declare
  oldrow public.nodes%rowtype;
  src public.nodes%rowtype;
  cur public.nodes%rowtype;
  v record;
  next_text text;
  next_meta jsonb;
begin
  for v in select * from (values
    ('deploy_on_request',5,'d79db590-e8c0-4084-9211-74914daa9e2a'::uuid,
      '47a41b54f6d6b24baf6f312e4f3b134255f2ba6453e65c6219df1d0277b217a1',
      'de2311d0d76d4b80adb05e1b90ef025cb0d0ad7d0af496d534612e22d207d917',
      'c6ad6995902ef999b86e847217cdd36a68d3abbccb63dba01260ba4d3bd26eba',
      'Release v6 · explicit scoped package approval',
      $prefix$[deploy_on_request v6 · EXTEND_EXISTING · החלטת 1bc01f3b-3dee-40dd-aee0-3a0b3af36e1e מ־14.12.2026]
לכל סוכני SOD1820, כולל ChatGPT, Work, Codex ו־Claude. הקלה זו חלה רק כשגרסאות v6 ו־inter_agent_coordination_law v22 פעילות יחד והוראות ושערי השינוי התואמים כבר ב־main. היא מחליפה רק את חובת השאלה הנפרדת לכל פעולה מכוסה. אין הרשאה עומדת. מחוץ לחבילה תקפה ממשיכים במסלול האישור המדויק הקיים. הוראות הפריוויו הפרטי של v5 נשמרות.
1. צוריאל מאשר פעם אחת רשימה סגורה שהוצגה לו. מתעדים ביומן את הציטוט וההפניה להחלטה, מזהה משימה ומנהל שחרור יחיד בסשן, תוקף UTC עד 72 שעות לכל היותר, היקף, בסיס, ראשי PR מלאים, עץ בדוק לכל שילוב וסדר התלויות. קובעים פרויקט וסביבה, פעולות וגרסאות, יעדים מדויקים, נקודת חזרה מאומתת, תנאי קבלה ונסיגה. אין לחדש או להעביר לסשן אחר במשתמע. משתמשים ב־work_log ובשערי הסגירה והקבלה הקיימים. קלט טכני לבדו אינו סמכות.
2. לפני כל צעד מרעננים בעלות והחלטה תקפה, היעדר השהיה או מתחרה, מקור והיקף, תלויות, CI, בדיקות חובה, פרטיות, אבטחה, תקינות, תאימות ונקודת חזרה. אם כולם עברו מבצעים את השלב שכבר אושר בלי לחזור לבעלים. מזהה מיזוג שהוקצה מתקבל רק בהתאמת שני ההורים והעץ שנבדק. מזהה פריסה חדש מתקבל רק מהבנייה היחידה המורשית של אותו מקור ואותו פרויקט, לפי קבלה מתועדת, לפני שיוך הדומיינים שאושרו. מתעדים כל צעד ותוצאתו. אין לחזור על ביצוע, גם אם התוצאה לא ידועה. מבררים מול היעד. כשל עוצר את התלויים. עבודה עצמאית כשירה יכולה להמשיך בתחומה. חזרה מותרת רק אם נכללה במפורש, התקיים התנאי ונקודת החזרה נשמרה. אין חזרה אוטומטית.
3. ב־Activity מתעדים את התווית שהוצגה, לרבות via ChatGPT או via Vercel MCP. תווית לבדה אינה מוכיחה את דרך היצירה. בהיעדר גישה מתעדים את החסם ומצליבים תשובת יצירה מזוהה, יומן בנייה והגבלת מקור, זהות יוצר ודרך יצירה מוכחת, צוות, פרויקט, מאגר, SHA מלא, מזהה פריסה יחיד, מניפסט וגיבובי תוצר, הגנת המועמד ושיוכי הדומיינים לפני ואחרי. סתירה או חוסר מהותי עוצרים את הפעולה. אין להמציא תווית. פריסה חיה מחייבת אימות גרסה, קנרית וקבלה בפועל.
4. SQL ו־Edge רק בשורות נפרדות בחבילה עם יעד, גרסה וגיבוב מדויקים, תנאי קדם, זכאות, תאימות, קבלה ונסיגה מאומתת. שינוי מהותי, סודות, הרשאות, פרטיות, אבטחה, הוצאה, מחיקה בלתי הפיכה, הפצה שלא אושרה וכל הכרעת תוכן מוגנת נשארים בידי צוריאל. מרכזים רק החלטות חדשות. אישור החבילה אינו עוקף אישור פלטפורמה, שער כושל, איסור מפורש או השהיה. יתר כללי v5 נשמרים.

$prefix$),
    ('inter_agent_coordination_law',21,'e123675d-d09a-444b-aba5-e81950243729'::uuid,
      'f31dcc33d647d70cc975b705d3f7ffaf475d8faa084b8317bbd80119ddd6f62f',
      '85037d630f3e83920415e15b7da0732e556663e2d084bd6b2d5bd0714b9059c4',
      'bad27295b00e7dfe5bf82bac64c675eeb9d487a173d79280125421c01299082b',
      'Inter-Agent Coordination v22 · single manager and generated map order',
      $prefix$[inter_agent_coordination_law v22 · EXTEND_EXISTING · §95 · החלטת 1bc01f3b-3dee-40dd-aee0-3a0b3af36e1e]
לכל הסוכנים. רק כש־deploy_on_request v6 והוראות האכיפה התואמות פעילות, אישור חבילה תחום ניתן לביצוע בידי המנהל היחיד שצוין בו. משתמשים ברשומת ZURIEL_APPROVAL_RECORDED ביומן הקיים ובהוכחת בעלים ישירה. אישור מדיניות, אזכור, מסירה או PR ירוק אינם אישור חבילה. רושמים היקף, סדר תלות, סשן, מנהל, יעדים, ראיות, תוקף ויתרות. אימות מחדש אחרי שינוי או פקיעה. החלטות בעלים מתרכזות בבקשה אחת. לא חוזרים על שאלה שכבר הוכרעה בתוך התחום. השהיה, ביטול והסתייגות גוברים.
חריג טכני מצומצם לסעיף 7. כאשר כל החפיפה בין בקשות מיזוג היא docs/site-action-map-2029.json המחולל ואין חפיפת מקור, ייבוא, משמעות או כותב פעיל, המנהל מתעד הכרעת סדר לפי תלויות, מזהי הבקשות והראשים, שמירת המקורות ובדיקת התוצר שנוצר מחדש. משתמשים במחולל הקיים ובבדיקה על עץ השילוב. בלי העתקה עיוורת, שינוי מקור, דריסה, שינוי בעלות או דילוג על CI. אם משתנה ראש מאושר, נדרשת התאמה מחודשת להיקף ולאישור המדויק. תיאום טכני אינו אישור מיזוג. כל חפיפה אחרת נשארת בשערים הקיימים, כולל מרוץ תביעות, הקפאה ועבודה ללא PR. יתר כללי v21, תוקף, תיעוד פסיבי TO=ZURIEL, אחריות יחידה ושמירת היסטוריה נשמרים.

$prefix$)
  ) as p(k,base,id0,original,proposed,mhash,title,prefix) loop
    select * into strict oldrow from public.nodes where type='rule' and rule_id=v.k and is_active for update;
    select * into strict src from public.nodes where type='rule' and rule_id=v.k and rule_version=v.base and id=v.id0 for update;
    if oldrow.rule_version <> v.base+0
       or encode(sha256(convert_to(oldrow.description,'UTF8')),'hex') is distinct from v.original
       or encode(sha256(convert_to(src.description,'UTF8')),'hex') is distinct from v.original
       or encode(sha256(convert_to((src.metadata-'rule_guard')::text,'UTF8')),'hex') is distinct from v.mhash
       or exists(select from public.nodes where type='rule' and rule_id=v.k and rule_version>oldrow.rule_version)
       or oldrow.depends_on is distinct from src.depends_on
    then raise exception '337 contract drift %',v.k; end if;
    next_meta := (src.metadata-'rule_guard') || jsonb_build_object('release_package_337','work_log:1bc01f3b-3dee-40dd-aee0-3a0b3af36e1e','package_scope_only',true);

    next_text := v.prefix||src.description;
    update public.nodes set is_active=false where id=oldrow.id and is_active;
    if not found then raise exception '337 inactive %',v.k; end if;
    insert into public.nodes(type,label,description,metadata,is_active,rule_id,rule_version,depends_on,supersedes_version,weight,hebrew_date,axis_theme,gallery_id,identity_key)
    values ('rule',v.title,next_text,next_meta,true,v.k,oldrow.rule_version+1,src.depends_on,oldrow.rule_version,src.weight,src.hebrew_date,src.axis_theme,src.gallery_id,src.identity_key);
    select * into strict cur from public.nodes where type='rule' and rule_id=v.k and is_active;
    if cur.rule_version<>oldrow.rule_version+1 or cur.supersedes_version is distinct from oldrow.rule_version
       or encode(sha256(convert_to(cur.description,'UTF8')),'hex') is distinct from v.proposed
       or (cur.metadata-'rule_guard') is distinct from next_meta then raise exception '337 verification failed %',v.k; end if;
  end loop;
end $package$;
commit;
