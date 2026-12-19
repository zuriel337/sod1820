# הצעת תיקון · ממצא שגוי `63196f6a` — «עולם הפוך ראיתי» במילוי = 878

TO=ZURIEL · 19.12.2026 · משימה `ROYAL_JOURNEYS_INFRA_MAP_337_20261219` · **הצעה בלבד. לא הוחלה.**

כל שינוי ב־`research_objects` הוא כתיבת DB. לכן הוא דורש אישור מפורש של צוריאל לפעולה המדויקת (CLAUDE.md §0.4). האישור הקבוע ליומן אינו מכסה אותו.

## 1. הרשומה (קריאה חיה, 19.12.2026)

| שדה | ערך |
|---|---|
| id | `63196f6a-6d7d-4356-826a-01aeb6615706` |
| kind · status · privacy_scope | fact · candidate · private |
| statement | «עולם הפוך ראיתי» במילוי = 878 |
| value | 878 |
| engine_verified | **true** |
| source · source_ref | channel_updates · `channel_updates:40bda6c6-03d6-456d-9cc2-1405d9240d41#transcript:310` |
| contributor | שמעון חיימוב |
| evidence | "במילוי זה עולם הפוך ראיתי, 878" |
| created_at | 2026-12-01 23:46 UTC |
| engine_detail (מהרשומה עצמה) | רגיל 878 · מילוי 1601 · מסתתר 1249 · ריבוע 2534 |

## 2. העקבה הקנונית

החישוב נעשה ב־`gematria_method_trace`, פונקציות המרשם, method_version 1:

| ביטוי | שיטה | ערך | פונקציה | parity |
|---|---|---|---|---|
| עולם הפוך ראיתי | רגיל | **878** | `fn_ragil` (LETTER_LEDGER) | true |
| עולם הפוך ראיתי | מילוי | **1601** | `fn_miluy` | true |

**הטענה כפי שנוסחה נכשלת:** במילוי הערך הוא 1601, לא 878. הערך 878 נכון בשיטת רגיל. גם `engine_detail` של הרשומה עצמה מראה זאת. לכן הסימון `engine_verified=true` שגוי: הוא מאמת את הערך 878 בשיטה אחרת מזו שבטענה.

ההתכנסות הנכונה סביב 878 כבר קיימת כרשומה נפרדת: `1e1952d1-4468-45de-bf83-a897c5081ebc`.
- תוכן הרשומה: "878 = משיח(מילוי) · דבר מתוך דבר(רגיל) · עולם הפוך ראיתי(רגיל)".
- מקור discovery-engine, ‏candidate, ‏public_candidate, ‏engine_verified.
- ייתכן שהדובר חיבר בין "משיח במילוי = 878" לבין הביטוי. זו השערה ואינה נרשמת כעובדה.

## 3. ההצעה — שמירת העד, תיקון הסימון

הרשומה במצב candidate. לכן `fn_research_object_correct` אינה חלה עליה: הפונקציה מיועדת ל־approved/canonical בלבד. ההערה שבפונקציה קובעת שרשומת candidate נערכת ישירות. הטריגר `fn_snapshot_research_object_revision` שומר את הגרסה הקודמת.

**(א) מומלץ, מינימלי:** לא משכתבים את דברי הדובר. מתקנים רק את סימון האימות ומוסיפים הערה:

```sql
-- PROPOSAL ONLY — not executed. Requires explicit ZURIEL approval of this exact statement.
update public.research_objects
set engine_verified = false,
    meta = coalesce(meta, '{}'::jsonb) || jsonb_build_object(
      'verification_note', 'Claim as stated fails: עולם הפוך ראיתי במילוי = 1601 (fn_miluy v1); 878 is its רגיל value (fn_ragil v1). Speaker witness preserved.',
      'correct_relation_ref', '1e1952d1-4468-45de-bf83-a897c5081ebc',
      'corrected_by_proposal', 'ROYAL_JOURNEYS_INFRA_MAP_337_20261219'
    )
where id = '63196f6a-6d7d-4356-826a-01aeb6615706'
  and status = 'candidate'
  and engine_verified = true;
-- Expect 1 row. Re-read the row and its revision snapshot afterwards.
```

**(ב) אופציונלי, בנוסף ל־(א):** לנסח מחדש את הטענה כ־"«עולם הפוך ראיתי» ברגיל = 878 (במילוי 1601)", ואז לסמן `engine_verified=true`. הניסוח הזה משנה את מה שנאמר. לכן הוא נכון רק אם צוריאל מחליט שהרשומה מייצגת את הממצא ולא את דברי הדובר. מומלץ להשאיר את (א) לבד: העד נשמר, והממצא הנכון כבר קיים ב־`1e1952d1`.

**נסיגה:** אותו `update` עם הערכים הקודמים (`engine_verified=true`, מחיקת שלושת המפתחות מ־`meta`). הגרסה הקודמת שמורה גם בטבלת הגרסאות.

## 4. מה לא נעשה

- לא בוצעה כתיבה ל־DB.
- לא שונתה רשומת הדובר.
- לא נגעתי ב־XP, בניקוד או בתורם.
- לא נבדק תמלול `channel_updates` עצמו מעבר לשדה evidence.
