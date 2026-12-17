# בלוקי חוקים לאישור — `canonical_ui_components_law` v14 · `canonical_colors_law` v4

**מצב: טיוטה. לא הורצה. אין כתיבה ל־`public.nodes` לפני אישור ZURIEL.**
בסיס: גרסאות פעילות נקראו ב־DB ב־17.12.2026: `canonical_ui_components_law` v13 (`0ebef618-58b3-4efa-a73f-0c5a3ea524de`, 20,016 תווים), `canonical_colors_law` v3 (`334c562a-50da-b63f-a59b-8e37bce88d3f`). לפני ההחלה מאמתים שוב שהגרסה הפעילה לא עלתה.

## 1. `canonical_ui_components_law` v14 — בלוק מוסף (additive)

הנוסח הקיים נשמר כולו. הבלוק מצורף בסופו ומחליף **רק** את משפט סדר הסרגל שב־v13 (מקטע: «אין פעולת סרגל נוספת מעבר לכניסות שנקבעו בחוזה המסגרת (כאן · שיתוף · רזיאל · עכשיו · עוד)»).

```
## v14 — Royal Foundation כספרייה מחייבת (ZURIEL, 17.12.2026; ראו Design V2 §14.16)

1. **סרגל גלובלי — סדר.** כאן · גימטריה · רזיאל · עכשיו · עוד. שיתוף עובר אל «עוד» ואל מקום התוכן; כפתור שיתוף קנוני יחיד נשאר (v8 §1), ואין כפתור שיתוף קבוע נוסף בסרגל. הניסוח «כאן · שיתוף · רזיאל · עכשיו · עוד» שב־v13 מוחלף בזה. גימטריה נשארת פתוחה לכולם עם מצב lock_number משלה.
2. **Royal Foundation = הספרייה החיה הקנונית** לכל הסוכנים ולכל משטח עתידי: 12 המשפחות הקיימות ו־4 משפחות הקופסאות / 6 משפחות הכפתורים. רכיב חדש נכנס רק אחרי סריקת בעלים (EXTEND_EXISTING); אין ספרייה שנייה ואין דף רכיבים מקביל. דף הרישום החי (`/2029/royal-foundation`) הוא תצוגת הספרייה, וגרסת הפריוויו שלו אינה ציבורית עד אישור.
3. **אכיפה.** הרחבה של `scripts/report-design-families-2029.mjs` (סריקת אזהרה + ratchet, כמו `test/button-family-guard-2029.test.mjs`). אזהרה אינה חוסמת פיתוח בפריוויו; ratchet חוסם הרעה בשחרור.
4. **שער סגור של פיצ'ר מלכותי.** הרחבה של `FeatureClosedNotice` עם `status.building` («בבנייה»). זמינות נקבעת רק דרך ה־resolver של `site_flags_lock_law` v3; אין דגל חדש ואין נעילה חדשה בחוזה זה.
5. **שמות.** «רזיאל» הוא השם בכל משטח; שם ישן נשמר רק ככתובת/מזהה תאימות.
6. **נשמר:** נקודת הדיווח (IssueReport) בכל משטח; נגישות; כל התנהגות v13 שאינה סותרת את סעיף 1.
```

## 2. `canonical_colors_law` v4 — בלוק מוסף

לא נקבעת פלטה סופית. הבלוק מגדיר **שמות תפקידים בלבד**; ערכי צבע (hex/HSL) ייקבעו ב־v5 רק אחרי קבלה חזותית של ZURIEL.

```
## v4 — תפקידי חומר Royal (ZURIEL, 17.12.2026; ראו Design V2 §14.16 סעיף 6)

1. נוספים תפקידי צבע סמנטיים בלבד: זכוכית רמה 1–3 (glass-1/2/3), מבטא־מרחב (space-accent), ליבת רזיאל (raziel-core). אין ערך מספרי בחוזה זה.
2. שימוש מותר רק דרך טוקני התפקיד; אין hex מקומי ואין פלטה לפי נתיב. בלוק v3 ללא שינוי.
3. ערכי התפקידים ייקבעו בגרסה v5 לאחר קבלה חזותית של ZURIEL (§12.1.1). עד אז הם מצביעים על הטוקנים הקיימים ב־v3.
4. בדיקות ניגודיות לשלושת הערכות (light, parchment, dark) נשארות חובה לכל תפקיד.
```

הערת drift: טקסט Design V2 עדיין מזכיר `canonical_colors_law` v2; הפעיל הוא v3. תיקון הניסוח כלול ב־§14.16.

## 3. תבנית SQL — **DRAFT · NOT EXECUTED**

כל גרסה היא שורה חדשה (`type='rule'`); הישנה נשארת `is_active=false`. מריצים כל גרסה בטרנזקציה, ורק אחרי אישור מדויק.

```sql
-- DRAFT — NOT EXECUTED. Parameters: :rule_id, :new_version, :block_text
begin;
  -- guard: abort unless the expected version is still the active one
  do $$ declare v int; begin
    select rule_version into v from public.nodes
     where type='rule' and rule_id = :'rule_id' and is_active;
    if v is distinct from (:new_version - 1) then
      raise exception 'active version changed: %', v; end if;
  end $$;

  insert into public.nodes (type, label, description, metadata, is_active,
                            rule_id, rule_version, depends_on, supersedes_version)
  select type, label, description || E'\n\n' || :'block_text', metadata, false,
         rule_id, :new_version, depends_on, rule_version
    from public.nodes
   where type='rule' and rule_id = :'rule_id' and is_active;

  update public.nodes set is_active = false
   where type='rule' and rule_id = :'rule_id' and rule_version = :new_version - 1;
  update public.nodes set is_active = true
   where type='rule' and rule_id = :'rule_id' and rule_version = :new_version;

  -- verification (must return exactly one active row, expected version, length = old + block)
  select rule_version, is_active, length(description) from public.nodes
   where type='rule' and rule_id = :'rule_id' order by rule_version desc limit 2;
commit;
-- rollback: re-activate the previous row, deactivate the new one (history preserved, nothing deleted).
```

נסיגה: הפיכת `is_active` בין שתי השורות; אין מחיקה.
