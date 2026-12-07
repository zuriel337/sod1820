# חבילת מימוש וקבלה — Push ו־WhatsApp באזור האישי (#1641 · רשומה 8c5d64f5)

מצב: **BRANCH-ONLY · לא הוחל, לא נפרס, לא נשלח דבר.** ענף `claude/sod1820-execution-release-fgeuof`. אין מנגנון מקביל: מנוע ההתראות הקנוני (`user_notifications.channels_sent`), `notification_prefs`, `push_subscriptions`, `send-push` (לא משתנה), תשתית WhatsApp הקיימת (`bot_outbox`/`wa-system-outbox`).
מקור ההצעות: ענף `ccr-ae2778d6-3y7z6w` (`personal-admin-followup-20261202/db-proposals`), הועתקו לכאן עם שינויים מתועדים; לא מוזג ענף.

## סדר ביצוע והאישורים המדויקים (כל אחד נפרד, לפי הגיבוב)
| # | פעולה | קובץ | sha256 | החזרה |
|---|---|---|---|---|
| 1 | SQL: הסכמה/ביטול הסכמה לערוצים | proposals/C1-channel-consent.sql | 309fbab5…93e9 | C1 rollback 49a9a60c… |
| 2 | SQL: שער ערוץ בשליחות (אימייל/Push/WA) | proposals/C2-email-gate.sql | 5f5d4231…3e9 | C2 rollback 7292e659… |
| 3 | SQL: ייבוא הסכמות ישנות (מונה מעודכן A=3,B=2,C=4,D=2 — D היה 1) | proposals/C2b-legacy-consent-import.sql | bb759fda…7eee | C2b rollback 2b1a1af5… |
| 4 | SQL: ראיית מנהל לערוצי חבר | proposals/AC2-admin-member-channel-evidence-v1.sql | d882e6df…42a6 | AC2 rollback 3ece0e03… |
| 5 | SQL: 4 פונקציות Push (service_role בלבד) | C3b-push-projection.sql | 252efcb6…892c | C3b rollback 245e2f29… |
| 6 | פריסת Edge חדשה `notify-member-push` | supabase/functions/notify-member-push/index.ts | fbeb5944…608cdf | מחיקת הפונקציה / ביטול cron |
| 7 | cron `notify-member-push-auto` (כל דקה) | C3c-cron-notify-member-push.sql | 2258f4f6…fa09 | `cron.unschedule` |
| 8 | (אופציונלי) פריסת `notify-reply-email` עם שער C2 | proposals/C2-notify-reply-email.proposed.index.ts | — | גרסה קודמת |
תלויות: 2 אחרי 1; 3 אחרי 1–2; 5 אחרי 2; 6 אחרי 5; 7 אחרי 6. אחרי 7 ללא הסכמה אין שליחה לאיש (0 חברים עם push בהעדפות היום).

## מה מתוקן ביחס להצעה המקורית
- C2b: סף D עודכן 1→2 לפי קריאה חיה (ה־guard המקורי היה עוצר).
- C3 (SPEC-ONLY) → C3b: הוסר ה־guard; גוף הפונקציות זהה; גוף הודעת DM לא נכנס ל־payload.
- נוסף `notify-member-push`: אימות `x-fb-admin-key == FB_ADMIN_KEY`; claim (בדיקת הסכמה + סימון פעם אחת) → שליחה רק למנויי אותו חבר → שחרור הסימון אם אף מנוי לא קיבל; מחיקת מנויים 404/410. `send-push` לא נגע.
- WhatsApp: אין SQL חדש. שליחה מותנית ב־C1/C2 (שער) וקישור `wa_account_links` (C4); ללא הסכמה אין שליחה.

## ראיות
- בדיקות: `test/notify-member-push-contract.test.mjs` 5/5 עברו מקומית (בדיקה סטטית; לא CI).
- דרי־ראן C3b ב־DB חי בטרנזקציה שבוטלה (stub לשער, אומת: 4 הפונקציות מתקמפלות, targets=0, claim על מזהה לא קיים=false). C1/C2/C2b/AC2 לא הורצו מחדש כאן; יש להם סקריפט `test-db-proposals-realpg.sh` בענף המקור.
- מצב חי: 5 מנויי push (2 חברים), 0 העדפות push, 103 הודעות WA שנשלחו, 12 קישורי WA.

## לא ידוע / לא נבדק
- אין PostgreSQL מקומי להרצת C1/C2 מקצה לקצה; סודות VAPID בפונקציות לא אומתו; אין קבלת מסירה (delivery receipt) לאף ערוץ: "נשלח" = שירות ה־Push קיבל / Green API קיבל; **מסירה למכשיר = לא ידוע** (delivered_proof נשאר null). הממשק חייב לנסח "נשלח", לא "נמסר".
- התאמת ה־UI שכבר שוחרר: לא שונה.
