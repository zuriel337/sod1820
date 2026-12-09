# D15 — פעילות הקהילה כספירות בלבד (הצעה, לא הוחלה) · 337, 9.12.2026

**מצב:** DOCUMENTED + נבדק בבלוק שנגלל לאחור בייצור. לא הוחל. החלה דורשת אישור מפורש לפעולה ולגיבוב המדויק (CLAUDE.md §0.4).

## מקור הודעות הקהילה הקנוני
`public.research_contributions` עם `origin in ('openweb','community_2029')`. ההוכחה: `community_reply_counts` (החי) סופרת תגובות ממנה בלבד, והממשק `/community` נשען עליה. הטבלאות האחרות אינן המקור: `chat_messages` ריקה (0 שורות), `comments` (תגובות פוסט), `community_guest_posts` (42 שורות, הפונקציה `add_guest_community_message` החיה זורקת `community_account_required`), `direct_messages` ו־`lab_messages` אינן קהילה ציבורית.

## מה ההצעה מוסיפה
שלושה מפתחות למטען של `admin_realtime_now` (הרחבה של הקיים, בלי פונקציה או טבלה חדשה; כל מפתחות v3 נשמרים; מפתח המטמון עובר ל־v4):
- `community_visitors` — מבקרים מובחנים ב־`/community*` בחלון, מאותו סיווג של D13.
- `community_messages_total`, `community_messages_last_hour` — מספר שורות מאושרות, לא נמחקות ולא מוסתרות.

פרטיות (ZURIEL, 8.12.2026): לא נבחרת ולא מוחזרת עמודת גוף, כותרת, כותב או הורה; אין ספירה לפי משתמש; הפונקציה נשארת למנהל בלבד.

## ראיות (9.12.2026, קריאה/גלגול לאחור)
הרצת הגרסה המוצעת כמנהל בבלוק שנגלל לאחור: 1.6 שניות ללא מטמון; מפתחות המטען הצפויים; `source=events_canonical_v1`; `community_messages_total` 25,786 (חי: 25,590 openweb + 196 community_2029 מאושרות); `community_messages_last_hour` 1; `community_visitors` 0 בחלון של חמש דקות (בדיקה בשעת לילה). md5 החי אחרי הבדיקה נשאר `f39fa6b96c036cb03b99e21fbb056835` (שום דבר לא נכתב).

## קבצים
| קובץ | sha256 |
|---|---|
| `presence_community_d15.apply.sql` | `624d41f6b5ba7de159ef3b872c346736a7019928080138b7b807c256e52e76f3` |
| `presence_community_d15.rollback.sql` | `bcc6306181ef18e3862483f0ac709282a56799749b9fca0ea7ca4d5c40d61183` |

ההחלה מוגנת ב־md5 (`f39fa6b9…`) של הגדרת D13 החיה; החזרה משחזרת את הגדרת D13.

## D14 — ממצא (לא נבנה, ולמה)
- **כבר נמדד:** חיפוש, בחירה ושמירה בדף מספר נקלטים כ־`activity_2029` (7 ימים: 225 חיפושים ב־38 סשנים, 78 בחירות ב־29 סשנים, שתי שמירות) וכבר נספרים ב־`in_page_active` של D13. מעבר ממספר למספר הוא מעבר נתיב: צפיית דף חדשה ושטיפת engagement לפי הנתיב.
- **לא נמדד:** פתיחת חלונות (modal) בדף מספר: אין אירוע.
- **למה לא נבנה בלי החלטה:** אירוע חדש דורש (1) ערך `section` חדש ברשימת `SECTIONS` בלקוח ובפונקציית `admin_2029_analytics` (37 KB, שינוי SQL במנהל), ו־(2) שינוי בדף מספר שהוא חלק מקוד טעון, תחת חוק המהירות (בלי ייבוא סטטי חדש במסגרת). אין צורך בשינוי `ingest_event`: `activity_2029` מקבל כבר `view` עם `section` כטוקן. הצעה לשלב נפרד, באישור: אירוע `view` עם `section=number_modal` בלי ערך מספרי וללא טקסט.

## D16 — נוסחת הנוכחות כמדד קבוע
D13 הוחל ונצפה (9.12.2026: `admin_realtime_now` 1.3 ש׳ ו־`admin_live_visitors` 1.3 ש׳ ללא מטמון; מפתחות המטען קיימים; `source=events_canonical_v1`). הנוסחה (`events_canonical_v1`: `events`, `is_bot=false`, `_measurement_verified='2'`, בלי `performance`/`arrival`, בלי סשן מסווג `bot`) נקבעת בזאת כנוסחה הקבועה למדדי הנוכחות בזמן אמת מ־9.12.2026. שינוי בה יירשם בגרסה חדשה ובמסמך המדידה (`docs/reviews/measurement-period-337-20261209/`).
