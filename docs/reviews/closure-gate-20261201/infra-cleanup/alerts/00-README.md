# חבילת הצעות מסד: התראות מהותיות בלבד + תמצית יומית (D1, D2, D3)

**מצב: הצעה בלבד (PROPOSAL ONLY). לא הוחל, לא נכתב ל־Supabase, אין פריסה, אין שינוי cron, אין סוד.** הוכנה ב־2.12.2026 מקריאת SELECT בלבד מ־`linswmnnkjxvweumprav`. החלה רק באישור מפורש של צוריאל לקובץ המדויק (CLAUDE.md §0.4). כל קובץ: שומר md5 שמבטל ללא שינוי אם ההגדרה בייצור שונה מזו שנקראה, עטיפת `BEGIN … COMMIT`, ניתן להרצה חוזרת, וקובץ `*.rollback.sql` שמשחזר את הגרסה המדויקת הקודמת.

התכנון, הדרגות והנימוקים: [DESIGN.md](DESIGN.md).

## מה כל קובץ עושה

| קובץ | מה משתנה בייצור | חזרה |
|---|---|---|
| **D1** `D1-health-watch-dedupe.sql` | טבלה חדשה `alert_state` + פונקציה חדשה `fn_alert_gate_v1`; `fn_health_watch` מוחלפת, **רק בלוק Egress** (שאר הקוד זהה בייטים). «חיישן Egress תקוע» ו«חריגת Storage Egress»: הודעה אחת לפרק (חלון 24 שעות), הודעה נוספת רק על החמרה, חזרות נספרות לתמצית, התאוששות נרשמת | `D1-…rollback.sql` |
| **D2** `D2-audience-return-test-to-digest.sql` | פקודת ה־cron `ti-post-37034-daily-watch`: ארבע החלפות מדויקות. «מבחן חזרת קהל» אינו שולח וואטסאפ (נסגרו **שני** המסלולים: הוספה מפורשת ל־`bot_outbox`, והקרנת הטריגר). ההתראה באתר נשארת. חלון ההרצה 07–09 במקום 09 | `D2-…rollback.sql` |
| **D3** `D3-daily-digest.sql` | **בלוק A:** פונקציה חדשה `fn_admin_daily_digest_v1` (לא משנה התנהגות לבד). **בלוק B (נפרד, שינוי cron):** משרה 113 `system-watchman-weekly` (שם נשמר) משבועי ל־`0 5,6 * * *` וקוראת לתמצית | `D3-…rollback.sql` (שני בלוקים, בסדר) |

לא משתנים: `notify_admin`, `admin_notify`, `bot_outbox`, `system_watchman_run`, `admin_fire_watchman`, `fn_user_notification_wa_project`, שאר משרות ה־cron, Edge Functions, Vercel, דגלים, הרשאות קיימות.

## סדר ההחלה (כל שלב באישור נפרד; בין שלבים בודקים)

הסדר מכוון: התמצית עולה **לפני** ש־D2 מסיר את הודעות «מבחן חזרת קהל», כך שאין יום בלי הדוח בוואטסאפ.

1. **D1** → בדיקה: `select md5(prosrc) from pg_proc where oid='public.fn_health_watch()'::regprocedure;` צריך להיות `f940e42ed88c52f703c96586ad7e8a8b`; `select dedupe_key, state, level, occurrences, suppressed_since_digest from public.alert_state;` (ריק עד שיש תנאי).
2. **D3 בלוק A** (הקובץ עד השורה שמכילה `BLOCK B — CRON CHANGE`, לא כולל; דורש D1) → **dry-run לקריאה בלבד (אינו שולח ואינו משנה דבר):** `select public.fn_admin_daily_digest_v1(true, now(), true)->>'text';` צוריאל קורא את הטקסט.
3. **D3 בלוק B** (מהשורה שמכילה `BLOCK B — CRON CHANGE` עד הסוף; שינוי cron) → בדיקה: `select jobname, schedule, command, active from cron.job where jobid=113;` צריך להיות `system-watchman-weekly | 0 5,6 * * * | select public.fn_admin_daily_digest_v1(false); | true`. התמצית הראשונה תגיע ב־08:00 הבא; עד אז «מבחן חזרת קהל» עדיין נשלח כמו היום (פעמיים).
4. **D2** → בדיקה: `select md5(command) from cron.job where jobname='ti-post-37034-daily-watch';` צריך להיות `b45f26ee40ce7f9d9b1719f7b86288d4`. למחרת אחרי 07:00 (שעון ישראל): נוצרה שורה אחת ב־`user_notifications` (kind `post_watch_daily`), ואין שורת `bot_outbox` עם `done_key` שמתחיל ב־`ti-watch:` או `un-wa:` עבורה, והדוח מופיע בתמצית של 08:00.

