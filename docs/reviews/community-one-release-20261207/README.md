# קהילה אחת — חבילת קבלה ושחרור מאוחדת (7.12.2026) — לא בקשת אישור; שום פעולה חיה לא בוצעה

בסיס: main `8a54e5a636` (= ייצור). מסירות: ae50c450, 354d73a1, c019521e, e654f46d, 671a0b06, d2dc4493, fec97d00. מועמד: ראש ענף `claude/sod1820-execution-release-fgeuof` (קומיט המועמד מצוין בדוח המסירה).

| רכיב | מקור | מצב |
|---|---|---|
| Wapito קוד המציאות | #1672 (ב-main), 01-apply הוחל, Edge v42 | probe הצליח 7.12 (200, 67 הודעות, usable 58); 02-enable ממתין |
| תיקון שליחת הודעה פרטית | #1674 (b65cde9e47) | מוזג למועמד, נקי |
| טעינה לפי דרישה S-64 | #1581 (a3365c1ded) | פורט על main בידי, פתרון קונפליקט ב-CommunityLive2029.jsx (נשמרה קריאת verifiedIds של סימן האימות; קריאת staff מותנית ב-engaged) |
| אימות חברים + הגנת קהילה v4.1 | ענף claude/community-account-trust-v2-20261206 @98140ad964 | מוזג למועמד, נקי; SQL PROPOSAL.sql (md5 מקדים חי תואם) |
| לייקים מזוהים | codex/337-chat-named-likes @c296e7d994 (הוחזרה בעלות; הענף נשמר) | מוזג למועמד, נקי; SQL PROPOSAL (md5 מקדים חי תואם); rollback חדש נבדק |
| מפת פעולות | docs/site-action-map-2029.json | רוענן במחולל הקיים |

מחוץ לחבילה: #1673, A3/A4, AABB-A (פעולת נתונים), הרחבות לייקים לאורחים/מה חם/סטטיסטיקה מאוחדת.

בדיקות שרצו (מקומי, לא CI): 87/87 בדיקות ממוקדות (action-routes, on-demand-load, verified-badge, writer-message-send, wapito-ingest, full-account-transport); `npm run build` עבר וכן שער תקציב המעטפת (eagerJsGzip 176412 מול גבול 176629, +807 מול baseline, ללא העלאת baseline). לא נבדק כאן: PostgreSQL (אין בינארי) — נשענים על ריצות הבעלים (trust: 105/105+3, likes: 19 מבודדות); CI על הראש המדויק; דפדפן חי.

סדר מוצע: Wapito enable → SQL אמון → PR/CI/מיזוג → פריסת אתר → SQL לייקים (הלקוח קודם) → אימות.
