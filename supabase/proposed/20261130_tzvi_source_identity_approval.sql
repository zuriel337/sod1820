-- תבנית לחבילת אישור פרטית. הקובץ אינו מיגרציה.
-- מריצים בתוך עסקה עם שלוש טבלאות זמניות: tzvi_sources(id, pre_sha),
-- tzvi_findings(id, source_id, pre_sha), tzvi_action(action).
SET LOCAL TIME ZONE 'UTC';
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';

-- מונע שינוי ברשימת התלויות או בראיית השולח בין הבדיקה לכתיבה.
LOCK TABLE public.channel_updates, public.research_objects, public.wa_msg_ext,
  public.channel_ingest_sources, public.contributors, public.wa_account_links
  IN SHARE ROW EXCLUSIVE MODE;

DO $$
DECLARE
  action text := (SELECT a.action FROM pg_temp.tzvi_action a);
  author_id constant uuid := 'c66f0464-0928-490e-be9b-66d8a87e7fc8';
  expected_id uuid := CASE WHEN action = 'restore' THEN author_id END;
  destination_id uuid := CASE WHEN action = 'apply' THEN author_id END;
  changed integer;
BEGIN
  IF action IS NULL OR action NOT IN ('check', 'apply', 'restore')
    OR (SELECT count(*) FROM pg_temp.tzvi_sources) <> 11
    OR (SELECT count(*) FROM pg_temp.tzvi_findings) <> 52 THEN
    RAISE EXCEPTION 'רשימת האישור חייבת להכיל 11 מקורות ו־52 ממצאים';
  END IF;

  IF (SELECT count(*) FROM pg_temp.tzvi_sources s JOIN public.channel_updates c USING (id)
      WHERE c.contributor_id IS NOT DISTINCT FROM expected_id
        AND c.status = 'private' AND c.group_source_intake_public IS FALSE
        AND encode(sha256(convert_to((to_jsonb(c) || '{"contributor_id":null}'::jsonb)::text, 'UTF8')), 'hex') = s.pre_sha
  ) <> 11 THEN
    RAISE EXCEPTION 'נתוני המקור השתנו מאז הבדיקה';
  END IF;

  IF action <> 'restore' AND (
    WITH evidence AS (
      SELECT c.id, public.fn_wa_phone_digits(e.phone) AS sender
      FROM pg_temp.tzvi_sources t JOIN public.channel_updates c USING (id)
      JOIN public.wa_msg_ext e ON e.msg_id = c.ext_msg_id AND e.ts = c.created_at
      WHERE (SELECT count(*) FROM public.wa_msg_ext x WHERE x.msg_id = c.ext_msg_id) = 1
        AND EXISTS (SELECT 1 FROM public.channel_ingest_sources x WHERE x.channel = c.channel AND x.chat_id = e.group_id)
    )
    SELECT count(*) FROM evidence a WHERE a.sender IS NOT NULL AND ARRAY(
      SELECT c.id FROM public.contributors c WHERE public.fn_wa_phone_digits(c.phone) = a.sender
      UNION
      SELECT c.id FROM public.wa_account_links w JOIN public.contributors c ON w.user_id = c.user_id
      WHERE w.verified_at IS NOT NULL AND public.fn_wa_phone_digits(w.phone) = a.sender
    ) = ARRAY[author_id]
  ) <> 11 THEN
    RAISE EXCEPTION 'ראיית השולח חסרה או אינה חד־משמעית';
  END IF;

  IF (SELECT count(*) FROM public.research_objects r JOIN pg_temp.tzvi_sources s
        ON split_part(r.source_ref, '#', 1) = 'channel_updates:' || s.id::text) <> 52
    OR (SELECT count(*) FROM pg_temp.tzvi_findings f JOIN public.research_objects r USING (id)
        JOIN pg_temp.tzvi_sources s ON s.id = f.source_id
        WHERE split_part(r.source_ref, '#', 1) = 'channel_updates:' || s.id::text
          AND r.privacy_scope = 'private' AND r.status = 'candidate'
          AND encode(sha256(convert_to(to_jsonb(r)::text, 'UTF8')), 'hex') = f.pre_sha
    ) <> 52 THEN
    RAISE EXCEPTION 'רשימת הממצאים התלויים או תוכנם השתנו';
  END IF;

  IF action = 'check' THEN RETURN; END IF;

  UPDATE public.channel_updates c SET contributor_id = destination_id
  FROM pg_temp.tzvi_sources s WHERE s.id = c.id AND c.contributor_id IS NOT DISTINCT FROM expected_id;
  GET DIAGNOSTICS changed = ROW_COUNT;
  IF changed <> 11 THEN RAISE EXCEPTION 'מספר הרשומות שהשתנו: %', changed; END IF;

  IF (SELECT count(*) FROM pg_temp.tzvi_sources s JOIN public.channel_updates c USING (id)
      WHERE c.contributor_id IS NOT DISTINCT FROM destination_id
        AND encode(sha256(convert_to((to_jsonb(c) || '{"contributor_id":null}'::jsonb)::text, 'UTF8')), 'hex') = s.pre_sha
    ) <> 11 OR (
      SELECT count(*) FROM pg_temp.tzvi_findings f
      JOIN public.research_objects r USING (id)
      JOIN public.world_contributor_research_v1 v USING (id)
      WHERE v.source_contributor_id IS NOT DISTINCT FROM destination_id
        AND v.privacy_scope = 'private'
        AND encode(sha256(convert_to(to_jsonb(r)::text, 'UTF8')), 'hex') = f.pre_sha
    ) <> 52 THEN
    RAISE EXCEPTION 'אימות לאחר העדכון נכשל';
  END IF;
END $$;

SELECT action, 11 AS sources_checked, 52 AS findings_checked,
  CASE WHEN action = 'check' THEN 0 ELSE 11 END AS source_rows_changed,
  0 AS finding_rows_changed
FROM pg_temp.tzvi_action;
