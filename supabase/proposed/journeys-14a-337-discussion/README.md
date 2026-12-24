# דיון של מסע שהוסתר יורד מהתצוגה הציבורית — הצעה, לא הוחלה

**סטטוס:** הצעה בלבד. ההחלה בהחלטת ZURIEL. לפי הכרעת מנהל השחרורים (24.12.2026) היא עוברת יחד עם אימות השרת של חדר התגובות האחד של סשן הקהילה (`COMMUNITY_ONE_COMMENTS_337_20261224`). מוחלת אחרי 14א.

## מה היא עושה

- **תגובה על מסע** היא הודעת קהילה רגילה ב־`research_contributions`, עם `target_type = 'journey'` ו־`target_id` בצורה `<slug>` או `<slug>#<station_key>`. הצורה מוגדרת ב־`src/lib/journeys2029/journeyComments2029.js`.
- **`fn_journey_discussion_open_v1(target_id)`** בודקת אם המסע ציבורי, באותם תנאים של הדף הציבורי (`fn_research_path_public_v1`): המסעות פתוחים, יש גרסה ציבורית, המסע לא נעצר, והוא עדיין עובר את בדיקת הפרסום. היא לא חושפת דבר מעבר למה שהדף הציבורי כבר חושף.
- **מדיניות `rc_public_read`:** הטקסט החי נשאר כמו שהוא, ונוסף לו תנאי שחל על יעד `journey` בלבד:
  - מסע שהוסתר, נעצר או ננעל: אורח וחבר אחר לא רואים את הדיון שלו, וגם בעל המסע לא.
  - כותב התגובה ממשיך לראות את התגובה שלו, ומנהלים רואים הכול דרך המדיניות הקיימת.
- **שום רשומה לא נמחקת ולא משתנה.** כשהמסע מתפרסם שוב, הדיון חוזר.
- **תחנה שהוסרה:** הדיון עליה נשמר. הקורא מציג אותו בלי קישור (בצד הלקוח).

## מה ההצעה לא מכסה: קוראים שרצים כבעליהם

פונקציות שמוגדרות `security definer` עוקפות את המדיניות. כל אחת מהן שיכולה להחזיר תגובה על מסע לציבור צריכה להוסיף את אותו תנאי, בשינוי של סשן הקהילה עצמו ולא כאן:

```sql
and (c.target_type is distinct from 'journey' or public.fn_journey_discussion_open_v1(c.target_id))
```

הרשימה נקראה ב־24.12.2026 (בשאילתת קריאה בלבד): פונקציות `security definer` שנוגעות ב־`research_contributions` ושמותרות להרצה ל־`anon`. לא כולן מחזירות תגובות, וכל אחת נבדקת בנפרד:

`community_feed_page`, `community_like_accounts_v1`, `community_like_summaries_v1`, `community_message_context`, `community_replies_page`, `community_reply_counts`, `community_search`, `community_search_facts`, `community_stream_projection`, `community_thread_updates`, `community_tree_hints_by_number`, `community_tree_hints_list`, `contributors_feed`, `discovery_center_feed_v1`, `discovery_center_stats_v1`, `fn_entity_strength`, `fn_raziel_community_intel_scoped`, `forum_feed_contributions`, `people_public_rows_v1`, `person_public_profile_v1`, `post_conversation_projection`, `researcher_reputation`, `researcher_stats`, `site_counts`, `top_collective`, `writer_gematria_findings`, `writer_public_contributions_page_v1`, `writer_public_material_v1`, `writer_whatsapp_messages`.

## קבצים ובדיקה

- `01-journey-discussion.sql` — ההצעה.
- `01-rollback.sql` — מחזיר את טקסט המדיניות החי ומסיר את הפונקציה.
- `test/journeys-discussion-db-337.test.mjs` — רץ ב־PostgreSQL מקומי וחד־פעמי, מעל 14א ושער התחנות:
  - מסע ציבורי: הדיון גלוי, כולל דיון על תחנה שהוסרה.
  - מסע שהוסתר: אורח וחבר אחר לא רואים את הדיון, והכותב כן.
  - מספר הרשומות לא השתנה.
  - פרסום מחדש מחזיר את הדיון, ונעילת המסעות סוגרת אותו.
  - החזרה לאחור משחזרת את הטקסט החי.

  להרצה: `unshare -U --map-user=1000 --map-group=1000 node --test test/journeys-discussion-db-337.test.mjs`
