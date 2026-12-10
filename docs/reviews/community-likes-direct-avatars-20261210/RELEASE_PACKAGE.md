# חבילת שחרור סופית — לייקים ותמונות בקהילה (PR #1710) · 10.12.2026

**המסמך אינו מחיל דבר.** אין בו אישור, SQL שהוחל, מיזוג או פריסה. ה־SHA המדויק של הראש נמסר בהודעת האישור בשיחה (מסמך אינו יכול להכיל את ה־SHA של עצמו). ענף: `claude/eloquent-cerf-po1iqk` · בסיס: `main` העדכני.

## מה בחבילה (ורק זה)
1. לחיצה ישירה על אגודל = לייק/ביטול, בלי חלונית; אורחים ללא חסימה; דיסלייקים כמו קודם.
2. עד ארבעה עיגולי פרופיל חופפים + `+N`; לחיצה עליהם פותחת רשימה; חברים עם תמונה, חברים בלי תמונה, אורחים בסוף וללא זהות.
3. תמונות פרופיל: אחסון האתר, דומיין האתר, `lh3-6.googleusercontent.com`; `displayAvatarUrl` + `avatarThumb`.
4. קריאה מרוכזת אחת לכל מסך (`community_like_summaries_v1`, עד 40); הרשימה המלאה רק בפתיחה.
5. תמונות מצורפות להודעה/תגובה מוצגות כברירת מחדל גם כשהטקסט מכווץ; ממורכזות, contain, ממוזערות, עצלות, `Lightbox` הקיים בלחיצה.
6. שורת הפעולות של כל הודעה ותגובה: שפה פתוחה אחת (בלי קופסאות, מסגרות או רקע); השב, ציטוט, לייק, דיסלייק, שיתוף ותפריט השמירה באותו גובה (44px), אותם אייקונים וצבעים; בנייד המילים נקראות מתוך האייקונים והפעולות מתחלקות שווה ברוחב השורה; העיגולים בשורה אחת אחרי האגודל במחשב ובשורה דקה משלהם מעל הפעולות בנייד, ונשמרת רק להודעה שיש בה לייקים מהאתר. הרכיב הקיים `ShareActions` עם `appearance="quiet"`, ללא משפחת כפתורים חדשה.
7. הרשאת Preview מוגן לענף המדויק (`review-admission.js`, `COMMUNITY_LIKES_IMAGES_PREVIEW_BRANCH`): שם מדויק, Preview בלבד, בלי Production, בלי דגל, בלי דומיין.

## תלויות וסדר מומלץ
| # | שלב | מה נדרש | תלות |
|---|---|---|---|
| 0 | CI ירוק על הראש המדויק (כולל `release-contracts-2029`) | אין אישור; מדווח | — |
| 1 | ~~Preview מוגן אחד בנייד~~ | **בוטל על ידי ZURIEL (10.12.2026):** אין Preview נפרד; הקבלה היא הבדיקות בדפדפן אמיתי ו־CI, והאימות החי אחרי הפריסה | — |
| 2 | מיזוג #1710 (squash) ל־`main` | אישור מדויק לראש | 0, 1 |
| 3 | פריסת Production מ־`main` (לפי `executed-production-request.json`) + `assign_alias` + קנרית | אישור נפרד לקומיט ולהזזת הדומיינים | 2 |
| 4 | **החלת SQL** `community_like_accounts_v2_avatars` | אישור לגיבוב המדויק | 3 (הלקוח קודם; לפני ההחלה הלייק פועל כרגיל, ללא עיגולים — `degrades_gracefully` רשום ב־APPLY-BEFORE-DEPLOY) |
| 5 | אימות חי: לייק, עיגולים, הודעה עם תמונה, `/check-site` | קריאה בלבד | 4 |

אין שינוי ב־DB לפני שלב 4. חזרה: SQL — קובץ ה־rollback; אתר — `assign_alias` חזרה לפריסה הקודמת (נקראת לפני ההזזה).

## SQL (לא הוחל)
- `supabase/proposed/20261210120000_community_like_accounts_v2_avatars_PROPOSAL.sql` — sha256 `1be153e99971513938ad8ce35c359e04b37d01cb1dc66cffe27b864bca3ffca8` (נבדק שוב בסוף: ראה שורת הגיבוב בהודעה)
- `supabase/proposed/ROLLBACK_20261210120000_community_like_accounts_v2_avatars.sql` — sha256 `ee0aa05d0235bde1141be5c8b00fe94926b580c1e9c738b843742628c043b30a`
- תנאי החלה: md5 חי של `community_like_accounts_v1` = `80b69007a2d3bc83969f607e5ec94608` (נקרא ב־10.12; מוגן בקובץ). משפיע על: שלוש פונקציות חדשות/מוחלפות בלבד; אין שינוי טבלאות, RLS או נתונים.
- אחרי ההחלה: לבדוק חתימה, הרשאות anon/authenticated, וקריאה לדוגמה על הודעה אחת.

## בקשת Preview מוגן — בוטלה (נשמרת כראיה בלבד; לא תבוצע)
- ענף מדויק: `claude/eloquent-cerf-po1iqk`; target: preview; ללא alias/דומיין; ללא Production.
- `create_deployment`: `gitSource` github `zuriel337/sod1820` ref הענף + SHA מדויק; `projectSettings`: `rootDirectory=public-reading-deploy`, `sourceFilesOutsideRootDirectory=true`, `installCommand="npm ci --prefix .. --no-audit --no-fund"`, `buildCommand="cd .. && VITE_AUTH_VERIFIED_PREVIEW_ORIGINS='[]' node scripts/build-public-reading-production.mjs --protected-review --review-source=<SHA>"`, `outputDirectory=dist`, `commandForIgnoringBuildStep`: מתיר רק `VERCEL_ENV=preview` עם ה־SHA המדויק ושומר `main → exit 0`.
- **סיכון להכרעה:** ניסיון קודם (`dpl_58otLiwAbqhBYqqhZFuggoWSc6Nr`) בוטל על ידי ה־Ignored Build Step של הפרויקט. `projectSettings` בבקשה נשמר לפריסות הבאות; לכן ZURIEL מחליט אם לבצע, ואחרי ה־Preview אשחזר את הפקודה המוגבלת ל־`main` בלבד ואדווח. לא משנה הגדרות כלליות אחרות.
- מה ייבדק: קבלה הנקשרת לענף/SHA/deployment/host; `get_deployment` אחרי ~40 שניות (`CANCELED` = דילוג); בדיקת נייד (לייק ישיר, עיגולים, הודעה עם תמונה מכווצת); aliases החיים לא זזו.

## בדיקות שרצו מקומית (לא CI) על הראש
ראו README באותה תיקייה ואת הודעת המסירה בשיחה: דפדפן אמיתי (לייקים, תמונות, קבלה: תמונות אמיתיות 4 יחסי תצוגה, הגדלה, CLS, ניגודיות בשלוש ערכות הצבע), PostgreSQL 16, חוזי release, build ושער המעטפת.
