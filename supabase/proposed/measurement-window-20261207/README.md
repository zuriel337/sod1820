# חלון המדידה של #1621 · גבול שרת חדש 2026-12-07T00:00:00Z (7.12 02:00 בישראל) · הצעה לאישור, לא הוחל

מצב (נקרא בקריאה בלבד 6.12 03:39Z): **לא הוחל דבר.** החלון הקודם (6.12 02:00 בישראל, חבילה `measurement-window-20261206` בענף `claude/sod1820-release-closure-1ztqxo` @24202f4514) עבר בלי החלה: אין אישור SQL ואין מפעיל. החבילה ההיא נשמרת כהיסטוריה ואינה משתנה; אין להחיל אותה (החיתוך שלה כבר בעבר ו־`PROPOSAL.sql` דוחה חיתוך שאינו עתידי).

גבול הלקוח `ENGAGEMENT_CUTOVER_MS` = 2026-12-03T00:00:00Z נשמר (ללא שינוי); תקופת המעבר מתארכת ל־3.12–7.12 (4 ימים); אין מילוי היסטוריה. גבול השרת החדש טעון **אישור חדש** (אישור 4.12 היה לגבול 6.12 בלבד, ואינו מורחב). חוק v14 פעיל ואינו מוחל שוב.

## מה מאשרים (פעולה מדויקת)
- מניפסט `docs/reviews/measurement-closure-20261127/RELEASE-337.sha256`, גיבוב `d60c2142be23c2b214c914925b979e97c8b82db1d241899178e55de2dd86cf05` (זהה לזה שנבדק 5.12; נבדק שוב 6.12 על main 3ba930e6a1).
- 7 מטעני החלה לפי הסדר בטבלה, כפי שמופיעים ב־`PAYLOADS.sha256` (גיבוב הקובץ `dc1effc073d39ca21f874bbc518c886f7c7de2709e1422b5acda669a30cd5e5f`), `cutover = 2026-12-07T00:00:00Z`.
- הבנייה: `node build-payloads.mjs --cutover 2026-12-07T00:00:00Z`. לעומת חבילת 6.12 **שני קבצים בלבד שונים, ורק בשורת הליטרל של החיתוך**: מטען 01 (apply) ומטען 02 (apply). כל שאר המטענים וכל מטעני החזרה זהים בייט־בייט (גיבוביהם זהים).
- מטעני חזרה (rollback) לכל שלב: **באישור נפרד לכל הפעלה**, לא נכללים באישור ההחלה.

| # | מטען | מה משתנה |
|---|---|---|
| 1 | page-views-v6 PROPOSAL | 3 עמודות ב־traffic_daily, `fn_human_entrances` מוחלפת (כולל `DROP FUNCTION`: בקשת האישור של שרת Supabase) |
| 2 | 02-classifier-activity-proof | `fn_ti_clean_classification` |
| 3 | 03-floors-by-visitor | |
| 4 | open-activity PROPOSAL | `fn_ti_open_activity2029` |
| 5 | domain-actions PROPOSAL | `fn_ti_domain_actions2029` |
| 6 | READING-FLOW-PRODUCER | `fn_ti_reading_flow_2029` |
| 7 | 06-reliability-watch-support-reports | רק אחרי אימות מול #1528 שגרסת גלאי אחת כלולה |

## תנאי קדם (נקראו 6.12 03:39Z; יבדקו שוב בפתיחת החלון, ו־`PROPOSAL.sql` בודק בעצמו בתוך הטרנזקציה)
- גיבובי md5 (8 תווים) חיים: `fn_human_entrances` dc60e1bc · `refresh_traffic_daily` 028a4b1d · `fn_ti_clean_classification` cf9bb5f3 · `ingest_event` 7abbb423 · `link_identity` 6395434d · `track_visit` bbd68eb8: זהים לקריאה של 5.12 20:15Z.
- `traffic_daily` בלי עמודות v6 (day, entrances, engaged, bounces, views, visitors, searches, bots, updated_at, suspected); אין `fn_ti_open_activity2029`, `fn_ti_domain_actions2029`, `fn_ti_reading_flow_2029`.
- cron `traffic-daily-refresh` (25 * * * *) פעיל; ריצה אחרונה הצליחה 03:25Z.

## לוח זמנים וכלל עצירה (שעות UTC; ישראל = UTC+2)
- פתיחת חלון: **6.12 23:15Z (7.12 01:15 בישראל)**; התחלה מאוחרת ביותר של מטען 1: **23:40Z**.
- אם מטען 1 לא הושלם עד **23:50Z** (למשל בקשת האישור של Supabase לא נענתה תוך 230 שניות): עוצרים. **אין החלה מאוחרת כאילו החלון עבר**; הגבול נדחה ל־`2026-12-08T00:00:00Z` (בנייה מחדש עם `--cutover` וגיבובים חדשים), באישור חדש ונפרד.
- אם האישור לא מתקבל עד 23:15Z של 6.12, החבילה הזו פגה ויש לבנות מחדש לגבול הבא.
- אחרי החלה: רענון cron 00:25Z; משווים בקריאה בלבד ל־`fn_human_entrances('2026-12-05','2026-12-06')`; ספירות קבלה לפי זמן שרת (HANDOVER "קבלה לפי זמן שרת").

## מפעיל חי ונתיב האישור
בקשת האישור של שרת Supabase על `DROP FUNCTION fn_human_entrances` פגה ב־2.12 אחרי 230 שניות. נדרש: ZURIEL (או מפעיל מורשה) נוכח בשיחה מ־23:15Z עד סיום החלון ועונה מיד. אין עקיפה של הבקשה, והסוכן אינו מפעיל את המטענים בלי אישור מפורש להחלה ולגיבוב לעיל.

## נוסח אישור מוצע
"מאשר החלת חבילת measurement-window-20261207 (7 מטעני החלה לפי PAYLOADS.sha256 dc1effc073d39ca21f874bbc518c886f7c7de2709e1422b5acda669a30cd5e5f, חיתוך 2026-12-07T00:00:00Z) בחלון 6.12 23:15Z–23:50Z, ללא rollback; rollback באישור נפרד."
