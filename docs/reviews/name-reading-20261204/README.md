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

## קבצים
`supabase/functions/_shared/nameReading.js` (חדש, בעלים יחיד) · `supabase/functions/ai-analyze/index.ts` · `src/lib/supabaseApi2029.js` · `src/lib/aiAnalysis.js` · `src/components/gematria2029/CalculatorNameAnalysis2029.jsx` + `.css` · `src/pages/CommunityCalculator2029Page.jsx` · נמחקו `src/lib/research/nameAnalysisFactPack2029.js`, `nameAnalysisEvidence2029.js` · טסטים: `test/name-reading-server-2029.test.mjs` (חדש, 16), `test/calculator-name-analysis-2029.test.mjs` (9), `test/helpers/ai-analyze-handler.mjs`.

## בדיקות (הרצה מקומית; CI נבדק לפי SHA בדוח)
- `name-reading-server-2029` 16/16 מול ה־handler האמיתי (`index.ts` נבנה ב־esbuild עם fetch/Deno מדומים) · `calculator-name-analysis-2029` 9/9 · סדרת ai-*/calculator-*/community-calculator-* : 78/83.
- 5 הכשלים בסדרה קיימים גם בעץ נקי (בלי השינוי): `calculator-search-wording-2029` (28–30), `community-calculator-google-20261116`, `public-calculator-canonical-compatibility` (חסר `.generated/protected-review-build.js`) — סביבתיים/קודמים, לא נגעתי בהם.
- `npm run build` עבר; `test-2029-shell-budget`: PASS, eagerJsGzip 176404 מול baseline 175605 וגבול 176629 (main נמדד 176413) — אין גידול.
- דפדפן (Playwright, שרת ה־AI **מדומה** נאמן לחוזה; מחשבונים Pro `/2029/calculator?q=` וקהילתי `/community/calculator?w=`): 284 בדיקות, 282 עברו. כיסוי: iPhone 13 (אמולציה בשם, בלי `deviceScaleFactor` ידני), 390px, 1440px; אפס קריאות AI בטעינה; ארבעה כפתורים ≥44px; בלי גלישה אופקית; כל עדשה = בקשה אחת עם `contract`/`name_request` ובלי `facts`; "זווית אחרת" שולחת `again:true`; פתיחה מחדש מה־memo בלי בקשה; שרת ישן ⇒ הערת גרסה ובלי ניתוח; מכסה; no_material; מצב busy עם שניות חיות. תוצאות: `browser-acceptance-report.json`.
- 2 הכשלים שנותרו: CLS מצטבר בריצת 390px/סלואו (0.135 / 0.211) — כולו ממקורות ששייכים לעמוד המחשבון בטעינה (`sod29-community-calc-methods`, `sod29-action`, `sod29-method-lens`, `calcpro-share`; בשרת dev עם נתונים מדומים), **לא** מהרכיב החדש: תרומת הרכיב אחרי התיקון ≤0.004 בסך הכול (שורת ה"קורא…" הועברה מתחת לקריאות שהושלמו, והקריאות מסודרות לפי סדר הגעה). לא נבדק מול בנייה ואתר חיים; מדידת CLS רשמית — בקנרית/`/check-site`.
- לא נבדק: מכשיר אמיתי; חשבון מחובר/החלפת חשבון בדפדפן (מכוסה בבדיקה סטטית בלבד); שרת AI אמיתי/מודל אמיתי; האתר החי.

## הצעת עדכון החוזה — `ai_analyze_contract` v5 (EXTEND_EXISTING; לא נכתבה ל־DB)
> **[עדכון v5 · קריאת שם, additive]** §H kinds: `name_lab` (השם כמילה), `name_destiny` (אופי וייעוד), `name_domain` (זוגיות · דרך ופרנסה); נתיב יחיד `analyze()`→`getAiAnalysis`→`ai-analyze`; רץ רק בלחיצה. §I ראיות: הלקוח שולח שם/שיטה/תחום; השרת בונה ראיות מהמנוע, מסנן ביטויים חסומים; AI מפרש בלבד. §J גבולות: בריאות/גוף, מוות, הריון/ילדים, כסף, תאריכים/גילאים/עתיד, ניבוי נישואין/גירושין — נאכפים בפרומפט ואחרי המודל; ציטוט אינו פטור חוץ מציטוט מדויק של ראיה; כשל ⇒ `content_guard`. §K נעילה: השער הקיים עם `lock_name_reading`. §L פרטיות: השם אינו נשמר בלוג/trace/אנליטיקה; מועבר לספק המודל לקריאה בלבד. §M חוזה גרסה: `reading_contract:"name-reading-v1"` + הד kind/domain; לקוח מתעלם מכל תשובה בלי התאמה. §N מכסה/עלות: יחידה ללחיצה; ≤2 קריאות מודל; כל קריאה ב־`ai_token_log`; `max_tokens` ≠ COMPLETE. §O מצב: BRANCH-ONLY.
v4 → לא פעיל, `supersedes_version=4`, היסטוריה נשמרת. כתיבה ל־`public.nodes` = שינוי מסד חי ⇒ אישור מפורש נפרד (0.4).

## סדר פריסה (כל שלב באישור נפרד ומדויק; לא התבקש כעת)
0. מיזוג `origin/main` לענף אם התקדם → ראש חדש → CI ירוק → עדכון הראש כאן.
1. מסד: שורת `lock_name_reading` **סגורה** + חוזה v5 — לפני הפונקציה.
2. Edge Function `ai-analyze` מהראש המדויק (`supabase functions deploy ai-analyze --project-ref linswmnnkjxvweumprav`; כיום אין CLI/טוקן; מיזוג ≠ פריסה). לפני: שמירת קוד גרסה חיה v92 וגיבוב. אימות: אורח חסום, מנהל עובר, חוזה מוחזר, מכסה, לוג.
3. מיזוג PR ל־`main` ל־SHA מדויק.
4. פריסת לקוח (`deploy_on_request` v4, נוהל Vercel MCP שב־CLAUDE.md, `assign_alias` ×3, אימות chunk, קנרית בלי override).
5. אימות מנהל בייצור (הדגל סגור לציבור); פתיחה לציבור = שינוי דגל נפרד.
סדר זה חיוני: לקוח חדש מול שרת ישן מציג "גרסה אינה תואמת" ולא ניתוח; שרת חדש מול לקוח ישן אינו משנה התנהגות של ה־kinds הקיימים (`name_lab` בלי `name_request` נשאר כפי שהוא).

## נקודת חזרה
- דגל `lock_name_reading` ⇒ סגור (מיידי, בלי פריסה).
- פונקציה: פריסה מחדש של v92 השמורה.
- לקוח: `assign_alias` לפריסה הקודמת (נקראת ב־`get_alias` לפני ההזזה).
- חוזה: v4 מופעל מחדש.

## החלטות ממתינות ל־ZURIEL
1. החזר יחידת מכסה על כשל שאינו באשמת המשתמש (דורש שינוי ב־`ai_quota_law`; כיום כשל צורך יחידה).
2. נוסח גילוי נאות על העברת השם לספק המודל.
3. שם הדגל והמצב הראשוני (`lock_name_reading`, `mode=all` = מנהל בלבד).
4. `NameMultiSearch.jsx` (קורא `name_lab` ישן בלי `persistAnalysis:false` ובלי נעילה) — לא נגעתי; יישור נפרד אם יידרש.
5. זהות אורח (`v:<visitor_id>`) ניתנת לזיוף — קיים מראש; מכסת אורח אינה אכיפה קשיחה.