**חזרה (סדר פוך):** D2 → D3 (שני הבלוקים, אותו קובץ חזרה) → D1. כל קובץ חזרה מסרב אם המצב אינו כפי שהוא השאיר אותו, ו־D1 מסרב כל עוד קיימת פונקציית התמצית.

## נוסח האישור המדויק

כל שורה היא אישור נפרד, לקובץ המדויק (ה־sha256 מלא בטבלה למטה):

* D1: «מאשר להחיל על מסד Supabase `linswmnnkjxvweumprav` את `D1-health-watch-dedupe.sql` (sha256 <!--SHA_D1-->54d82871a873a9f9<!--/SHA_D1-->…) כפי שהוא, בחלון שאני קובע. חזרה: `D1-health-watch-dedupe.rollback.sql`.»
* D2: «מאשר להחיל על מסד Supabase `linswmnnkjxvweumprav` את `D2-audience-return-test-to-digest.sql` (sha256 <!--SHA_D2-->4e438fa69d7408c4<!--/SHA_D2-->…) כפי שהוא, בחלון שאני קובע. חזרה: `D2-audience-return-test-to-digest.rollback.sql`.»
* D3 בלוק A: «מאשר להחיל על מסד Supabase `linswmnnkjxvweumprav` את בלוק A בלבד (הפונקציה) של `D3-daily-digest.sql` (sha256 <!--SHA_D3-->da6febb4b9a29053<!--/SHA_D3-->…). בלי שינוי cron.»
* D3 בלוק B: «ראיתי את תוצאת ה־dry-run של התמצית. מאשר להחיל את בלוק B (שינוי cron של `system-watchman-weekly` ל־`0 5,6 * * *`) של `D3-daily-digest.sql` (sha256 <!--SHA_D3-->da6febb4b9a29053<!--/SHA_D3-->…). חזרה: `D3-daily-digest.rollback.sql` (sha256 <!--SHA_D3R-->059b4fde613e9642<!--/SHA_D3R-->…).»

(sha256 של קובצי החזרה: D1 <!--SHA_D1R-->bb2d81a8077508d6<!--/SHA_D1R-->…, D2 <!--SHA_D2R-->ab321ae48d60b09e<!--/SHA_D2R-->…)

## ההגדרות שנקראו ושעליהן נשמרים השומרים (2.12.2026, `md5(pg_proc.prosrc)` / `md5(cron.job.command)`)

| אובייקט | md5 | יחס |
|---|---|---|
| `fn_health_watch()` (9492 תווים) | `4402aaec222c60339ce551b5fe76c649` | מוחלפת (D1); חזרה משחזרת |
| `fn_health_watch()` אחרי D1 | `f940e42ed88c52f703c96586ad7e8a8b` | |
| cron `ti-post-37034-daily-watch` (12921 תווים) | `ae327e8b102b27547f157e34e38c2ed9` | נערכת (D2); חזרה משחזרת |
| אותה פקודה אחרי D2 | `b45f26ee40ce7f9d9b1719f7b86288d4` | |
| cron `system-watchman-weekly` (43 תווים, `0 8 * * 0`) | `9269d997611cfec80458c85b715b2d32` | משתנה (D3 בלוק B); חזרה משחזרת |
| `fn_admin_daily_digest_v1` אחרי D3 | `2d9ec6599d9a44c7d8cf31323b20df4b` | חדשה |
| `notify_admin(text,text)` | `3995293fe278f5aa5a65cd622d337699` | לא משתנה; נבדקת כתלות |
| `fn_storage_egress_observed_24h(timestamptz)` | `13413b91c9df0cf6672a758cdada40cf` | לא משתנה; נבדקת כתלות |
| `fn_user_notification_wa_project()` | `c5e685530d0c993cbd3ceb523b9fd1c4` | לא משתנה; נבדקת כתלות (D2) |
| `system_watchman_run(boolean)` | `b19a9d12e329d265728bf6f63521faa6` | לא משתנה |

## בדיקה מבודדת (חובה, בוצעה)

`bash test-alerts-realpg.sh` מרים PostgreSQL 16 זמני (initdb, שקע unix, פורט 54397, מסיר בסיום; **לא מתחבר ל־Supabase**), טוען את הפונקציות והפקודות **המקוריות** מ־`originals/` (נבדקו מול ה־md5 מהייצור), ומריץ: בסיס (המקור שולח 25 הודעות Egress ו־5 «תקוע» ב־25 שעות, ושתי הודעות «מבחן חזרת קהל» בכל יום), שומרים, החלת D1/D2/D3 והרצה חוזרת, 100 בדיקות רצופות של תנאי מתמשך, החמרה, התאוששות, פתיחה מחדש, חיישן תקוע, תמצית פעם ביום, יום שקט, יום ראשון, שעון קיץ וחורף ושני ימי מעבר, ואז כל החזרות עד שה־md5 זהה למקור. סיום מוצלח מדפיס `ALL PASS`.

