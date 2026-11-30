-- הרצת ביקורת בלבד. הקלט הוא רשימת מזהים ומצב קודם שנבדקו בקבלה.
-- הסביבה המבודדת מספקת את אותן טבלאות מקור ואת מנרמל השולח הקיים.
BEGIN;
SET LOCAL TIME ZONE 'UTC';

DO $$
DECLARE
  v_count integer;
  v_author constant uuid := 'c66f0464-0928-490e-be9b-66d8a87e7fc8';
BEGIN
  IF current_database() <> 'tzvi337_rehearsal' THEN
    RAISE EXCEPTION 'ההרצה מוגבלת למסד הבדיקה המבודד';
  END IF;
  IF (SELECT count(*) FROM pg_temp.tzvi_repair_targets) <> 11 THEN
    RAISE EXCEPTION 'מקבץ הקבלה חייב להכיל בדיוק 11 מזהים';
  END IF;

  LOCK TABLE public.channel_updates, public.wa_msg_ext, public.channel_ingest_sources,
    public.contributors, public.wa_account_links IN SHARE ROW EXCLUSIVE MODE;

  WITH evidence AS (
    SELECT c.id, public.fn_wa_phone_digits(e.phone) AS sender
    FROM pg_temp.tzvi_repair_targets t
    JOIN public.channel_updates c USING (id)
    JOIN public.wa_msg_ext e ON e.msg_id = c.ext_msg_id AND e.ts = c.created_at
    WHERE c.contributor_id IS NULL AND c.status = 'private'
      AND jsonb_build_array(c.status, c.channel, c.created_at, c.group_source_intake_public) = t.preimage
      AND (SELECT count(*) FROM public.wa_msg_ext x WHERE x.msg_id = c.ext_msg_id) = 1
      AND EXISTS (SELECT 1 FROM public.channel_ingest_sources s WHERE s.channel = c.channel AND s.chat_id = e.group_id)
  ), exact AS (
    SELECT a.id FROM evidence a WHERE a.sender IS NOT NULL AND ARRAY(
      SELECT c.id FROM public.contributors c WHERE public.fn_wa_phone_digits(c.phone) = a.sender
      UNION
      SELECT c.id FROM public.wa_account_links w JOIN public.contributors c ON w.user_id = c.user_id
      WHERE w.verified_at IS NOT NULL AND public.fn_wa_phone_digits(w.phone) = a.sender
    ) = ARRAY[v_author]
  )
  UPDATE public.channel_updates c SET contributor_id = v_author
  FROM exact e WHERE e.id = c.id AND c.contributor_id IS NULL;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 11 THEN RAISE EXCEPTION 'ראיית מקור חסרה או השתנתה. שויכו % מתוך 11', v_count; END IF;
  IF EXISTS (SELECT 1 FROM pg_temp.tzvi_repair_targets t JOIN public.channel_updates c USING (id)
    WHERE jsonb_build_array(c.status, c.channel, c.created_at, c.group_source_intake_public) <> t.preimage) THEN
    RAISE EXCEPTION 'מצב המקור השתנה בעת התיקון';
  END IF;
END $$;

SELECT count(*) AS bound_in_rehearsal
FROM pg_temp.tzvi_repair_targets t JOIN public.channel_updates c USING (id)
WHERE c.contributor_id = 'c66f0464-0928-490e-be9b-66d8a87e7fc8' AND c.status = 'private';

ROLLBACK;
