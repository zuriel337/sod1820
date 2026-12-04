# מועמד שחרור אחד · קריאת שם במחשבונים (PR #1660)

סטטוס: **BRANCH-ONLY** (ממומש ונבדק בענף `ccr-c45b628b-qkjt96`; לא ממוזג, לא נפרס, מסד/חוזה/דגל/הרשאות לא שונו). הראש המדויק נרשם בדוח המסירה וביומן (לא ניתן לכתוב SHA של קומיט בתוך הקומיט עצמו).
חוזה חל: `ai_analyze_contract` v4 (DRIFT: אינו כולל kinds של שם) · `inter_agent_coordination_law` v20 · `deploy_on_request` v4 · Speed Law · חוק נראות פעולה.

## מה נכלל
- ארבע אפשרויות בשני המחשבונים מרשימה אחת (`NAME_ANALYSIS_LENSES`): ניתוח השם (`name_lab`), אופי וייעוד (`name_destiny`), זוגיות ודרך ופרנסה (`name_domain`). אין כפילות; הקהילתי כבר אינו מחזיק רשימה משלו.
- חוזה `name-reading-v1`: הלקוח שולח שם, שיטה ותחום בלבד; **השרת בונה את כל העובדות** מהמנוע הקנוני (`fn_method_profile`, `fn_number_lookup`, שיטות ציבוריות מאומתות), מסנן, ומחזיר `evidence` + הד חוזה/סוג/תחום. מודולי הלקוח הישנים (fact-pack/evidence) נמחקו.
- נעילה בשרת: `fn_capability_execution_gate_v1` עם `p_flag_key=lock_name_reading` (שורת הדגל **אינה קיימת** — כשל סגור `unknown_flag` עד שתיווצר, באישור). בדיקת צורת הבקשה לפני השער, כך שבקשה פגומה אינה צורכת מכסה. ספק/מודל/אורך נעולים (Claude, tier מהיר, `long` מתעלם).
- שומר תוכן אחרי המודל בלי פטור ציטוט (פטור רק לציטוט מדויק של ביטוי ראיה/מילות השם), משפחות מילים חסומות (בריאות, מוות, ילדים/הריון, כסף, תאריכים/גילאים/עתיד, ניבוי נישואין/גירושין), מספרים רק מעובדות הראיה, מבנה תוויות, תקרת אורך, `max_tokens` = כשל.
- עלות/מכסה: יחידת מכסה אחת ללחיצה (נצרכת בשער), לכל היותר 2 קריאות מודל (תיקון אחד), עלות מצטברת נרשמת ב־`ai_token_log` גם בכשל, ללא ניסיון נוסף מעבר לתקרה; אפס קריאות AI בטעינת מחשבון.
- פרטיות: `persistAnalysis:false` (אין `ai_analysis_log`), memo פר־חשבון שנמחק בהחלפת חשבון וב־`pagehide`, אירוע אנליטיקה בלי שם, אין `console.*` בשרת, `metatron_context` מדולג.
- חוזה גרסה: הלקוח מקבל קריאת שם רק אם `reading_contract`+`reading_kind`+`reading_domain` תואמים; שרת ישן (v92) מחזיר ניתוח כללי → הלקוח מציג "גרסת השרת אינה תואמת" ולא מציג ניתוח.

