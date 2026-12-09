# D14–D16 — פעילות הקהילה ומעברי מספרים כספירות בלבד (הצעה, לא הוחלה) · 337, 9.12.2026

**מצב:** DOCUMENTED + נבדק בבלוק שנגלל לאחור בייצור. לא הוחל. החלה דורשת אישור מפורש לפעולה ולגיבוב המדויק (CLAUDE.md §0.4).

## מקור הודעות הקהילה הקנוני
`public.research_contributions` עם `origin in ('openweb','community_2029')`. ההוכחה: `community_reply_counts` (החי) סופרת תגובות ממנה בלבד, והממשק `/community` נשען עליה. הטבלאות האחרות אינן המקור: `chat_messages` ריקה (0 שורות), `comments` (תגובות פוסט), `community_guest_posts` (42 שורות, הפונקציה `add_guest_community_message` החיה זורקת `community_account_required`), `direct_messages` ו־`lab_messages` אינן קהילה ציבורית.

## מה ההצעה מוסיפה
תשעה מפתחות למטען של `admin_realtime_now` (הרחבה של הקיים, בלי פונקציה או טבלה חדשה; כל מפתחות v3 נשמרים; מפתח המטמון עובר ל־v4):
- `community_visitors` — מבקרים מובחנים ב־`/community*` בחלון, מאותו סיווג של D13.
- `community_messages_total`, `community_messages_last_hour` — מספר שורות מאושרות, לא נמחקות ולא מוסתרות.
- D14, מהאירועים הקיימים בלבד: `number_link_opens`/`number_link_visitors` (`number_link_open`, משטח `nav_2029`: לחיצה על קישור `/number/` מכל משטח), `post_number_opens`/`post_number_visitors` (`post_number_open`, משטח `entry_2029`: אותו קישור מגוף פוסט), `panel_opens`/`panel_visitors` (`panel_open`, משטח `nav_2029`: חלונית ניווט).

פרטיות (ZURIEL, 8.12.2026): לא נבחרת ולא מוחזרת עמודת גוף, כותרת, כותב או הורה; אין ספירה לפי משתמש; הפונקציה נשארת למנהל בלבד.

## ראיות (9.12.2026, קריאה/גלגול לאחור)
הרצת הגרסה המוצעת (עם מפתחות D14, 18 מפתחות במטען) כמנהל בבלוק שנגלל לאחור: 1.3–1.6 שניות ללא מטמון; מפתחות המטען הצפויים; `source=events_canonical_v1`; `community_messages_total` 25,786 (חי: 25,590 openweb + 196 community_2029 מאושרות); `community_messages_last_hour` 1; `community_visitors` 0 בחלון של חמש דקות (בדיקה בשעת לילה). md5 החי אחרי הבדיקה נשאר `f39fa6b96c036cb03b99e21fbb056835` (שום דבר לא נכתב).

## קבצים
| קובץ | sha256 |
|---|---|
| `presence_community_d15.apply.sql` | `c32696947f197ad207f12982886c84c89fa7af3a32d2bc77c123ec571e833096` |
| `presence_community_d15.rollback.sql` | `bcc6306181ef18e3862483f0ac709282a56799749b9fca0ea7ca4d5c40d61183` |

ההחלה מוגנת ב־md5 (`f39fa6b9…`) של הגדרת D13 החיה; החזרה משחזרת את הגדרת D13.

## D14 — על האירועים הקיימים, בלי מנגנון חדש (עודכן לפי רשומת היומן `677611e3`)
נבדקו 14 ימים בטבלת `events` (לא בוטים): `number_link_open` (`nav_2029`) 111 אירועים ב־68 סשנים מ־2.12; `post_number_open` (`entry_2029`) 27 אירועים ב־16 סשנים מ־3.12; `panel_open` (`nav_2029`) 841 ב־387 סשנים מ־27.11. מפתחות המטען: `from_surface`/`target_surface`/`entry_surface`/`panel`: אסימונים בלבד, בלי ערך מספרי ובלי טקסט.
- **מעבר בין מספרים וכניסה למספר מפוסט:** נמדדים כבר. ההצעה רק מציגה אותם ללוח המנהל (ספירות בחלון).
- **חיפוש, בחירה ושמירה בדף מספר:** נמדדים כ־`activity_2029` (7 ימים: 225 חיפושים ב־38 סשנים, 78 בחירות ב־29 סשנים) וכבר נספרים ב־`in_page_active`.
- **`panel_open` הוא חלונית ניווט, לא חלונית מחקר בדף מספר**; בתצוגה היא מסומנת כך.
- **פער שנשאר ולא נסגר כאן:** אין אירוע לפתיחת חלונית בתוך דף מספר ולכן אי אפשר להוכיח מסע מספר→חלונית→מספר אחר→דף מלא. סגירתו דורשת `section` חדש ב־`admin_2029_analytics` ושינוי בדף מספר (חוק המהירות). לא נוצר: ללא מנגנון כפול וללא החלטה נפרדת.

## תצוגה בלוח הניהול
`src/lib/admin2029/presenceExtras2029.js` ו־`AdminGateAnalytics2029.jsx` (בלוח `/2029/control`, שער האנליטיקס, בלוק "באתר עכשיו") מציגים ששת הערכים בשורה אחת. מפתח שאינו במטען מוצג "—" ולא כאפס (עד שה־SQL יוחל מוצגים "—"). בדיקה: `test/admin-presence-extras-2029.test.mjs`.

## D16 — נוסחת הנוכחות כמדד קבוע
D13 הוחל ונצפה (9.12.2026: `admin_realtime_now` 1.3 ש׳ ו־`admin_live_visitors` 1.3 ש׳ ללא מטמון; מפתחות המטען קיימים; `source=events_canonical_v1`). הנוסחה (`events_canonical_v1`: `events`, `is_bot=false`, `_measurement_verified='2'`, בלי `performance`/`arrival`, בלי סשן מסווג `bot`) נקבעת בזאת כנוסחה הקבועה למדדי הנוכחות בזמן אמת מ־9.12.2026. שינוי בה יירשם בגרסה חדשה ובמסמך המדידה (`docs/reviews/measurement-period-337-20261209/`).
