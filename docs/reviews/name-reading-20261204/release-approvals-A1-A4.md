# קריאת השם (#1660) · אישורים מדויקים A1–A4 · נקודת חזרה

סטטוס: **מוכן לאישור. שום פעולה כאן לא בוצעה.** נבדק מול המסד והפונקציה החיים ב־6.12.2026 (קריאה בלבד). כל שורה היא פעולה נפרדת הטעונה אישור מפורש של ZURIEL לפעולה ולקומיט המדויקים (CLAUDE.md §0.4; `deploy_on_request` v4). A5 (מיזוג #1660) בוצע. הדגל נשאר סגור לציבור (מנהל בלבד) עד קבלה מלאה: אין כאן פתיחה לרשומים או לאורחים.

המקור לפעולות: `release-approvals.md` (שורות A1–A4), `release-package/*.sql`. הגיליון הזה מוסיף אימות חי, גיבוי, סדר וחזרה, ואינו מחליף אותו.

## 1. מצב חי שאומת (6.12.2026, קריאה בלבד)

| נושא | ערך | תואם לגיליון של 4.12 |
|---|---|---|
| דגל | אין שורת `lock_name_reading`; ב־`site_flags` 30 שורות, גיבוב רשימה `9312261fbf69c5155c9d7adaf2e770d6` | כן |
| `ai_quota_law` | v2 (`cdd024d7…`, 1077 תווים, md5 `3c42f679…`) ו־v3 (`9a7da2d0…`, 2259 תווים, md5 `bb85e290…`), שתיהן לא פעילות | כן |
| `ai_analyze_contract` | v4 פעיל, `db66a4aa-e115-94e5-0bbb-7dad30eb8fa8`, 5106 תווים, md5 תיאור `27cfe2dab93b7482a98f35d4f5fd2900`, md5 מטא־דאטה `719f69fddddf37a335e4f7b668ae0af0` | כן |
| אינדקס ייחודי | `nodes_one_active_rule_per_id_uidx` קיים | כן |
| שער | `fn_capability_execution_gate_v1` קיים (9 פרמטרים, SECURITY DEFINER) | כן |
| `ai-analyze` | גרסה 92, `verify_jwt=true`, `ezbr_sha256` `c37ab66b3f9023d994a69c9142b9df4bccba86664eac1a3675103c4b3032c469` | כן |
| קוד הפונקציה ב־main | `supabase/functions/` זהה בין מיזוג #1660 (`d88529eee3`) ל־main `9496568230`; blob של `ai-analyze/index.ts` `7b1c1c2e18…`, של `_shared/nameReading.js` `38fdf71181…` | חדש |

## 2. אימות שהמנוע החדש אינו פוגע בכלי ה־AI הקיימים

מה נבדק: ה־diff המלא של `ai-analyze/index.ts` (‏+244/−25) מול קוד הבסיס החי, ו־54 קבצי בדיקה הנוגעים ל־`ai-analyze` ולקריאת השם על main `9496568230`.

- **כל הענפים החדשים מוגנים ב־`nameReq`**, שהוא `null` לכל בקשה שאינה קריאת שם: זהות, מפתח תקציב, מגבלה, שער, מודל, אורך, `maxTokens`, `permittedNumericTexts`, מדיניות הניסיון החוזר, ‏`api_calls` והתגובה. `parseNameReadingRequest` מחזיר `{legacy:true}` לכל סוג שאינו קריאת שם, וגם ל־`name_lab` בלי `name_request` (המסלול של `NameMultiSearch`).
- `resolveIdentity` המשותף לא שונה. תוספת בשדה אחד בתשובת Claude (`stop_reason`) אינה משפיעה.
- בדיקות: 476 מתוך 482 עברו. ששת הנכשלים נכשלים באותה צורה גם על main לפני המיזוג (תצוגת הצופן, חבילת ייצור, שער בידוד), ואינם קשורים ל־`ai-analyze`.
- **חריגה שנמצאה ותוקנה (בחירת ZURIEL: אפשרות ב׳):** הרמז `KIND_HINT.name_lab` קיבל משפט נוסף (״אם סופקו ביטויים בעלי אותו ערך — נתח מה משותף להם…״) שנקרא גם במסלול הישן, בניגוד לסעיף §P (״המסלול הישן נשאר כפי שהוא״). התיקון: השורה חזרה לניסוח הבסיס החי, והמשפט מצורף רק כש־`nameReq?.kind === "name_lab"` (עדשת המילה החדשה). שתי הטענות החדשות ב־`test/name-reading-server-2029.test.mjs` מחייבות: ההנחיה החדשה נושאת את המשפט, וההנחיה הישנה אינה נושאת אותו (בדיקה שלילית אומתה: עם שמירה פתוחה הבדיקה נכשלת). **A4 נפרס מה־SHA של main אחרי מיזוג התיקון בלבד** (blob של `ai-analyze/index.ts` משתנה; ה־SHA המדויק יוצג בבקשת האישור).

### 2.1 ממצא נוסף (6.12.2026): v92 החיה נושאת הגנת פרטיות (CL-13) שלא הייתה ב־main

הטענה בסעיף 2 נבדקה רק מול ה־diff של `index.ts` ב־main, ולא מול הבנדל החי. השוואה של הבנדל החי (v92, נפרס 13.11.2026) מול מקורות main הראתה ש־v92 נבנתה מקו שחרור (`claude/cl13-whatsapp-unit-20261113` @`9a44421014`) הכולל שער פרטיות לזיכרון האישי של רזיאל: `readPersonalMemoryPolicy` / `gatePersonalContext` מעל `fn_personal_memory_policy_v1`, סגור כברירת מחדל (`PERSONAL_MEMORY_CLOSED`). פריסה מ־main בלי השער הייתה מסירה אותו.

- **מצב חי:** הפונקציה `fn_personal_memory_policy_v1` **אינה קיימת** במסד (בדיקת `pg_proc`), ולכן v92 מתנהגת כ״מושהה״ לכולם: אין קריאה ואין כתיבה של זיכרון אישי.
- **תיקון:** PR ממוקד (לא ייבוא ענף) מוסיף ל־main רק את חצי ה־Edge: `_shared/personalMemoryPolicy.js` זהה בית־לבית (blob `8c2c55fa8e`) לענף ולמודול שבבנדל החי, ועשרה hunks ב־`ai-analyze/index.ts`. ללא M0-B, `edgeCallerLimits`, N14 או `wa-raziel`. 6 בדיקות חדשות ב־`test/ai-analyze-personal-memory-cl13.test.mjs` (השהיה, סגירה בכשל, גרסת ההרשאה, אורח, ופענוח ישיר שאינו תלוי במדיניות).
- **הפרדת מסלולים (הוראת ZURIEL):** פענוח ישיר (`kind=number`, `name_lab` ועוד) הוא מסלול עצמאי ואינו תלוי ברזיאל ולא בזיכרון האישי; רזיאל הוא שכבת ליווי ונווט מעל כלי האתר. השער נוגע רק בזיכרון האישי של רזיאל. נבדק במפורש.
- **הפרשים שנותרו בין v92 לבנדל של העץ המשולב** (חולצו מחדש מהחבילה הקנונית, 653,794 בתים, 23 מקורות; ‏`scripts/package-ai-analyze.mjs`): (א) תוספות #1660 (קריאת שם, תקציב, שער, חוזה); (ב) מודולים ש־main הקדים: קישורי N14 לדפי מספר (`razielGroundedSourceComposer`, חוזה v15 עם קבועים בשם במקום מספרים קשיחים), ‏`numberPageAddress`, ‏`publicReadingRelease`, ‏`communityCalculatorEquals`, ‏`equalsPreview`, וב־`elsMatrixReading` זרעי 18.11 (`placeSeeds`), מחיר Fable 5.2 ואורך תורה כקבוע; (ג) שינויי שם משתנים של האורז בלבד (`text`→`text2`) ב־`razielResultBundleConsumer`, ‏`razielSemanticIntentGate`, ‏`raziel-reliability`. מודול המדיניות זהה.
- **מחוץ להיקף, לידיעה:** `wa-raziel` v22 החי כולל CL-13 ואילו `wa-raziel` ב־main אינו כולל. לא נגענו בו.

## 3. גיבוי ונקודת חזרה (שרת + מסד + אתר)

| רכיב | מצב נוכחי (נקודת החזרה) | איך חוזרים |
|---|---|---|
| קוד `ai-analyze` v92 | נשמר ב־`docs/reviews/name-reading-20261204/backup/ai-analyze-v92.bundle.index.ts` (598,998 בתים, SHA-256 `9ad6ff905912ec6c3148bc9ff8269b69bac5a5f4c74f66eebe20e298d569687b`). זהו הקובץ היחיד בבנדל החי (`get_edge_function`); אינו זהה לטקסט המקור ב־Git כי הוא מאוגד | פריסה מחדש של הקובץ הזה כ־`index.ts`, `verify_jwt=true`. נדרש אותו מנגנון כמו A4 (סעיף 5) |
| הדגל | אין שורה | `delete from public.site_flags where key='lock_name_reading';` |
| `ai_quota_law` | v2, v3 לא פעילות | `update public.nodes set is_active=false where type='rule' and rule_id='ai_quota_law' and rule_version=4;` |
| `ai_analyze_contract` | v4 פעיל (גיבובים בסעיף 1) | טרנזקציה: v5 לא פעיל, v4 פעיל (בסוף `02-…sql`) |
| האתר | alias על `dpl_GDbvqwzVHYVhf9pjL3Q3sD82V9ox` (`3ba930e6a1`) | `assign_alias` ×3 לפריסה הזו, אחרי `get_alias` |

אימות חזרה במסד: גיבובי הסעיף 1 מתקבלים שוב (אותו md5 לתיאור v4 ולמטא־דאטה, אותה רשימת דגלים).

**סדר החזרה אם הכול הוחל:** (1) להחזיר את האתר (alias); (2) להחזיר את `ai-analyze` ל־v92; (3) חוזה v4; (4) חוק v4 לא פעיל; (5) מחיקת הדגל. הדגל והחוקים אינם משפיעים על שום כלי אחר, ולכן ההחזרה היחידה שדחופה אם יש תקלה בכלי קיים היא (2).

## 4. האישורים

כל שורה: אישור מפורש נפרד. ZURIEL מאשר רק את מה שהוא רוצה.

### A1 · כתיבת מסד: שורת הדגל `lock_name_reading` (סגורה לציבור)
- אובייקט: `release-package/01-site-flag-lock-name-reading.sql`, SHA-256 `5e089d45197fee7ef872c83d5946f9c70d50c9e4b3c4b99f8f0d101a3deb3305`. הוראת `insert … on conflict (key) do nothing` בלבד.
- תנאי מוקדם: אין שורה בשם זה (שאילתה מחזירה 0 שורות).
- אימות: שורה אחת, `enabled=true, mode='all'`; ושאר 30 השורות ללא שינוי (גיבוב קודם).
- חזרה: `delete … where key='lock_name_reading'`.
- אינו מאושר: פתיחה לרשומים או לאורחים.
- ניסוח מוצע: ״מאשר A1: להחיל את `01-site-flag-lock-name-reading.sql` בגיבוב `5e089d45…3305` על `linswmnnkjxvweumprav`.״

### A2 · רישום חוק: `ai_quota_law` v4 כגרסה הפעילה הראשונה
- אובייקט: `release-package/03-ai-quota-law-v4.sql`, SHA-256 `8771b7477f5641a0327787b6f0a8916da58bfe900294bc94be26bade1b518f9f`, בתוך טרנזקציה עם שמירות (אין גרסה פעילה, v3 קיימת, v4 לא קיימת).
- תנאי מוקדם: הכרעתך שהגרסה הפעילה היא v4 (סעיף 4.1 ב־`release-approvals.md`). ללא הכרעה אחרת, הקובץ משמש כפי שהוא.
- אימות: v4 פעיל, v3 ו־v2 לא פעילים. מכסות הכלים האחרים (3/15/100, 30/200, 40/300) מוצהרות כבלתי משתנות.
- חזרה: `is_active=false` ל־v4 (בקובץ).
- ניסוח מוצע: ״מאשר A2: להחיל את `03-ai-quota-law-v4.sql` בגיבוב `8771b747…8f9f`.״

### A3 · שינוי חוזה פעיל: `ai_analyze_contract` v5
- אובייקט: `release-package/02-ai-analyze-contract-v5.sql`, SHA-256 `7679fb3bb81fad770c8bafcd45d4368011b52327aa05dc5dc0953d9a350914a2`. טרנזקציה אחת: שמירה (v4 פעיל באורך 5106, אין v5), כיבוי v4, הוספת v5 = v4 + בלוק.
- תנאי מוקדם: A2.
- אימות: `5:true, 4:false`; v5 מתחיל בטקסט v4 המדויק.
- חזרה: הטרנזקציה בסוף הקובץ.
- ניסוח מוצע: ״מאשר A3: להחיל את `02-ai-analyze-contract-v5.sql` בגיבוב `7679fb3b…14a2`.״

### A4 · פריסת Edge Function `ai-analyze`
- אובייקט: `supabase/functions/ai-analyze/` ו־`_shared/` ב־main **אחרי מיזוג תיקון ה־KIND_HINT (#1669, בוצע) ואחרי מיזוג שילוב CL-13 (PR נפרד, ממתין לאישורך)**. ה־SHA המדויק ייקבע במיזוג ויוצג בבקשה. האורז: `SOD_CI_ISOLATION=1 SOD_CI_ESBUILD="$PWD/node_modules/.bin/esbuild" node scripts/package-ai-analyze.mjs` (esbuild 0.28.2 מקובע, דטרמיניסטי); הקובץ שנפרס הוא `supabase/functions/ai-analyze/.build/index.ts` והגיבוב שלו יירשם בבקשה. `verify_jwt=true`, project `linswmnnkjxvweumprav`.
- תנאים מוקדמים: A1 + A3; מיזוג שילוב CL-13 (בלעדיו פריסה מ־main מסירה את שער הפרטיות); הגיבוב והקובץ בסעיף 3 שמורים; החלטה על המנגנון (סעיף 5).
- אימות אחרי פריסה: `list_edge_functions` מראה גרסה גדולה מ־92 ו־`ezbr_sha256` שונה; בדיקות עשן: (1) קריאת `analyze` רגילה ו־`name_lab` ישנה מחזירות כרגיל; (2) `name_destiny` כאורח נחסמת (דגל סגור, `access`/`locked`), כמנהל עוברת; (3) בקשה פגומה אינה צורכת מכסה.
- חזרה: פריסה מחדש של v92 מהקובץ השמור.
- אינו מאושר: פתיחת הדגל; קריאה לספק AI אמיתי (זה A7 נפרד).
- ניסוח מוצע: ״מאשר A4: לפרוס את `ai-analyze` מ־main `<SHA אחרי מיזוג התיקון>` ל־`linswmnnkjxvweumprav`, `verify_jwt=true`.״

## 5. מנגנון A4 (החלטה שלך)

הפונקציה החיה היא קובץ יחיד מאוגד של כ־599KB, והמקור (`index.ts` ‏326KB + ‏`_shared/`) נושא בנדל של כ־674KB. כלי `deploy_edge_function` דורש להעביר את התוכן בתוך הקריאה, ולכן אינו מתאים: העברה של מאות אלפי תווים דרך השיחה אינה בת־אימות ועלולה לחרוג מהגיבוב. המסלולים המעשיים:
1. **CLI בסביבה מאושרת:** `supabase functions deploy ai-analyze --project-ref linswmnnkjxvweumprav` מהעץ ב־SHA המדויק, עם הרשאה שנמסרת דרך `request_credential` (מארח `api.supabase.com`) ואישור הסביבה לגישת רשת. זה המסלול המומלץ, וגם מאפשר חזרה מדויקת.
2. אתה מפעיל את הפקודה בעצמך מהמחשב שלך.

לא אבקש את ההרשאה ולא אשנה את הסביבה לפני אישורך.

## 6. עדכון הסדר הכולל

A1 → A2 → A3 → A4 → (בדיקות עשן) → פריסת האתר (חבילה מאוחדת) → A7 (ספק אמיתי) → A8 → A9, כל אחד באישור נפרד. הכול אחרי סיום חלון המדידה ואימותו, לפי הוראתך. עד אז: אין שינוי חי.
