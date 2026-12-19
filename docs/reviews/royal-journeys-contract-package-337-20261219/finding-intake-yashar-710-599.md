# הצעת קליטה · ממצא חסר — ישר גדי איזנקוט = נסתר (710) · = אסתר (599)

TO=ZURIEL · 19.12.2026 · משימה `ROYAL_JOURNEYS_INFRA_MAP_337_20261219` · **הצעה בלבד. לא הוחלה.**

הוספת שורות ל־`research_objects` היא כתיבת DB. לכן היא דורשת אישור מפורש של צוריאל לפעולה המדויקת (CLAUDE.md §0.4).

## 1. למה זה חסר

במסע 878 ↔ אסתר וישר (README §8) נדרשת תחנת ממצא בצד של ישר. אבל ב־Research OS אין רשומה לממצא הזה. הוא קיים רק בטקסט של שני פוסטים:

- **פוסט 5107** (`sharshar-elections-redemption-hints-draft`, ‏author ריק). מצוטט: "710 — הנסתר: ישר גדי איזנקוט = 710 (רגיל), נסתר = 710 (רגיל)… 599 — אסתר וההסתרה: ישר גדי איזנקוט = 599 (מסתתר), אסתר = 599 (מסתתר). השם ישר נקשר בסרטון לרעיון ההיפוך וההסתרה, דרך אסתר וסיפור פורים… הערכים המספריים לעיל חושבו ואומתו במנוע הגימטריה."
- **פוסט 5162** (`government-38-sworn-in-hints-20261210`, ‏`verify_level=none`). ביחידת הסרטון והפתיחה כתוב: "ישר גדי איזנקוט = 710 כמו נסתר, 599 במסתתר כמו אסתר". הפוסט מייחס את גילוי הממצא ליניב לוי (סרטון).

## 2. העקבה הקנונית

החישוב נעשה ב־`gematria_method_trace` ובפונקציות המרשם, method_version 1, וכל הערכים parity=true:

| ביטוי | שיטה | ערך | פונקציה / סוג עקבה |
|---|---|---|---|
| ישר גדי איזנקוט | רגיל | **710** | `fn_ragil` |
| נסתר | רגיל | **710** | `fn_ragil` |
| ישר גדי איזנקוט | מסתתר | **599** | `fn_misratar` (ADJACENT_DIFFERENCE) |
| אסתר | מסתתר | **599** | `fn_misratar` |
| ישר גדי איזנקוט | ריבוע | 1480 | `fn_ribua` (CUMULATIVE_PREFIX) |

שני השוויונות נכונים, והערכים בפוסטים תואמים את המנוע.

## 3. ההצעה — שתי רשומות candidate

```sql
-- PROPOSAL ONLY — not executed. Requires explicit ZURIEL approval of this exact statement.
insert into public.research_objects
  (kind, statement, terms, value, source, source_ref, contributor, confidence,
   engine_verified, engine_detail, evidence, status, privacy_scope, meta)
values
  ('relation',
   'ישר גדי איזנקוט (רגיל) = נסתר (רגיל) = 710',
   array['ישר גדי איזנקוט','נסתר'], 710,
   'posts', 'posts:5107', 'יניב לוי (סרטון), לפי הפוסט', null,
   true,
   '{"ישר גדי איזנקוט":{"רגיל":710},"נסתר":{"רגיל":710},
     "trace":{"fn":"fn_ragil","method_version":1,"parity":true}}'::jsonb,
   'פוסט 5107: "ישר גדי איזנקוט = 710 (רגיל), נסתר = 710 (רגיל)"',
   'candidate', '<privacy_scope — decision>',
   '{"occurrences":["posts:5107","posts:5162"],
     "interpretation_note":"The meaning (concealment, Esther) is the source author''s interpretation, not a finding.",
     "intake_proposal":"ROYAL_JOURNEYS_INFRA_MAP_337_20261219"}'::jsonb),
  ('relation',
   'ישר גדי איזנקוט (מסתתר) = אסתר (מסתתר) = 599',
   array['ישר גדי איזנקוט','אסתר'], 599,
   'posts', 'posts:5107', 'יניב לוי (סרטון), לפי הפוסט', null,
   true,
   '{"ישר גדי איזנקוט":{"מסתתר":599},"אסתר":{"מסתתר":599},
     "trace":{"fn":"fn_misratar","kind":"ADJACENT_DIFFERENCE","method_version":1,"parity":true}}'::jsonb,
   'פוסט 5107: "ישר גדי איזנקוט = 599 (מסתתר), אסתר = 599 (מסתתר)"',
   'candidate', '<privacy_scope — decision>',
   '{"occurrences":["posts:5107","posts:5162"],
     "interpretation_note":"The meaning (concealment, Esther) is the source author''s interpretation, not a finding.",
     "intake_proposal":"ROYAL_JOURNEYS_INFRA_MAP_337_20261219"}'::jsonb);
-- Before insert: re-check that no equivalent row exists (dedupe by terms+value).
-- After insert: re-read both rows; status stays candidate until the Truth gate.
```

**החלטות פתוחות לפני החלה:**
1. `privacy_scope`: ‏`public_candidate`, כמו רשומת 878 של discovery-engine, או `private`.
2. ניסוח הקרדיט: "יניב לוי (סרטון)" לפי 5162. בפוסט 5107 אין שדה author. מוצע להשאיר את הקרדיט כפי שהפוסט מייחס אותו.
3. האם לרשום תצפית נלווית: ריבוע 1480 = 10×148. זו נגזרת לפי כלל האפס הסופי ולא שוויון. ההמלצה היא לא לרשום אותה כממצא.

## 4. מה הרשומות האלה **אינן**

- הן אינן קשר בין 878 לבין 710, 599 או 1480. אין התכנסות מספרית בין שני הצדדים (README §8). המסע מחבר אותם רק כמקור משותף, כקשר רעיוני וכגשר 776.
- הן אינן אישור לפרשנות: אסתר, הסתרה, ישר/הפוך.
- הן אינן קידום ל־approved/canonical. זה נשאר בשער האמת.

## 5. מה לא נעשה

- לא בוצעה כתיבה ל־DB.
- לא נבדק הסרטון המקורי.
- לא נבדקו שיטות נוספות מעבר לרגיל, מסתתר, מילוי וריבוע.
