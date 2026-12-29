-- canonical_ui_components_law v15 -> v16 · הוכחת אימוץ וקבלה חזותית (Design V2 §14.19 item 10)
-- DRAFT, NOT EXECUTED. Runs only on ZURIEL's exact approval of this file, after the pull request that adds item 10 is merged.
-- Target: Supabase linswmnnkjxvweumprav · public.nodes · type='rule'.
-- Guard: v15 is the single active row with the hash read on 28.12.2026: id baaf296b-d4b9-4174-95fb-5db248dfcd0d · md5 026f9299c0b06c97c5ce22cf68dd6db7 · length 23394. After: md5 c1f6de1a97088a7bc9cb1d559df1b06a · length 24383.
-- Rollback (separate approval): reactivate v15, deactivate v16. Nothing is deleted.
begin;
  do $$ declare v int; h text; n int; begin
    select count(*) into n from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    select rule_version, md5(description) into v, h from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    if n <> 1 or v is distinct from 15 or h is distinct from '026f9299c0b06c97c5ce22cf68dd6db7' then raise exception 'guard failed: active=% version=% md5=%', n, v, h; end if;
  end $$;

  insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version, depends_on, supersedes_version, weight)
  select type, 'רכיבי UI קנוניים v16 — הארמון המלכותי הפתוח, הוכחת אימוץ וקבלה חזותית',
         description || E'\n\n' || $blk$## v16 — הוכחת אימוץ וקבלה חזותית (ZURIEL, 28.12.2026; Design V2 §14.19 סעיף 10)

תחולה: באישור מפורש של ZURIEL, אחרי מיזוג סעיף 10 ל־main. אינו אישור לפריסה, לשינוי דגל או לעיצוב מחדש של חדר. כל הגרסאות הקודמות נשארות.

1. **רכיב יסוד גמור רק כשהחדרים משתמשים בו.** מצבו נקרא מהקוד ומהבדיקה החיה, ולא מהצהרה: מתוכנן, בפריוויו, ממתין, מוזג, נפרס, או נראה באתר החי. רכיב שאינו מחובר לשום חדר נושא סיבה כתובה ותנאי סגירה. לא מכריזים שהאתר כולו ירש רכיב בלי כיסוי מוכח.
2. **אין נסיגה בשתיקה.** חדר שמשתמש ברכיב משותף אינו מפסיק בלי סיבה והחלטה רשומות, ורכיב חדש בחדר אינו עוקף את המקור הקנוני. מה שכבר קיים נרשם כפער, אינו נחסם למפרע ואינו מעכב שחרור דחוף.
3. **קבלה חזותית היא שיפוט של תמונות.** בדיקות ירוקות מוכיחות תקינות ולא איכות. צבע, תאורה, ניגודיות, קריאות, חומריות והרמוניה מלכותית נשפטים על צילומים בשלוש הערכות, בנייד ובמחשב. מה שלא נשפט נרשם "לא נשפט". קריאות מתקנים בצבעים הקנוניים ובשכבות ההצללה, ולא בקופסאות.
4. האכיפה בשערים הקיימים בלבד. אין שער, ספרייה או מפקד מקבילים.$blk$,
         metadata || jsonb_build_object('human_gate_v16', jsonb_build_object('by','ZURIEL','date','2026-12-28',
           'instruction','אני לא רוצה שרכיב יסוד חדש יישאר בספרייה או בפריוויו בזמן שחדרים ממשיכים להשתמש בגרסה הישנה',
           'contract','SOD1820_DESIGN_CONTRACT_V2.md §14.19','journal','3d99741b')),
         false, rule_id, 16, depends_on, 15, weight
    from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and rule_version=15 and is_active;

  update public.nodes set is_active=false where type='rule' and rule_id='canonical_ui_components_law' and rule_version=15;
  update public.nodes set is_active=true  where type='rule' and rule_id='canonical_ui_components_law' and rule_version=16;

  do $$ declare n int; v int; h text; begin
    select count(*), max(rule_version), max(md5(description)) into n, v, h from public.nodes where type='rule' and rule_id='canonical_ui_components_law' and is_active;
    if n <> 1 or v <> 16 or h <> 'c1f6de1a97088a7bc9cb1d559df1b06a' then raise exception 'verify failed: active=% version=% md5=%', n, v, h; end if;
  end $$;
commit;
