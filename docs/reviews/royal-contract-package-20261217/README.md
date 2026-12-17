# 337 — חבילת אישור אחת: חוזים, בדיקות, ביצועים, העדפות, Vercel

TO=ZURIEL · 17.12.2026 · בסיס `origin/main` `b9a90ea0c` · ענף החבילה `claude/royal-contract-package-337-20261217`.
**כלום מזה לא הוחל.** אין מיזוג, אין שחרור, אין SQL, אין שינוי Vercel, אין פריוויו שנוצר, ואין שילוב מעטפת Codex עד אישור.

## מה מאשרים (סעיף אחד = החלטה אחת)

| # | פעולה | נוסח מדויק | מצב |
|---|---|---|---|
| 1 | Design V2 §14.16 + סימוני «מוחלף חלקית» ב־§14.5, §14.12 (נק׳ 3, 5), §11.8, §14.13 + נספח המסגרת §3.5.3/§10.12 | `patches/01-contracts-docs.patch` | טיוטה בעץ, מאומת `git apply --check` |
| 2 | `canonical_ui_components_law` **v14** (סרגל כאן·גימטריה·רזיאל·עכשיו·עוד; Royal Foundation כספרייה מחייבת) | [db-rules-v14-v4.md §1](db-rules-v14-v4.md) | **לא הורץ** |
| 3 | `canonical_colors_law` **v4** (שמות תפקידים בלבד, ללא hex) | [db-rules-v14-v4.md §2](db-rules-v14-v4.md) | **לא הורץ** |
| 4 | CLAUDE.md — פריט 14 בחוק המהירות | `patches/01-contracts-docs.patch` | טיוטה |
| 5 | כלל 7 בבלוק `work-method:v1` (AGENTS.md / CLAUDE.md / AGENT_HANDOFF.md / prompt-master) | להלן | נוסף רק בענף `claude/work-method-337-20261217` (לא ממוזג) |
| 6 | מנגנון תקציב-פריוויו report-only + הוכחת אי־הגעה לייצור | `patches/02-preview-budget-report-only.patch` | קוד + בדיקות ירוקות מקומית |
| 7 | שער `royal-parity-337` (פער מהמוצר החי חוסם שחרור) | `patches/03-royal-parity-gate.patch` | קוד + בדיקות |
| 8 | שינויי בדיקות לסרגל החדש + צעד ב־workflow | [test-changes.md](test-changes.md) | מוחל יחד עם שילוב המעטפת |
| 9 | בעלים מרכזי להעדפות ענן | [preferences-owner-proposal.md](preferences-owner-proposal.md) | הצעה, ללא SQL |
| 10 | Vercel: ערך שחזור, בידוד, פתרון קבוע | [vercel-protected-preview.md](vercel-protected-preview.md) | קריאה בלבד |

### כלל 7 (נוסח מדויק, ≤1,500 תווים לבלוק; הבלוק הנוכחי 1,218 + 205)
> 7. **Royal Foundation:** רכיב קיים בספרייה החיה לפני חדש. עיצוב מאושר אינו אישור לשנות SEO, כתובות, תוכן נגיש, מנועים או תוצאות; כל פער מהמוצר החי (royal-parity-337) חוסם שחרור עד אישור ZURIEL מדויק.

## ביצועים — A לפריוויו מבודד, B לקבלת מועמד שחרור
- **A (פריוויו בלבד):** `scripts/test-2029-shell-budget.mjs` מדווח `REPORT-ONLY … RELEASE BLOCKER` ויוצא 0 **רק** כש: הבנייה היא `protected-preview-review` ביעד preview; `productionAuthorized=false`; `VERCEL_ENV≠production`; הענף אינו `main`; הענף ברשימת `REVIEW_BRANCHES` **וגם** ב־`PREVIEW_BUDGET_REPORT_ONLY_BRANCHES`; וסקריפט התקציב מאמת שוב את `public-reading-artifact.json`.
- **B (מועמד שחרור):** הרשימה `PREVIEW_BUDGET_REPORT_ONLY_BRANCHES` **ריקה ב־`main`**, והבדיקה `royal-parity-337` נכשלת על כל ענף שרושם את עצמו בה, ולכן ענף כזה אינו ניתן למיזוג. מועמד שחרור עובר את השער המלא (`enforceAlways`) כחלק מהחלפה נטו־אפס של המסגרת.
- **ללא העלאת baseline** (`scripts/2029-shell-budget-baseline.json` ללא שינוי) וללא החלשת שער ראשי.
- **אימות שהפטור אינו מגיע לייצור** (נבדק בבדיקה `preview-budget-report-only-337`): ללא האות — נכשל; עם artifact של ייצור / `productionAuthorized` / בלי artifact / `VERCEL_ENV=production` / פרופיל ברירת מחדל — נדחה; מסלול `--public-production-candidate` והייצור אינם מעבירים את האות; הרשימה קפואה וריקה.
- **נשארים חוסמי שחרור (לא הוסתרו):** +4 בקשות בדפי מספר (RoyalMethods js/css, MethodTraceExplanation, פיצול chunk של גליפים) ו־CLS ‏/number/358 בנייד 0.0106→0.0255 (< 0.1).

## פלטה
לא נקבעת פלטה אמנותית סופית. תפקידי חומר בלבד (v4); ערכים — v5 אחרי קבלה חזותית שלך (§12.1.1).

## מה שלא נעשה / לא נבדק
לא הורץ CI על ענף החבילה (מקומי בלבד); לא נוצר פריוויו ב־Vercel; ערך Ignored Build Step בהגדרות הפרויקט לא נקרא ישירות (נקרא מיומן בנייה); חריגות קודמות ב־main (`gematria-clickable-everywhere`, `public-reading-protected-review #11`) לא טופלו.

## אחרי האישור
(1) החלה: סעיפים 1–4 (+5 בענף שיטת העבודה), v14/v4 ב־DB בטרנזקציה עם אימות; (2) שילוב מעטפת Codex על רכיבי המוצר הקיימים (החלפה נטו־אפס ב־`SystemFrame2029`, שערים סגורים «בבנייה», היכל גימטריה־תחילה, חיפוש ו«עכשיו», מצבי פריסה ונגישות, רזיאל/כאן/רצועה); (3) פריוויו מוגן בכפוף לסעיף 10; (4) קבלה חזותית שלך לפני פלטה. **אין כאן אישור מיזוג או שחרור.**
