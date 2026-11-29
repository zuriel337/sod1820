# חבילת פריסה מאוחדת לאישור (29.11.2026). TO=ZURIEL

**סטטוס: מוכנה לאישור, לא נפרסה.** שום דבר לא נוצר ב־Vercel, אין שינוי alias ואין שינוי מסד.

## מה חי ומה מוצע
- **חי** (נקרא מ־Vercel ‏`get_alias`, 29.11): `sod1820.co.il` מצביע על `dpl_2Kz5QvxvE2NZXxVQfZXutqgPBfkz`, שמקורו `3d84f1fa9` (#1592).
- **מוצע:** `main` ב־`40f6761a147890d556afd96b041f4b46587fbc7c`.
  - הבקשה המדויקת: [production-request.json](production-request.json), לפי נוהל הפריסה ב־CLAUDE.md.
  - **יעד חזרה:** `dpl_2Kz5QvxvE2NZXxVQfZXutqgPBfkz`.

## התוכן: 5 מיזוגים מאז החי (first-parent)
| PR | קומיט | מה | תלות מסד/שרת |
|---|---|---|---|
| #1593 | `ac89d25bf` | קורא World מכיר אודיו מקבוצה (`worldGroupSource.js`) | **הקוד בצד הלקוח פסיבי:** בלי ה־SQL אין שורות אודיו בקריאה הציבורית, ולכן אין שינוי. ה־SQL של 149, פריסת ה־Edge Function (`wa-channel-ingest`, `_shared/waGroupMedia.js`) והפרסום של 149 **אינם בחבילה**. כל אחד מהם דורש אישור נפרד, אצל הבעלים של #1593. |
| #1594 | `7733d3bae` | אור הגאולה: ‏`VideoObject` ל־135 דפי וידאו | אין |
| #1596 | `465ea6ef9` | מעטפת: תמונת הרקע (אלמנט ה־LCP בנייד) לא בעדיפות נמוכה | אין |
| #1590 | `2f7b169a9` | המחשות שיטות הגימטריה מותאמות לנייד | אין |
| #1597 | `40f6761a1` | וידאו בפוסט בטלפון (יחס, פוסטר של אותו סרטון), ‏`VideoObject` ל־9 פוסטים, אין חלון עדכונים אוטומטי בפוסט | אין |

- **תלויות SQL:** ‏`supabase/proposed/APPLY-BEFORE-DEPLOY.json` לא השתנה מאז החי.
  - אין קריאת `.rpc(` חדשה בקוד שנשלח.
  - `test/rpc-deploy-order-contract.test.mjs`: 7/7.

## שערים (אומתו על ה־SHA המדויק)
- **CI על `main` ב־`40f6761a1`:** "2029 Release Safety and Retired Legacy Guard" (push) — success.
- **CI על ראש #1597 (`a284219f0`)** לפני המיזוג: כל השערים הנדרשים ירוקים.
- **בנייה מקומית של התוצר הציבורי** (`build-public-reading-production.mjs`, worktree נקי ב־SHA המדויק): exit 0.
  - תקציב המעטפת PASS: eager ‏176,779, ‏frame JS ‏46,810/47,010, ‏frame CSS ‏34,357/34,362.
  - שער Legacy פרש: PASS.
  - חוזה השחרור הראשי: PASS.
  - ‏`article-first-proof-fresh`: 2/2.
- **לא הורץ:** בנייה ב־Vercel, קנרית אחרי פריסה, ומדידת מהירות בייצור.

## אחרי אישור: הצעדים (לפי CLAUDE.md, "נוהל פריסה ל־Production")
1. `create_deployment` עם `production-request.json`, בלי PATCH להגדרות הפרויקט.
2. `get_deployment` אחרי כ־40 שניות. `READY` ממשיכים. `CANCELED` עוצרים ומדווחים, בלי לנסות שוב באותה צורה.
3. **לפני הזזת הדומיינים:** קריאה חוזרת של `get_alias`. אם החי כבר אינו `dpl_2Kz5Qv…`, עוצרים ומדווחים, כי סשן מקביל פרסם.
4. **הזזת הדומיינים:** `assign_alias` ל־`sod1820.co.il`, ל־`www.sod1820.co.il` ול־`sod1820.vercel.app`.
5. **אימות ב־HTML ובקוד המוגש:**
   - `/16224-2` מכיל `id="sod-post-video-ld"`, ו־iframe עם `aspect-ratio:1209 / 681`.
   - chunk ‏`useGuestNewsletterInvite2029-*.js` מכיל את הביטוי `/^\/(?:2029\/)?post\/./` (אומת בבנייה המקומית).
   - `/or-geula/video/<id>` מכיל `VideoObject`.
6. **קנרית `post-deploy-canary`:** סף 15,000ms ללא override. כשל נשמר ומדווח.
7. **חזרה:** `assign_alias` של שלושת הדומיינים ל־`dpl_2Kz5QvxvE2NZXxVQfZXutqgPBfkz`.

## מועמד נוסף, לא בחבילה
- **מה:** החלונית הקומפקטית של עדכוני האתר, בענף `claude/newsletter-invite-compact-20261129` ‏(`037eee45d`, מבוסס על `40f6761a1`).
- **הסטטוס:** לא מוזג ואין PR.
- **אם יאושר מיזוג לפני הפריסה:** ה־SHA ישתנה, וצריך להצמיד מחדש את `production-request.json` (sha, ‏buildCommand, ‏commandForIgnoringBuildStep) ולהריץ שוב את השערים.