## מה לא נבדק (גבולות)

* לא הורץ מול Supabase. הטבלאות ו־`pg_cron` בבדיקה הן תחליפים בעמודות ובחתימות שנקראו; הפונקציות הן המקוריות. חתימת `cron.alter_job` ושמות הפרמטרים נקראו מהייצור (pg_cron 1.6.4); ההרשאה של התפקיד `postgres` (שמריץ `execute_sql`) לשנות את ה־cron אומתה בקריאה (`has_function_privilege`).
* PostgreSQL 16 מקומי מול 17.6 בייצור; לא נעשה שימוש ביכולת של 17 בלבד.
* שעה 07–09 של ה־cron בפועל (פעם ביום, לפי השעון החי) לא נבדקה מקצה לקצה; נבדקה הפקודה כטקסט ובמצב `baseline`.
* גילוי: **לא** נוסף גלאי חדש. «משימה מתוזמנת שנכשלה פעמיים», `security_alerts` קריטי ואירוע פרטיות אינם קיימים היום כהתראות מיידיות; ראו DESIGN.md §4.

## קבצים וגיבוב (sha256)

<!--HASHES-->
| file | sha256 |
|---|---|
| `D1-health-watch-dedupe.sql` | `54d82871a873a9f91040189762fd570c1299d177faf1459131ca15ac8e6ee11a` |
| `D1-health-watch-dedupe.rollback.sql` | `bb2d81a8077508d61664187ecd8960b97238a41148320079ba1836d1cc71f80d` |
| `D2-audience-return-test-to-digest.sql` | `4e438fa69d7408c48ed5b0b7fe15c5ec383804ecb51a7dc050dafd52797cd72e` |
| `D2-audience-return-test-to-digest.rollback.sql` | `ab321ae48d60b09e29ed9f7af38c01a1dfc4f8a78934110426522ef79f567a45` |
| `D3-daily-digest.sql` | `da6febb4b9a29053a9775394e59920b4d8506405296da8b6d8e4e69251771ea4` |
| `D3-daily-digest.rollback.sql` | `059b4fde613e96422384427074e30a58e4d08483f7333a49c995a4c561df60c0` |
| `DESIGN.md` | `9d7f5a8d8d310ef92b496f6d18ada2dc34e6f54dee576601e8c2388d76050672` |
| `test-alerts-realpg.sh` | `672a7ecaa59e4dba62411238875523cde81540a38ccf2903abae6b8c0372ce86` |
| `test-run-20261202.log` | `465455a013ad09d8fd081b1eb90e996eb44eb6a135a9a4119e1a988a040e1350` |
| `build-proposals.py` | `9187c84e06d72127d4fd5795ee39b8b0ab871417cee4a574098fcafb68d71d3b` |
| `D1-diff-vs-original.diff` | `b8c5c733d4a38ae8ae608ec0dd9a69257618c7d95e14a4c3db973c84de5b608b` |
| `D2-cron-command-diff.diff` | `f0185b522e4d466d9ded15478c4df12e146763c0127a587abd7ef2f1b3b41547` |
| `constants.env` | `f383eca313d45b6f97db5bbc4ec0ca2405f674298ffd5e8509813c810e9612ec` |
| `originals/fn_health_watch.orig.sql` | `ef3fcdf3415c368ed1e10c1fa8145f3163a91768331e438b62315ee634eb83b3` |
| `originals/notify_admin.orig.sql` | `d7610a20c393007e0ec06beffd676852c5294e6c14433a83260756b6a5042c7e` |
| `originals/fn_storage_egress_observed_24h.orig.sql` | `ee223850baee51c4617ddc6ef1410fd866359916ed07274e2bf4a6bbb8a47547` |
| `originals/fn_user_notification_wa_project.orig.sql` | `36278ac0e36f5c08861170b6d54fbf4155164219eff17e7b2913d376a704d3f1` |
| `originals/system_watchman_run.orig.sql` | `74f8471b4c76671955152ebf4b559084ea1d6ed7010eb36399176b0e875e69eb` |
| `originals/cron55.command.txt` | `dd32e13a8abb61637942ee5f9681e3e671c1d23b645237482bb7d62e786fcf15` |
| `originals/cron113.command.txt` | `1ee69a0c8aec597a6769bb50ec84147da13f4e63dddd7447a9ef14af52535831` |
<!--/HASHES-->
