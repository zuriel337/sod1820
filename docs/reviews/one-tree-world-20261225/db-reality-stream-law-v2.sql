-- reality_stream_law v1 -> v2 · תובנה בעץ האחד: נאמנות למקור ופרסום
-- DRAFT · NOT APPROVED · NOT EXECUTED. Runs ONLY after ZURIEL's explicit approval of this exact text.
-- Target: Supabase linswmnnkjxvweumprav · public.nodes · type='rule'.
-- Guard: v1 must still be the single active row, with the exact description hash read on 25.12.2026
--   id 3defdfbc-9870-435e-b954-72eb30f5bbd3 · md5(description)=b4d1eb938880a6ca3ef1d6005660fe8b · length 1195.
-- Rollback (separate approval): reactivate v1, deactivate v2. History kept; nothing is deleted.
begin;
  do $$ declare v int; h text; n int; begin
    select count(*) into n from public.nodes where type='rule' and rule_id='reality_stream_law' and is_active;
    select rule_version, md5(description) into v, h from public.nodes
     where type='rule' and rule_id='reality_stream_law' and is_active;
    if n <> 1 or v is distinct from 1 or h is distinct from 'b4d1eb938880a6ca3ef1d6005660fe8b' then
      raise exception 'guard failed: active=% version=% md5=%', n, v, h; end if;
  end $$;

  insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version,
                            depends_on, supersedes_version, weight)
  select type,
         'חוק זרם המציאות v2 — תובנה בעץ האחד: נאמנות למקור ופרסום',
         description || E'\n\n' || $blk$## v2 — תובנה בעץ האחד: נאמנות למקור ופרסום (ZURIEL, 25.12.2026)

תחולה: נכנס לתוקף באישור מפורש של ZURIEL לנוסח הזה. גרסה 1 נשארת בתוקף, פרט לסעיף 5: תמונה אינה חובה ברמז. אינו אישור לפריסה או לפרסום של תובנה מסוימת.

1. **המילים הן המקור.** מילותיו של בעל התובנה הן המקור הקנוני שלה. אין לשכתב אותן, לשנות את משמעותן, לקצר אותן, להפוך אותן למאמר או להוסיף פרשנות בשמו.
2. **תיקון קל מוצע ואינו מוחל.** פיסוק, כתיב ולשון קלים מוצגים ליד המקור, כל תיקון בנפרד ועם הסיבה שלו, ואינם מסומנים מראש. מתפרסם רק הנוסח שאושר. הנוסח המקורי נשמר תמיד לצדו. תיקון שמשנה את ערך הגימטריה של ביטוי נאמר במפורש.
3. **רזיאל בשכבה נפרדת.** רזיאל רשאי להוסיף גימטריות מאומתות, מקורות, הקשרים, מספרים, פסוקים, פרשות, אירועים ותיעודים קודמים. השכבה מסומנת, לכל פריט מקור או חישוב, ונכנס רק מה שאושר. גימטריה מחושבת במנוע הקנוני ומוצגת עם השיטה. היפוך ספרות הוא קריאה ואינו שוויון.
4. **יחידה אחת וקבועה.** תובנה שאושרה לפרסום היא רשומה אחת בזרם (gallery_images, source=update), עם זהות וכתובת קבועות. הטיקר, הזרם, ציר ההתגלות, דפי המספרים, הנהרות, שערי הנושאים והמסעות קוראים אותה ואינם מעתיקים אותה. פרסום אחד, מקור אחד, מספר תצוגות.
5. **מילים בלי תמונה ובלי פוסט.** תובנה יכולה להיות טקסט בלבד. אין לייצר לה תמונת מילוי, ואין צורך בפוסט. תמונה לעולם אינה מוצגת בלי הטקסט שלה.
6. **שלושה תאריכים.** תאריך האירוע (occurred_at), תאריך הגילוי ותאריך הפרסום (stream_at) נשמרים ומוצגים בנפרד. תאריך שלא נמסר נשאר ריק ונאמר שהוא חסר. הוא אינו מושלם מתאריך אחר, גם כשספירת הדופק נשענת על מועד ההוספה.
7. **הטיקר הוא תצוגה זמנית.** ההופעה בטיקר נבחרת לכל תובנה. ברירת המחדל היא 48 שעות מהכניסה לטיקר, ועריכה אינה מחדשת אותן. השורה היא קטע מדויק מתוך המילים. תובנה שיורדת מהטיקר נשארת בכל שאר המקומות.
8. **המשך לאורך השנים.** תובנה יכולה לקבל המשכים, הרחבות ומקורות, ולהפוך לפוסט. כל המשך הוא רשומה משלו שמקושרת אליה. הפוסט מקושר לתובנה ואינו מחליף אותה.
9. **קשרים.** תובנה מתחברת למספר, לנהר, לנושא או לתיעוד רק בקשר מתועד ומאושר. כשאין קשר, נאמר שאין.
10. **קרדיט ומעמד.** לכל תובנה קרדיט ציבורי לפי unified_credit_system. עובדה מתועדת, חישוב ופרשנות מסומנים בנפרד. תיעוד קודם של אותו חיבור מוצג עם הקרדיט של מי שכתב אותו.
11. **שער אחד.** אפשר למסור תובנה דרך ChatGPT, רזיאל או המסך באתר. כולם מכינים טיוטה באותו מנגנון, ורק ZURIEL מאשר את הנוסח המדויק לפרסום. תובנה של כותב אחר עוברת את שער הקליטה הקיים (research_intake_foundation_contract_law). אין מאגר מקביל ואין מנגנון פרסום מתחרה.$blk$,
         metadata || jsonb_build_object('human_gate_v2', jsonb_build_object('by','ZURIEL','date','2026-12-25','task_key','ONE_TREE_RESEARCHER_WORLD_337_20261225')),
         false, rule_id, 2, depends_on, 1, weight
    from public.nodes
   where type='rule' and rule_id='reality_stream_law' and rule_version=1 and is_active;

  update public.nodes set is_active=false where type='rule' and rule_id='reality_stream_law' and rule_version=1;
  update public.nodes set is_active=true  where type='rule' and rule_id='reality_stream_law' and rule_version=2;

  do $$ declare n int; v int; begin
    select count(*), max(rule_version) into n, v from public.nodes
     where type='rule' and rule_id='reality_stream_law' and is_active;
    if n <> 1 or v <> 2 then raise exception 'verify failed: active=% version=%', n, v; end if;
  end $$;
commit;

-- Read-back after commit:
-- select rule_version, is_active, length(description), md5(description) from public.nodes
--  where type='rule' and rule_id='reality_stream_law' order by rule_version desc limit 2;
