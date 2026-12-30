-- canonical_ui_components_law v16 -> v17 · תקן רוחבי למרחב הפתוח ולקריאות מעל רקע (Design V2 §14.17 items 10-11)
-- DRAFT, NOT EXECUTED. Runs only on ZURIEL's exact approval of this file, after pull request #1929 is merged.
-- Target: Supabase linswmnnkjxvweumprav · public.nodes · type='rule'. One new row; v16 is retired, not edited and not deleted.
-- Guard: v16 is the single active row with the hash read on 30.12.2026: id 32c19026-159d-47d8-9de5-074bf738fe11 · md5 c1f6de1a97088a7bc9cb1d559df1b06a · length 24383.
-- After: md5 2e060df8122d448c617a82ba84c37c74 · length 25779.
-- Rollback (separate approval): db-canonical-ui-components-law-v17-ROLLBACK.sql, which restores the v16 text as v18.
begin;
  do $$ declare v int; h text; n int; begin
    select count(*) into n from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    select rule_version, md5(description) into v, h from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    if n <> 1 or v is distinct from 16 or h is distinct from 'c1f6de1a97088a7bc9cb1d559df1b06a' then raise exception 'guard failed: active=% version=% md5=%', n, v, h; end if;
  end $$;

  insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version, depends_on, supersedes_version, weight)
  select type, 'רכיבי UI קנוניים v17 — הארמון המלכותי הפתוח, תקן רוחבי וקריאות מעל רקע',
         description || E'\n\n' || $blk$## v17 — תקן רוחבי למרחב הפתוח ולקריאות מעל רקע (ZURIEL, 29.12.2026; Design V2 §14.17 סעיפים 10–11)

תחולה: באישור מפורש של ZURIEL, אחרי מיזוג סעיפים 10–11 ל־main. מחייב את כל הסוכנים בכל דף, חדר וגיליון חדשים או משתנים. אינו אישור לפריסה, לשינוי דגל או לעיצוב מחדש של חדר שאושר. כל הגרסאות הקודמות נשארות.

1. **תפקיד לכל צורה.** מדליון לזהות ולפעולה מרכזית; שער לכניסה למרחב; חוט זהב לרצף תוכן וגילויים; קופסה רק כשיש לה תפקיד ממשי (v15 סעיף 2). תוכן, תמונות, רשימות ולשוניות עומדים במרחב הפתוח.
2. **בלי רעש.** אין קופסה בתוך קופסה, אין שתי פעולות זהות, אין כותרת שחוזרת על עצמה ואין שטח ריק שאינו משרת. אותו תוכן מתאים את עצמו לנייד, למחשב ולכמות החומר.
3. **בלי כפייה ובלי אובדן.** התקן אינו קובע פריסה, עמודות או צורה, וכל חדר שומר על אופיו. אין הסרה של פעולה, יכולת או הרשאה כדי להשיג מראה נקי.
4. **קריאות אוטומטית מעל כל רקע.** כל טקסט, מדליון, כפתור וסרגל נשארים קריאים לאורך תנועת הרקע, ביום, בלילה ובקלף, בנייד ובמחשב: לפחות 4.5:1, ו־3:1 לטקסט גדול. מתקנים בהצללה, בגרדיאנט שקוף, בעומק ובהילה, לא בקופסה ולא בכיסוי האמנות: דרך `data-veil` ו־`data-veil-ink` בחדר שחובר לשכבת האמנות, ובחדר שעוד לא חובר ב־CSS הקיים שלו ובצבעי הערכה. אין לחבר חדר רק לשם כך.
5. **כל סוכן מודד בעצמו** לפני הצגה, בלי בקשה נפרדת מבעל האתר. מתחת לסף: מתקנים ומודדים שוב לפני קבלה.
6. האכיפה בשערים ובכלים הקיימים בלבד (`royal-design`, `measureLegibility`, בדיקות הקבלה). אין מנגנון, ספרייה או שער מקבילים.$blk$,
         metadata || jsonb_build_object('human_gate_v17', jsonb_build_object('by','ZURIEL','date','2026-12-29',
           'contract','SOD1820_DESIGN_CONTRACT_V2.md §14.17 items 10-11','task_key','DESIGN_OPEN_STANDARD_337_20261230','journal','f88b1af4')),
         false, rule_id, 17, depends_on, 16, weight
    from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and rule_version=16 and is_active;

  update public.nodes set is_active=false where type='rule' and rule_id='canonical_ui_components_law' and rule_version=16;
  update public.nodes set is_active=true  where type='rule' and rule_id='canonical_ui_components_law' and rule_version=17;

  do $$ declare v int; h text; n int; begin
    select count(*) into n from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    select rule_version, md5(description) into v, h from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    if n <> 1 or v is distinct from 17 or h is distinct from '2e060df8122d448c617a82ba84c37c74' then raise exception 'verify failed: active=% version=% md5=%', n, v, h; end if;
  end $$;
commit;
