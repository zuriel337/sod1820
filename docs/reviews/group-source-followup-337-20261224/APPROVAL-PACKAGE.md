# 337 · חבילת אישור SQL של הקהילה — לעיון בלבד

**מצב (סולם §12):** DOCUMENTED. לא הוחל דבר, אין אישור, אין פריסה. נכתב ב־24.12.2026 לפי בקשת צוריאל להכין את החבילה לעיון. ההחלה בכל שלב דורשת אישור מדויק נפרד לפי §0.4 ולפי `deploy_on_request`.
**מקור הקבצים:** ענף `claude/royal-community-337-clean-1798160000` (PR #1812), ראש `7d1017c6c9681744d6bf52e367e3b92c9202729e`, ובסיס `main` `b5aaf91a5`.
**יעד:** פרויקט Supabase `linswmnnkjxvweumprav`, סכמה `public`. אין שינוי ב־RLS, בסודות ובהרשאות מעבר ל־`grant execute` המפורט בכל קובץ.

## מצב חי שנבדק ב־24.12.2026 (קריאה בלבד)
- קיימת: `community_mail_arrivals_v1` (md5 של ההגדרה `e3f12fea90db1fbbd501074eee8afc57`), `research_findings_list_v1`, `research_findings_v1`.
- אינן קיימות: `community_group_source_arrivals_v1`, `community_like_anchor_v1`, `community_anchor_merge_v1`, `community_writer_activity_v1`, `community_new_message_count_v1`, `rc_place_comment_guard_v1` ו־`community_place_public_v1`.
- כל הקוראים בצד הלקוח יורדים בחן כשהפונקציה חסרה (PGRST202 = רשימה ריקה). נבדק ב־`rpc-deploy-order-contract` ובבדיקות הירידה החלקה.

## חמשת הצעדים, בסדר ההחלה
| # | קובץ החלה | SHA-256 החלה | קובץ נסיגה | SHA-256 נסיגה | מה נוסף | תלות |
|---|---|---|---|---|---|---|
| 1 | `supabase/proposed/20261219000000_community_group_source_arrivals_v1_PROPOSAL.sql` | `cc254eb5f59b29b433508cd7e0e7c94424e36fedef04a6e64d156d8a49aa9dae` | `supabase/proposed/ROLLBACK_20261219000000_community_group_source_arrivals_v1.sql` | `7fc8f8b35cac12aded8f6b29435e2635bf3dd76c0d7acf38ae05115988da9a28` | `community_group_source_arrivals_v1`: הודעות מוכחות של קבוצות המקור לקהילה בלבד, טקסט בלבד, `world_feed=false` | `world_group_source_arrivals_v2` החי |
| 2 | `supabase/proposed/20261219000200_community_like_anchor_v1_PROPOSAL.sql` | `1a9337a61efa70399e3c523b79d4d47d5f685ac93943d223338d37476015852b` | `supabase/proposed/ROLLBACK_20261219000200_community_like_anchor_v1.sql` | `6a4a9fe33dcbffe150107d203389aeee925ac5a472128b902cf295886950414f` | `community_like_anchor_v1`, `community_anchor_merge_v1` | צעד 1 |
| 3 | `supabase/proposed/20261222000000_community_mail_reader_speed_PROPOSAL.sql` | `24eff907a58b36903a35f3d9b84baea59d0d9a26df112fb57eb1d27a36042a83` | `supabase/proposed/ROLLBACK_20261222000000_community_mail_reader_speed.sql` | `e1a9ec4df17a86422ed419fc6a9b4cc10e5477d0dbe8321a6938670018bd6032` | קורא המכתבים המהיר (`community_mail_admitted_v1`, החלפת `community_mail_arrivals_v1`) | המכתבים החי |
| 4 | `supabase/proposed/20261223000000_community_writer_activity_v1_PROPOSAL.sql` | `53a49c00891f4d4de408286a679f951cbcf80547fc776eaece31995311defb60` | `supabase/proposed/ROLLBACK_20261223000000_community_writer_activity_v1.sql` | `ecf940bf2091ce7768b1705214a966f682c97c3759142b03f893587c52f8ae63` | `community_writer_activity_v1`, `community_new_message_count_v1` | אין |
| 5 | `supabase/proposed/one-comment-places-337-20261224/01-place-comment-guard.sql` | `7d02eb717ec0557d9caf84aa392034c4b51cece3ffd78687845f3377fa4cccfa` | `supabase/proposed/one-comment-places-337-20261224/01-place-comment-guard.rollback.sql` | `d3a26cecd7308743ffcce77b6768842679aaeda88a6750e746cd0254fce7d343` | `community_place_public_v1`, `rc_place_comment_guard_v1` וטריגר `trg_01_rc_place_guard_v1` על `research_contributions` (משנה כתיבה לשרת) | נפרד מהקודמים |

הגיבובים מלאים ומחושבים מהקבצים בראש `7d1017c6c`. אם הקבצים ישתנו (למשל במיזוג #1811 לא צפוי, אך אפשרי), יש לחשב מחדש: כל גרסה אחרת מחייבת בדיקה ואישור חדשים.

## בדיקות שהורצו על הראש
- `COMMUNITY_PACKAGE_337_ISOLATED_TEST.sql` על אשכול ריק פרטי (סוקט פרטי, נתונים סינתטיים): `ALL CHECKS PASSED`, כולל נסיגה בסדר הפוך. מקומית על PostgreSQL 16; ה־CI משתמש ב־17 (`community-sql-realpg`).
- `one-comment-places-337-20261224/verify-realpg.sh`: `passed=24 failed=0`.
- שערי ה־CI של #1812 על אותו ראש: כולם ירוקים.
- לא הורצה בדיקה מול מסד חי. אין כתיבה למסד בחבילה זו.

## פרטיות ובטיחות (לבדיקה לפני אישור)
- צעד 1 מסתיר שם כותב לא מאומת. **נמצא ב־24.12.2026 שאין בנתונים שם תצוגה לכותב כזה:** בטבלת ההוכחה קיים רק `sender_jid`, מזהה מבוסס מספר טלפון שלא יוצג לעולם, והטקסט אינו כולל שם. לכן בחירת "להציג את השם כפי שמופיע בקבוצה" אינה ניתנת למימוש מהנתונים הקיימים. שמות שולח קיימים רק בלוגי הבוט (`wa_bot_log.sender_name` ועוד), שלא סומנו ציבוריים. חיבור שלהם מחייב החלטה נפרדת ובדיקת פרטיות. עד אז: ״כותב בקבוצה · זהות לא מאומתת״.
- צעד 1 מחליף קישורים, דוא״ל ומספרי טלפון, מדלג על כרטיסי איש קשר וקישורי הזמנה, ומוציא כותב עם פרופיל פרטי, נעול, לא פעיל או ממוזג.
- צעד 5 שומר כתיבה לתגובות במקומות לחשבון רשום בלבד, בכישלון סגור, ואינו נוגע בצ׳אט הקלאסי.

## מה לאשר, בניסוח מדויק, כשתרצה להחיל
"מאשר להחיל במסד `linswmnnkjxvweumprav` את הקובץ <שם> בגיבוב <SHA-256 מלא>, עם הנסיגה <שם> בגיבוב <SHA-256 מלא>, לפי החבילה הזו" — צעד אחד בכל אישור, או "צעדים 1–2" במפורש. אין אישור כולל.

## מה לא כלול
קישורי תשובה של WhatsApp (קורא נוסף, 18א), מדיה של כותבים נוספים, חיבור זרם המציאות, הכלל הסופי לפרסום אוטומטי של גימטריות (בבעלות סשן העולם; ההחלטה: מסלול קנדרו ולוי בלבד).
