# תקופת העיצוב המלכותי — מדיניות (ZURIEL, 18.12.2026)

מקור מחייב: הסעיף ב־`CLAUDE.md`. המסמך מפרט את המימוש בלבד.

> **21.12.2026:** התקופה נקראת עכשיו «הארמון המלכותי הפתוח» (Design V2 §14.17, CLAUDE.md סעיף 7). שלושת השלבים וכל מה שמפורט כאן נשארים ללא שינוי.

## מה קיים ומה נוסף
- **המנגנון הקיים (מענף `claude/royal-parity-census-337-20261217`, נלקח כמות שהוא, בלי הרחבה):** `previewBudgetReportOnly` ו־`PREVIEW_BUDGET_REPORT_ONLY_BRANCHES` (רשימה ריקה) ב־`public-reading-deploy/review-admission.js`; מצב `SHELL_BUDGET_PREVIEW_REPORT_ONLY` ב־`scripts/test-2029-shell-budget.mjs`; חיווט הבנייה ב־`scripts/build-public-reading-production.mjs`; בדיקה: `test/preview-budget-report-only-337.test.mjs`. נלקחו רק ההונקים האלה. שאר העבודה בענף נשארת בו ומושהית.
- **מה נוסף כאן:** סעיף מדיניות אחד ב־CLAUDE.md ושורת הפניה ב־AGENTS.md (לכל הסוכנים, Codex ו־Claude). אין חוזה, מסד נתונים, workflow או סקריפט חדשים.

## איך סשן קיים של Codex נכנס לתוקף
אחרי מיזוג המדיניות ל־`main` הסשן מתיישר ל־`main` (`git fetch` + מיזוג/ריבייס של הענף שלו), ו־AGENTS.md/CLAUDE.md המעודכנים נטענים בפתיחת הסשן הבאה או אחרי טעינה מחדש. עד אז המדיניות אינה חלה על ענף שטרם התיישר; הוא אינו נחסם.

## מה אינו משתנה
תקציבים מוחלטים, baseline, שערי אבטחה/פרטיות/הרשאות, שימור יכולות (`royal-parity`), אישורי מיזוג ופריסה (§0.4). מועמד לשחרור עובר את כל השערים במלואם, אחרי שלב האופטימיזציה.
