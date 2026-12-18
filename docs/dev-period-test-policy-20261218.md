# מדיניות בדיקות מהירות וביצועים בתקופת הפיתוח — הצעה סופית לאישור אחד

**ZURIEL, 18.12.2026 · PR #1754 (טיוטה).** מצב: **BRANCH-ONLY, לא מוזג, אין שינוי באתר החי.** מחליפה את #1752 ו־#1753 (יסגרו באישור).
יעד: ‏≥50% פחות זמן בדיקות בשינוי פיתוח רגיל, כולל בדיקות אבטחה כבדות, בלי לפתוח פרצה.

## המנגנון (אחד, לכל הסוכנים)
`scripts/select-checks-2029.mjs`. נטען ב־CI מה־**commit של הבסיס** (PR אינו יכול להקל על הכלל ששופט אותו; אין סלקטור בבסיס = הכול רץ). פלט: `heavy`, `sql`, `perfcmp`.

**דילוג מותר רק אם כל התנאים מתקיימים:**
1. כל קובץ ששונה ברשימת המותר: `src/components/**` ו־`src/pages/**` (js/jsx/css), כל `*.css` ב־src, `docs/**/*.md`, `*.md` בשורש, `test/`/`tests/`, תמונות וגופנים ב־`public/`.
2. אין בשם הקובץ מילה רגישה (auth, session, login, token, secret, permission, policy, privacy, consent, rls, role, admin, security, isolation, storage, upload, cookie, worker, pixel, adsense, analytics, marketing, measure, visit, supabase, sql, migration, control, private, journey…).
3. אין בשורות שנוספו בקבצי קוד API רגיש: `supabase`, `.rpc(`, `auth`, `session`, `localStorage`/`sessionStorage`, `document.cookie`, `innerHTML`/`dangerouslySetInnerHTML`, `eval`/`new Function`, `XMLHttpRequest`, `service_role`, `navigator.serviceWorker`, `password`/`token`/`secret`/`apikey`, `postMessage`, `import()` של auth/supabase/session.

**כל השאר מריץ הכול (fail-safe):** נתיב לא מוכר, `src/lib|hooks|context|utils`, תלויות, workflows, `scripts/`, `supabase/`, `public-reading-deploy/`, `docs/*.json` (רכיב מייבא אחד מהם לתוצר), diff שלא נקרא, קובץ קוד בלי שורות שנוספו, או שינוי ריק.
`security-sql-contracts` רץ גם לשינוי לא־מסווג, למסד, ל־SQL, ל־policy, לתלויות ול־workflows; לא רץ לרכיב תצוגה או לספרייה לא־מסד.