## סבב קבלה אחרון (4.12.2026, הכרעות ZURIEL 1–9)
פירוט מלא, הצעות ונקודות חזרה: [contract-v5-package.md](contract-v5-package.md). הריצה האמיתית מול ספק: [real-ai-acceptance/run.mjs](real-ai-acceptance/run.mjs) (לא הורצה). גיבובים: `hashes.txt`.
- **גילוי נאות** (נוסח מאושר, מקור יחיד `NAME_AI_DISCLOSURE` ב־`supabaseApi2029.js`) מוצג לפני כל הפעלה: בשני המחשבונים וב־`NameMultiSearch` (שתי נקודות).
- **`NameMultiSearch`:** שתי קריאות ה־AI שלו עם `persistAnalysis:false` (אין רישום בלוג); היכולות נשמרו. נתיב `name_lab` הישן נשאר בכוונה בלי שער תוכן חדש (חוזה v5 §P) כדי לא לשבור ״שם לתינוק״; `name_destiny`/`name_domain` נדחים בלי החוזה.
- **החלפת חשבון בזמן בקשה:** תשובה מאוחרת של החשבון הקודם לא מוצגת ולא נכתבת לזיכרון (דור-זיכרון + בעלים + `isCurrent` ל־transport; גם אירוע המכסה נחסם). הוכח בבדיקה התנהגותית עם React אמיתי (`test/name-reading-account-switch-2029.test.mjs`) ובבדיקת מוטציה (נכשלת כשההגנה מוסרת).
- **CLS:** מול בסיס זהה ובנייה אמיתית (`vite build`, 390px/1440px, n=3–5): טעינה — זהה ל־`main` (קהילתי 0 / 0; Pro 0.0725 / 0.0254 מול 0.0271). בשרת פיתוח נצפו שינויי פריסה נוספים שלא הופיעו בבנייה האמיתית. בבנייה אמיתית עם דגל preview, לחיצה על קריאה הוסיפה 0.0935 / 0.0998 — הוסרו: הקריאה הראשונה שומרת מקום (≈ גובהה) בזמן הכתיבה, מונה השניות בעל רוחב קבוע, ללא שניות על הכפתורים. אחרי התיקון: תוספת 0.0004 (קהילתי) ו־0.0005 (Pro) מעל בסיס הטעינה. אין החלשת בדיקה או סף.
- **דפדפן אמיתי (build עם `VITE_PUBLIC_FOUNDATION_PREVIEW=true`, שרת AI מדומה נאמן לחוזה):** 304 בדיקות · 0 כשלים: iPhone 13 (אמולציה בשם), 390px, 1440px; כולל נראות הגילוי, אפס קריאות בטעינה, ארבעה כפתורים ≥44px, בלי גלישה אופקית, `again:true`, שרת ישן, מכסה, no_material.
- **CI:** על הראש הקודם (`b919195330`) כל הבדיקות עברו חוץ מ־`hard-isolation` (`page-help-behavior-2029` בפוסט ב־1440px, מעבר ערך 62.5px של כפתור העזרה — קובץ ודף שלא נגעתי בהם; 25/26 עברו באותה ריצה). נבדק מחדש על הראש החדש (סעיף 8 בדוח המסירה).
- **שער הסגירה:** `--start` (יומן נקרא) ו־`--declare` הורצו: `DECIDE_OR_FINISH_FIRST` עקב שני ענפים ללא PR וללא בעלים שממתינים להחלטה (`claude/cloud-first-stage2-storage`, `claude/design-compare-preview-337-20261204`) החופפים בתלות ייבוא; אין טענת בעלות פעילה אחרת על הקבצים. מדווח ל־ZURIEL; המשך עבודה קיימת ב־#1660 (טענה פעילה שלי ביומן) אינו נחסם לפי §0.1.6.
- **תאימות צרכנים:** 788 בדיקות הנוגעות ב־`ai-analyze`: 782 עברו; 6 הכשלים זהים על `origin/main` נקי.

## קבצים
`supabase/functions/_shared/nameReading.js` (חדש, בעלים יחיד) · `supabase/functions/ai-analyze/index.ts` · `src/lib/supabaseApi2029.js` · `src/lib/aiAnalysis.js` · `src/components/gematria2029/CalculatorNameAnalysis2029.jsx` + `.css` · `src/pages/CommunityCalculator2029Page.jsx` · נמחקו `src/lib/research/nameAnalysisFactPack2029.js`, `nameAnalysisEvidence2029.js` · טסטים: `test/name-reading-server-2029.test.mjs` (חדש, 16), `test/calculator-name-analysis-2029.test.mjs` (9), `test/helpers/ai-analyze-handler.mjs`.

## בדיקות (הרצה מקומית; CI לפי SHA בדוח)
- `name-reading-server-2029` 16/16 מול ה־handler האמיתי (`index.ts` נבנה ב־esbuild עם fetch/Deno מדומים) · `calculator-name-analysis-2029` 11/11 · `name-reading-account-switch-2029` 1/1 (React אמיתי, jsdom).
- `npm run build` עבר; `test-2029-shell-budget`: PASS, eagerJsGzip 176396 מול baseline 175605 וגבול 176629 (`main` נמדד 176413) — אין גידול.
- דפדפן ו־CLS: ראו הסעיף שלמעלה. תוצאות הדפדפן: `browser-acceptance-report.json` (הריצה הראשונה, dev); הריצה האחרונה על בנייה אמיתית: 304/304.
- 6 כשלים בסדרת הצרכנים (788 בדיקות) קיימים גם על `origin/main` נקי: `els-guided-discovery` ×3, `personal-continuity-2029`, `public-launch-closure-preview-guards-2029`, `public-reading-production-artifact` — לא נגעתי.
- לא נבדק: מכשיר אמיתי; חשבון מחובר אמיתי בדפדפן (מכוסה בבדיקה התנהגותית עם הקשר חשבון מדומה); שרת AI/מודל אמיתי; האתר החי.

## חוזה v5, דגל, סדר פריסה ונקודת חזרה
במקור יחיד: [contract-v5-package.md](contract-v5-package.md) (סעיפים 2, 3, 6) — כדי שלא יתפצלו. שום דבר מהם לא בוצע.

## החלטות ממתינות ל־ZURIEL
ראו [contract-v5-package.md §7](contract-v5-package.md): בעל `ai_quota_law` וגרסה פעילה (DRIFT) לפני החזר מכסה; נתיב `name_lab` הציבורי של `NameMultiSearch`; סגירת חסם זהות האורח; הרצת קבלה מול ספק אמיתי; סדר פתיחת הדגל.
