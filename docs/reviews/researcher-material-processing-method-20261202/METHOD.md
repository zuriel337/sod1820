# שיטת עיבוד חומר של חוקר על התשתית הקיימת

**מצב:** DOCUMENTED · נוהל עבודה לסשנים. זה אינו חוזה חדש, אינו ממשק ואינו מנגנון מקביל.

**החלטת ZURIEL (337, 2.12.2026):** כל השלבים (קליטה, תמלול, עיבוד, אימות, מעקב וחיבור לעץ) רצים על הטבלאות והפונקציות הקיימות ב־Supabase. הניהול נעשה דרך הסשנים ומגדל הפיקוח 337. מקרה הייחוס הוא שמעון חיימוב. הנוהל חל על כל חוקר לפי `contributor_id`.

## החוזים שחלים

- `writer_material_home_law` גרסה 7 §1–5: החוקר הוא עדשה. הזרימה: מקור, חילוץ, אימות מנוע, ממצא עם מקור, ועוגן קיים.
- `video_transcription_law` גרסה 3 §1–2א: `video_transcripts` הוא הבית היחיד לתמלולים. בצ'אט ישיר מותר STT מקומי. באוטומציה שצורכת טוקנים חיצוניים אסור STT.
- מסמך 37 §12.10.5: חמש קטגוריות עיבוד לכל מקור, ו־IMP-ADMIN-008 לגבולות קריאה מורשית.
- `UNIVERSAL_RESEARCH_GRAPH_PROMOTION_CONTRACT_20260906`: חיבור לעץ רק דרך `admin_research_attach_existing_graph_node_v1`.

## השלבים

| # | שלב | מה משתמשים | פלט קנוני |
|---|---|---|---|
| 1 | מלאי | `classification.sql` (תיקיית `knowledge-processing-center-20261202`, קריאה בלבד) עם `contributor_id` | ספירה לפי סוג ולפי חמש הקטגוריות, נרשמת ב־`work_log` |
| 2 | זהות | `channel_update_group_proof` ו־`record_channel_update_group_*_proof_v*`. אימות בקריאה בלבד דרך `wa_admin getMessage` מול `contributors.phone` ו־`wa_account_links` מאומת | שורת proof, או רישום שהזהות אומתה אבל החסם הוא שער |
| 3 | שליפת מדיה | עד כ־14 יום: `wa_admin downloadFile`. אחר כך: `video-transcribe` עם הפעולה `read_private_channel_media` (receipt ואחריו chunk), שעדיין לא נפרסה (§להלן) | עותק מקומי בסשן בלבד, ש־SHA שלו זהה לקבלת השרת |
| 4 | תמלול | STT מקומי בסשן: מעבר עברי, מעבר רב־לשוני, ומעבר רוסי למילים זרות. אחריהם איחוד, ביקורת נאמנות ועריכה לפי מקור ומנוע | `video_transcripts` בטיוטה. הגרסה הקודמת נשמרת ב־`summary.revision_history` |
| 5 | אימות | `gematria_api`, `fn_ragil` ו־`gematria_method_trace` בלבד | `summary.gematria_engine_checks` לכל טענה |
| 6 | תמונות | הקליטה הקיימת (`wa-channel-research-intake`, הכוללת OCR שרתי לתמונה פרטית). עומק נוסף: קריאה בסשן | `research_objects` או הערת קליטה קיימת |
| 7 | חילוץ ממצאים | `research-extract` על התמלול. `source_ref` הוא `channel_updates:<id>#transcript:<vt_id>`. בדיקת כפילות מול `research_objects` לפני כן | `research_objects` במצב candidate. ה־privacy כברירת מחדל private |
| 8 | עץ | `admin_research_review` (approve, ואחריו canonicalize עם `match`), ואחריו `admin_research_attach_existing_graph_node_v1` לצומת מספר קיים | `promoted_node_id` ורשומה ב־`decision_ledger`. זה Human Gate במפגש מנהל מאומת |
| 9 | פוסט | `publishing_conventions` | `posts`, רק באישור ZURIEL |

## כללים קבועים

1. **אין המצאה.** מילה לא ברורה מסומנת `[מילה לא ברורה בהקלטה]`. התמלול הוא עדות הדובר, לא ממצא.
2. **תיקון כתיב** רק כשמקור, הקשר או המנוע מכריעים, וכל תיקון נרשם ב־`editorial_pass` עם הנימוק. דוגמאות: נצבת (בבא בתרא צא ע״א), שֵׁלָה (בראשית לח), תפלה.
3. **לפני כל כתיבה:** בודקים כפילות מול `research_objects`, מול ממצאים שכבר אושרו לפוסט ומול פוסטים קיימים.
4. **קליפ מועבר** (`speaker_is_shimon=false`) אינו עדות של החוקר. הוא נרשם במפה ואינו נשמר כתמלול שלו.
5. **פרטיות:** לוחיות רישוי, טלפונים ושמות של צד שלישי לא נכנסים לפרסום. JID ומספרי טלפון לא נכנסים לקבצים או ליומן.
6. **הכול נרשם ב־`work_log`** (task_key, מזהי רשומות, חסמים), כדי שכל סשן יוכל להמשיך מאותה נקודה.

## פעולת קריאה מאובטחת למדיה פרטית (מוכנה, לא נפרסה)

- **מיקום:** `supabase/functions/_shared/privateChannelMediaRead.js`, מחובר ב־`supabase/functions/video-transcribe/index.ts`. הבדיקות ב־`test/private-channel-media-read.test.mjs`.
- **הרשאה:** הפעולה רצה מאחורי שער `x-fb-admin-key` הקיים. העטיפה `public.video_translate` ניתנת להרצה רק לבעל המסד, לא ל־anon, ל־authenticated או ל־service_role.
- **מה היא מחזירה:** bytes בגושים של עד 4 MiB ב־base64, או קבלה (גודל ו־SHA). אין URL חתום, אין credential ואין כתיבה.
- **בדיקות קשירה:** לפני כל קריאה ואחריה. הסטטוס חייב להיות private, וגם קישור האובייקט, מזהה ההודעה, הזמן והגודל חייבים להתאים. נבדקים גם bucket, נתיב קנוני, סוג תוכן והתאמה בין הסיומת לתיקייה.
- **פריסה:** פריסת Edge דורשת אישור ZURIEL לפי §0.4.