## מה משתנה
| | לפני | אחרי |
|---|---|---|
| `auth-browser`, `marketing-browser`, `hard-isolation`, `isolated-acceptance`, `security-sql-contracts` | רצים בכל PR (ב־hard-isolation/isolated-acceptance לפי מסנן נתיבים רחב) | רצים לפי המסנן; **ה־job תמיד מתחיל ועובר** (דילוג ברמת צעד, לא ברמת job, כי חוזה `required-checks` אוסר תנאי ב־job נדרש); יומית: הכול |
| השוואת דפדפן קרה/חוזרת (`unified-performance`) | בכל PR | שבועית (`perf-drift-2029`) או בתווית `perf-compare` |
| השוואת shell מול בסיס מדויק | +0 בתים | `max(64B, 0.1%)` בבייטים; קבצים מדויקים; תקציב מוחלט ו־baseline ללא שינוי |
| `SPEED_2029` | בכל PR | לא נדרש לשינוי שאינו נשלח; הצהרה אחת בגוף ה־PR |
| חריגות לפי PR (#1753) | אישור חוזר | אין צורך; #1753 מיותר |
| `full-ci` לפני פריסה | הוצע חובה | לא נדרש; רק לפריסה "משמעותית" לפי אותו מסנן |

## זמן ועלות — לפני ואחרי
מדידה אמיתית של #1751 (ראש `7919471fc`, 14 checks, GitHub Actions; דקות ריצה של כל job):

| check | לפני (דק׳) | אחרי, PR תצוגה רגיל |
|---|---|---|
| auth-browser-acceptance-2029 | 10.6 | ≈0.3 |
| hard-isolation | 8.5 | ≈0.3 |
| isolated-acceptance | 6.5 | ≈0.3 |
| marketing-browser-2029 | 5.9 | ≈0.3 |
| security-sql-contracts | 2.0 | ≈0.3 |
| Mobile + Accessibility, public-core, release-contracts, perf-contracts, route-seo, legacy-lock, gate, live-contracts, Canary Gate | 3.6+1.9+1.8+1.1+0.8+0.6+0.6+0.4+0.4 = 11.2 | 11.2 (ללא שינוי) |
| **סה״כ דקות ריצה** | **44.7** | **≈12.7 (−72%)** |
| **זמן קיר (מקבילי)** | **10.6** | **≈3.6–3.9 (−65%)** |

- "אחרי" הוא **הערכה**: ‏≈0.3 דק׳ לשלב בחירה (checkout + fetch + node) לכל job שמדולג, לא נמדד עד שהמנגנון ימוזג ויעבור PR תצוגה אמיתי. ה־`perf-contracts` נמדד 1.1 דק׳ (נכשל מוקדם) ו־1.0 ב־#1754; אם ההשוואה המפורטת בו ארוכה יותר, החיסכון אף גדול מזה.
- עלות: המאגר ציבורי, ולכן דקות ‏runner רגילות אינן מחויבות. במחיר רשימה של Linux (‏$0.008 לדקה): ‏≈$0.36 → ≈$0.10 ל־PR.
- ריצה יומית מלאה (≈45 דק׳) ושבועית מפורטת הן ביקורת ברקע ואינן חוסמות. עם 5 PR תצוגה ביום: ‏224 → ‏≈109 דק׳ (−51%) כולל היומית; עם 3 PR ביום ‏134 → ‏≈83 (−38%). ה־50% מושג **לשינוי רגיל**, לא כלל־יומי בימים שקטים.
- שינוי רגיש/לא־מסווג (workflow, ספרייה משותפת, התחברות, מסד, תלויות): ללא חיסכון, בכוונה.

## הוכחה שהמסננים אינם יוצרים פרצות (`test/select-checks-2029.test.mjs`, 14 בדיקות)
- **אורקל בלתי תלוי:** על כל 9,049 הקבצים הנעקבים, אף קובץ שאורקל רחב מסמן כרגיש, כתשתית, כתלות או כלא־מוכר אינו מדלג; רק קובץ ברשימת המותר יכול. ‏2,729 זכאים לדילוג, ‏6,320 מריצים תמיד.
- **שורה אחת רגישה** ברכיב רגיל (21 דפוסים) מריצה; מילים תמימות (`author`, `Array.from`) לא.
- שם רגיש בתוך הרשימה, נתיב לא מוכר, שינוי מעורב, diff ריק, diff לא נקרא, שורות לא נקראות בקובץ קוד, ‏`docs/*.json` שנשלח: כולם מריצים.
- diff אמיתי בגיט: שורות מיוחסות לקובץ הנכון; מחיקה לא מסתירה קובץ.
- **מבנה ה־workflows:** בכל job ממוסנן, הסלקטור הוא הצעד השני, נטען מה־commit של הבסיס, וכל צעד אחריו מותנה; אין תנאי ברמת job ב־checks נדרשים; הריצה היומית קיימת בכל workflow.
- `test/required-checks-definition-2029` ו־`contracts-enforcement-package-2029` עברו אחרי עדכון `also_on` בהגדרה.

**גבולות שנשארים (גלויים):** (א) PR ששולט ב־workflow יכול לשנות אותו; זה נכון לכל CI, וההגנה היא שינוי workflow = `.github/` = הכול רץ ואישור ZURIEL. (ב) רכיב עם שם ותוכן תמימים שמשבר התחברות ייתפס ביומית ולא ב־PR. (ג) המסנן נבדק מקומית ומול 5 PR קיימים, לא ב־GitHub Actions; ריצה ראשונה אמיתית תתרחש רק אחרי מיזוג. (ד) הגנת הענף לא נקראת (403): ודאו שה־checks הנדרשים הם אותם שמות.

## פריסה
לא נדרש `full-ci`. פריסה "משמעותית" = `BASE_SHA=<ה־SHA הנפרס> EVENT=pull_request node scripts/select-checks-2029.mjs` מחזיר `heavy=true`; אז ריצה מלאה אחת (workflow_dispatch של live-contracts + isolation + statistics) על ה־SHA. פריסה רגילה: בדיקות ה־PR והקנרית.

## תיעוד ואישורים — מה צומצם
- `CLAUDE.md`: סעיף אחד קצר שמצביע לכאן (לא שני נוסחים); הצהרת מהירות אחת (שורת `SPEED_2029`).
- אין חריגות לפי PR ואין אישורי בייטים; אין חובת `full-ci`.
- לא ביטלתי בדיקות "כפולות" בלי הוכחה: הכפילות המוכחת היחידה (ratchet שנכלל בהשוואה מול בסיס) חוסכת שניות ולכן לא נגעתי.

## בקשת אישור יחיד
לאשר: (א) מיזוג #1754 (שינוי סף השוואה ושינוי דילוג בשערי CI = החלטת ZURIEL לפי חוק מהירות); (ב) סגירת #1752 ו־#1753; (ג) שהפריסה "המשמעותית" תוגדר לפי המסנן. אין מיזוג, פריסה או שינוי באתר החי.
