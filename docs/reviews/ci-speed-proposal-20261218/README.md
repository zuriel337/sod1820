# הצעה: האצת ה־CI (אפשרויות 1 ו־3) — ZURIEL, 18.12.2026

**מצב: הצעה בלבד.** ענף זה לא משנה שום workflow או שער. שני קבצי ה־patch כאן הם השינוי המוצע בדיוק; הם נבדקו עם `git apply --check` על `origin/main`. מיזוג דורש אישור מפורש של ZURIEL (שינוי שער שחרור וחוק מהירות).

## למה
נמדד ב־PR #1751 (זמני ריצה): `auth-browser-acceptance-2029` 10.6 דק׳, `hard-isolation` 9.1, `isolated-acceptance` 6.4, `marketing-browser-2029` 5.3, `Mobile + Accessibility` 3.2. הארבע הכבדות ביחד כ־10.6 דק׳ (מקבילות). הבדיקות הקלות (`gate`, `live-contracts`, `perf-contracts`, `legacy-production-lock`, `route-seo-decision`, `security-sql-contracts`, `release-contracts`, `public-core`) תוך כ־2 דק׳.
הכשל השכיח: `perf-contracts-2029` — השוואה מדויקת מול הבסיס (`eagerJsGzip grew from 175017 to 175022`) נכשלת על שינוי שמות קבצים (hash) בשינוי CSS/Lazy ללא קוד חדש. ב־#1750 הפער +5 בתים, ב־#1751 +15, ובמדידה מקומית עד +36.

## אפשרות 1 — סובלנות בהשוואה מול הבסיס (`option1-shell-compare-slack.patch`)
- `compareShell` (scripts/test-2029-shell-budget.mjs): מספר קבצים נשאר מדויק (0 סובלנות). בייטים (gzip) רשאים לגדול עד `max(64 בייט, 0.1%)` — כ־175 בייט על הקוד הנטען הראשי.
- התקציב המוחלט והטריקה (baseline + history, `validateHistory`) **לא משתנים** ועדיין חלים: אי אפשר לצבור סטיות מעל ה־baseline.
- נבדק: `test/shell-budget-2029.test.mjs` מעודכן (סף+0 עובר, סף+1 נכשל; מספר קבצים +1 נכשל) ועובר 12/12.
- **מה מפסידים:** תוספת אמיתית של עד ~175 בייט בכל PR לא תיעצר בהשוואה; מי שמוסיף כך 100 PRs יעבור את ה־baseline ויעצר שם. אם רוצים לשמור קשיחות מוחלטת — לבחור סף נמוך יותר (למשל 64 קבוע).
- **סעיף Speed Law:** "לא עוקפים ולא מעלים סף" — זה כן שינוי סף השוואה, ולכן הוא החלטה של ZURIEL בלבד.

## אפשרות 3 — בדיקות כבדות לפי דרישה ופעם ביום (`option3-heavy-checks-on-demand.patch`)
- ארבע הבדיקות הכבדות (`auth-browser-acceptance-2029`, `marketing-browser-2029`, `hard-isolation`, `isolated-acceptance`) רצות: בהרצה יומית (01:17 UTC), ב־`workflow_dispatch`, ובכל PR שנושא את התווית `full-ci`.
- ב־PR רגיל הן **נדלגות** (`skipped`). נשארים ב־PR: gate, live-contracts, perf-contracts, release-contracts, security-sql-contracts, public-core, route-seo, legacy-production-lock, Production Canary Gate ו־`Mobile + Accessibility Acceptance` (זו תפסה היום נסיגה אמיתית).
- כל ה־PR הרגיל מסתיים בכ־3 דקות במקום כ־10.6.
- **מה מפסידים:** שינוי שמשבר את הדפדפן (התחברות, בידוד, שיווק) יתגלה רק בהרצה היומית או בבדיקה לפני פריסה, לא ב־PR. לכן ממליץ: להפעיל `full-ci` לפני כל פריסה לייצור, או לוודא שהרצה יומית עברה על ה־SHA לפני הפריסה.
- **דגשים:**
  - דילוג על job ב־GitHub נחשב הצלחה לבדיקות נדרשות; אין לי הרשאה לקרוא את כללי ההגנה של הענף (403), ולכן לא אומת אילו מהבדיקות הללו מוגדרות "נדרשות". יש לבדוק.
  - הוספת סוג האירוע `labeled` מריצה מחדש את הבדיקות הקלות של live-contracts בכל תווית; אפשר להסיר אם מפריע.
  - בהרצה יומית אין PR, ולכן ה־checkout נופל לברירת המחדל (main); הבדיקות שמשוות ל־base של PR רצות רק ב־PR.
  - Production Canary Gate אחרי פריסה נשאר כמו שהוא.

## מה לא מוצע
ביטול כללי של בדיקות. בדיקות `legacy-production-lock`, `security-sql-contracts` ו־`Production Canary Gate` מגינות מפני החזרת Legacy, שבירת חוזים ופריסה על קוד שבור, ונשארות.

## סדר מומלץ
1. מיזוג אפשרות 1 לבדה (בטוח, מסיר את הכשל השכיח).
2. אחרי שבוע: אפשרות 3, עם `full-ci` חובה לפני פריסה.
3. לוודא ב־GitHub (Settings → Branches) אילו בדיקות "נדרשות" לפני מיזוג.
