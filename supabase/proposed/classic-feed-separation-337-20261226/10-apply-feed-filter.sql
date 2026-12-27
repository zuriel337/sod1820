-- 337 · הפרדת ההזנה של צ׳אט הקהילה הוותיק מתגובות המקומות (הצעה בלבד, לא הוחל). ZURIEL, 26.12.2026.
-- מה משתנה: community_feed_page (ומעליה community_feed_page_v2, שעוטפת אותה) מפסיקה להחזיר שורשים שנכתבו במקום באתר
-- (number, post, topic, book, journey) מכוח הכתיבה שאחרי 26.12.2026. מה לא משתנה: כל שורה במסד, כללי הפרסום של הצ׳אט, שרשורים, תשובות,
-- לייקים, קישורי שרשור (נפתחים לפי מזהה ישירות מהטבלה), והשורשים הקיימים של מקומות שנכתבו לפני החיתוך: ההיסטוריה של הצ׳אט הוותיק נשארת בו.
-- ההגנה: הפונקציה נוכחית רק אם הגיבוב שלה שווה לערך שנקרא בחי (35ea7ff4…), ושתי נקודות ההחלפה קיימות בדיוק פעמיים. אחרת לא משתנה כלום.
-- ההרצה הכל־או־כלום (הוראה אחת). חזרה: 11-rollback-feed-filter.sql.
do $do$
declare
  v_def text; v_new text;
  v_before constant text := '35ea7ff4ff0adde585094cff0c92a881';
  v_after  constant text := 'c0d5fc0564aee2f00ad6e7dc46462160';
  v_old constant text := $q$r.origin in ('openweb','community_2029')$q$;
  v_add constant text := $q$ and (coalesce(r.target_type, '') not in ('number', 'post', 'topic', 'book', 'journey') or r.created_at < timestamptz '2026-12-26 00:00:00+00')$q$;
begin
  select pg_get_functiondef('public.community_feed_page(integer,integer,text)'::regprocedure) into strict v_def;
  if md5(v_def) = v_after then raise exception 'already applied: community_feed_page is already the filtered version'; end if;
  if md5(v_def) <> v_before then raise exception 'community_feed_page changed since it was read (md5 %), nothing was changed', md5(v_def); end if;
  if (length(v_def) - length(replace(v_def, v_old, ''))) / length(v_old) <> 2 then raise exception 'anchor not found exactly twice, nothing was changed'; end if;
  v_new := replace(v_def, v_old, v_old || v_add);
  execute v_new;
  if md5(pg_get_functiondef('public.community_feed_page(integer,integer,text)'::regprocedure)) <> v_after then
    raise exception 'the stored definition does not match the expected result, nothing was changed';
  end if;
end
$do$;
