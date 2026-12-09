# מועמד לפריסה מאוחדת של התיקונים המוכנים (9.12.2026)

בקשת ZURIEL (9.12.2026): להכין מועמד לפריסה מאוחדת של התיקונים המוכנים, בלי לעכב אותם בגלל עבודות המשך עצמאיות. **אין פריסה ואין SQL בלי אישור מדויק נפרד** (CLAUDE.md §0.4; `deploy_on_request` v4). מסמך זה מכין החלטה בלבד.

## מצב נוכחי (נקרא 9.12.2026)

| | |
|---|---|
| Production | `dpl_5RDm8seLaKJhNn4CUExDu8GpH3Xi` · קומיט `a5906e1db65a9b8ccd45a7f2207e2ad272b300f7` (#1686) · `target=production`, `READY`; ה־alias של `sod1820.co.il` מצביע עליו |
| `origin/main` | `95923b398ef87d5952a3832426fdc5a304c9a7e7` |
| ההפרש | שבעה קומיטים, 49 קבצים, מוזגו ולא נפרסו: `d4a4b7f58` #1687 · `6ee1bbab9` #1688 · `e3c3a5810` #1689 · `8f9da9457` #1690 · `c632235b9` #1691 · `bc5a9eb96` #1692 · `95923b398` #1693 |

מיזוג אינו פריסה: כל הנאמר להלן הוא MERGED, לא DEPLOYED ולא LIVE.

## מועמד א׳ — מה שמוכן עכשיו (SHA `95923b398ef87d5952a3832426fdc5a304c9a7e7`)

| PR | מה משתנה למבקר או לזחלן | מסלול |
|---|---|---|
| #1689 | כותרת הבית "כי לה׳ המלוכה — סוד 1820 | רמזי הגאולה, גימטריה וצפנים בתורה"; פענוח ישויות בכותרות פוסט; שם חיפוש לצ׳אט הקהילה; הוסר כיתוב כרטיס הצ׳אט | `src/lib/seo.js`, `api/og.js`, דפי פוסט וקהילה |
| #1691 | E1: לחיצה מוקדמת על ערך גימטריה בפוסט ותיק נקלטת ומופעלת אחרי טעינת הממשק | `public-reading-deploy/early-click.js`, `Post2029Page.jsx` |
| #1693 | `max-image-preview:large` בדפים שמקבלים `index` (Discover); מצבי `noindex` ללא שינוי | `api/og.js`, `src/lib/seo.js` |
| #1687, #1688, #1690, #1692 | שער הסגירה, מדיניות 24 שעות, הפניית חוק, מסמכים ובדיקות: אין השפעה על האתר הציבורי | סקריפטים, `CLAUDE.md`, `docs/` |

מה אינו משתנה במועמד א׳: `middleware-core.js` (הקצה), `crawl_daily`/`log_crawl`, כל SQL, דגלים, דומיינים.

**שערים לפני כל פעולה (יש להריץ מחדש מיד לפני):** כל הבדיקות הנדרשות ירוקות על ה־SHA המדויק (`legacy-production-lock`, `live-contracts-2029`, `perf-contracts-2029`, `release-contracts-2029`, `security-sql-contracts`, `marketing-browser-2029`, `auth-browser-acceptance-2029`, `Mobile + Accessibility Acceptance`, `route-seo-decision-2029`, `Production Canary Gate`); `npm run build` על העץ הסופי (שער תקציב המסגרת בשלב postbuild); בנייה לפי הנוהל: `node scripts/build-public-reading-production.mjs --public-production-candidate --review-source=95923b398ef87d5952a3832426fdc5a304c9a7e7` (נכשלת מקומית בבדיקת הזהות, ורצה רק בבנייה של Vercel).

**צעדי הפריסה (מנוהל, אישור נפרד לכל אחד):**
1. `create_deployment` לפי [executed-production-request.json](../main-live-state-reconciliation-20261104/live-969-release/executed-production-request.json) ל־SHA המדויק, `target: production`.
2. בדיקת `get_deployment` אחרי כ־40 שניות; `CANCELED` = ה־Ignored Build Step: לא ממשיכים.
3. `assign_alias` של `sod1820.co.il`, `www.sod1820.co.il`, `sod1820.vercel.app` לפריסה החדשה, אחרי קריאת ה־alias הנוכחי (ראו לעיל) ורישומו.
4. אימות: הורדת `/code` מהדומיין החי ואיתור מחרוזת חדשה ב־chunk (`early-click`, כותרת הבית); קנרית `post-deploy-canary` (ללא override של 15,000ms); בדיקת `og` של פוסט לראות `max-image-preview:large`.
5. **חזרה:** `assign_alias` של שלושת הדומיינים בחזרה ל־`dpl_5RDm8seLaKJhNn4CUExDu8GpH3Xi`.

**מה לא יאומת בפריסה:** מכשיר אמיתי (E1), GA4 Realtime, Search Console (אינדוקס/Discover נראים בימים הבאים), האתר החי ממכולת הסוכן (חסימת בוטים בכוונה; `/check-site` רץ ב־GitHub).

## עבודות בענפים (לא במועמד א׳)

| PR | תוכן | תלויות לפני פריסה |
|---|---|---|
| #1694 | דף מספר ריק → 200 + `noindex, follow` (קצה) | אישור מיזוג ו־CI; שינוי middleware דורש אישור פריסה נפרד |
| #1695 | יישור תזמון GA4/Pixel (`onHidden`) | אישור מיזוג ו־CI; השוואת GA4/פנימי אחרי פריסה (לא בבניות שונות) |
| #1696 | סיבת חסימה + תיקון חסימת שווא של סורקי Meta (מוערם על #1694) | **SQL קודם** (`crawl_block_reason.apply.sql`, אישור נפרד), ואז הקצה |
| #1697 | הבחנת סוגי תנועה בשער האנליטיקס | אישור מיזוג ו־CI |
| #1698 | חבילת D13–D16, מדידת רציפות חזותית | מסמכים; D13 (SQL) באישור נפרד |

אם אושרו מיזוגים נוספים לפני הפריסה, המועמד הוא ה־SHA החדש של `main` (לא `95923b398`), והסעיפים לעיל נבדקים מחדש לגביו. #1696 אינו יכול להיכלל לפני החלת ה־SQL שלו.

## ממצא פתוח שאינו חוסם

רציפות חזותית במחשב 1440 (CLS 0.0052 קר, 0.14 ברשת איטית; `docs/reviews/article-first-visual-continuity-20261209/`): נמדד על בניית `main`; ההפרש מול הייצור (49 קבצים) אינו נוגע בקבצי המסגרת, המסמך הראשון או ה־CSS, ולכן אינו נגרם מהמועמד, אך לא נמדד על הייצור החי. נשאר מועמד לתיקון נפרד שמצריך שינוי CSS קריטי והוכחות מחודשות.

## יתרת התוכנית הקיימת (ללא מערכת מקבילה)
Discover (מעבר ל־`max-image-preview`: איכות ומקורות), סרטונים (דוח הכיסוי ו־279 הדפים, נדרש Search Console), אינדוקס (בדיקת GSC), אור הגאולה ושיפוץ פוסטים: נשארים ב־[תור ההמשך](README.md) של התוכנית הקיימת.
