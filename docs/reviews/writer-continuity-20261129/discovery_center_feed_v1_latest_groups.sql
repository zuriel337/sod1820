-- PROPOSED — NOT APPLIED. Requires explicit ZURIEL approval for this exact SQL (CLAUDE.md 0.4).
-- 337 · writer continuity (29.11.2026). Extends the existing discovery_center_feed_v1 (no new reader, no new store):
-- adds one key, `latest_groups`, next to the unchanged keys (`latest_discoveries` stays exactly as it was for older clients).
--
-- latest_groups:
--   * window   = the 10 newest public discoveries (the same `named` set the feed already uses: verified + published + publicly
--                eligible, credit resolved to exactly one public writer, each phrase counted once, method + value from the engine);
--   * grouping = one group per (number, writer), with the count in the window and the writer's total for that number;
--   * order    = groups whose number is an active anchor first, then the rest; inside each tier newest -> oldest by the group's
--                newest member; members newest -> oldest. Dates are the source dates. Nothing is hidden, nothing is re-dated;
--   * anchors  = the canonical registries only (ZURIEL 29.11.2026: "both together"): every number in number_anchors, and the
--                primary value and x10 values (zero_shift_values) of anchor_families whose status is approved_anchor or featured.
--                Read on the server only (number_anchors stays closed to the client). No anchor number is written in code.
--
-- Read-only preview of the new key on live data (29.11.2026): 10 discoveries -> 6 groups:
--   566 (שחר, anchor) · 1237 x2 (שחר, anchor) · 718 (סלי מור) · 1073 x4 (שחר) · 2368 (סלי מור) · 5787 (יניב לוי).
--
-- Rollback: re-run the previous definition (the body below without the `anchors`, `win`, `grp` CTEs and the `latest_groups` key).

CREATE OR REPLACE FUNCTION public.discovery_center_feed_v1()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH pubw AS (
  SELECT c.id, c.slug, c.display_name, c.kind, c.wa_names, (c.display_name = 'sod1820') AS is_site_account
  FROM public.contributors c
  WHERE c.active AND c.merged_into IS NULL AND NOT coalesce(c.locked, false) AND NOT coalesce(c.building, false)
    AND coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
), names AS (
  SELECT p.id, lower(btrim(x)) AS nm FROM pubw p, LATERAL unnest(array[p.display_name] || coalesce(p.wa_names, '{}')) x WHERE nullif(btrim(x), '') IS NOT NULL
), uq AS (
  SELECT nm, (array_agg(id))[1] AS cid FROM names GROUP BY nm HAVING count(DISTINCT id) = 1
), cand AS (   -- מקורות עם שם: מסננים לפני פונקציית הזכאות
  SELECT g.id, g.phrase, g.source, g.created_at, u.cid, p.slug AS cslug, p.display_name AS cname
  FROM public.gematria_words g
  JOIN uq u ON u.nm = lower(btrim(regexp_replace(coalesce(g.source, ''), '^contribution:', '')))
  JOIN pubw p ON p.id = u.cid
  WHERE (g.is_encrypted = false OR g.is_encrypted IS NULL) AND g.is_verified AND g.is_published
    AND nullif(btrim(g.source), '') IS NOT NULL
    AND g.source !~* '^(promoted|excel_import|entity_|emotion_|auto:|admin_curated|wp_id|wa-vip)' AND lower(btrim(g.source)) <> 'sod1820'
), named AS (   -- זהות הגילוי: ביטוי + שיטה + ערך (השיטה והערך מהמנוע דרך העזר, לא תמיד רגיל); ביטוי נספר פעם אחת (הראשון)
  SELECT c.*, mv.method_key AS method, mv.value, mv.label AS method_label
  FROM cand c CROSS JOIN LATERAL public.gematria_word_method_value_v1(c.id, NULL) mv
  WHERE public.gematria_public_word_eligible(c.id)
    AND NOT EXISTS (SELECT 1 FROM cand c2 WHERE lower(btrim(c2.phrase)) = lower(btrim(c.phrase)) AND (c2.created_at, c2.id) < (c.created_at, c.id))
), chosen AS (   -- בחירות המנהל (עד 3, כל אחת עם שיטה): אותו תנאי כמו בבחירה (D3)
  SELECT pk.ord, n.id, n.phrase, n.created_at, n.cid, n.cslug, n.cname, mv.method_key AS method, mv.value, mv.label AS method_label
  FROM public.home_featured_picks_v1() pk
  JOIN named n ON n.id = pk.word_id
  CROSS JOIN LATERAL public.gematria_word_method_value_v1(pk.word_id, pk.method) mv
  WHERE public.public_discovery_writer_v1(n.id) IS NOT DISTINCT FROM n.cid
), featured AS (
  SELECT * FROM chosen
  UNION ALL
  (SELECT 1, n.id, n.phrase, n.created_at, n.cid, n.cslug, n.cname, n.method, n.value, n.method_label FROM named n WHERE NOT EXISTS (SELECT 1 FROM chosen) ORDER BY n.created_at DESC, n.id DESC LIMIT 1)
), anchors AS (   -- מספרי העוגן הפעילים: שני המאגרים הקנוניים בלבד (צוריאל 29.11.2026), נקראים בשרת
  SELECT value::int AS v FROM public.number_anchors
  UNION SELECT primary_value FROM public.anchor_families WHERE status IN ('approved_anchor', 'featured')
  UNION SELECT unnest(zero_shift_values) FROM public.anchor_families WHERE status IN ('approved_anchor', 'featured')
), win AS (   -- חלון עשרת הגילויים האחרונים
  SELECT * FROM named ORDER BY created_at DESC, id DESC LIMIT 10
), grp AS (   -- קבוצה = מספר + כותב; עוגן קודם, ובתוך כל דרגה מהחדש לישן; אין הסתרה ואין שינוי תאריך
  SELECT w.value, w.cid, w.cslug, w.cname, max(w.created_at) AS latest_at, count(*) AS window_count,
         (SELECT count(*) FROM named n WHERE n.value = w.value AND n.cid = w.cid) AS total_count,
         EXISTS (SELECT 1 FROM anchors a WHERE a.v = w.value) AS is_anchor,
         jsonb_agg(jsonb_build_object('id', w.id, 'phrase', w.phrase, 'method', w.method, 'method_label', w.method_label,
           'value', w.value, 'created_at', w.created_at) ORDER BY w.created_at DESC, w.id DESC) AS members
  FROM win w GROUP BY w.value, w.cid, w.cslug, w.cname
), recent_rc AS (
  SELECT r.id, r.created_at, r.parent_id, r.author_name, r.author_user_id, r.title, r.body,
         coalesce(r.author_contributor_id, CASE WHEN r.author_user_id IS NULL THEN (SELECT cid FROM uq WHERE nm = lower(btrim(r.author_name))) END) AS cid
  FROM public.research_contributions r WHERE r.deleted_at IS NULL AND r.status IN ('approved', 'published') AND r.created_at > now() - interval '30 days' AND nullif(btrim(r.body), '') IS NOT NULL
), ro30 AS (
  SELECT cu.contributor_id AS cid, count(*) AS n
  FROM public.research_objects o JOIN public.channel_updates cu ON split_part(coalesce(o.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
  WHERE o.created_at > now() - interval '30 days' AND o.privacy_scope = 'public' AND o.status IN ('approved', 'canonical', 'candidate') AND coalesce(o.meta #>> '{ext,personal_scope,scope}', '') <> 'person_only'
    AND cu.contributor_id IN (SELECT id FROM pubw)
  GROUP BY cu.contributor_id
), act AS (
  SELECT cid, 'contribution' AS kind, count(*) AS n FROM recent_rc WHERE cid IN (SELECT id FROM pubw) GROUP BY cid
  UNION ALL SELECT cid, 'gematria', count(*) FROM named WHERE created_at > now() - interval '30 days' GROUP BY cid
  UNION ALL SELECT cid, 'research', n FROM ro30
), writers AS (
  SELECT a.cid, p.slug, p.display_name, p.kind AS ckind, p.is_site_account,
         sum(a.n) FILTER (WHERE a.kind = 'contribution') AS contributions, sum(a.n) FILTER (WHERE a.kind = 'gematria') AS gematria,
         sum(a.n) FILTER (WHERE a.kind = 'research') AS research, sum(a.n) AS rank_key
  FROM act a JOIN pubw p ON p.id = a.cid GROUP BY a.cid, p.slug, p.display_name, p.kind, p.is_site_account ORDER BY sum(a.n) DESC, a.cid LIMIT 8
), latest_c AS (
  SELECT r.id, r.created_at, r.cid, r.author_name, r.author_user_id, r.title, r.body
  FROM recent_rc r WHERE r.parent_id IS NULL ORDER BY r.created_at DESC, r.id DESC LIMIT 5
)
SELECT jsonb_build_object(
  'generated_at', now(),
  'featured', (SELECT to_jsonb(f) FROM (SELECT id, phrase, method, method_label, value, created_at, cname AS credit_name, cslug AS credit_slug FROM featured ORDER BY ord LIMIT 1) f),
  'featured_with', coalesce((SELECT jsonb_agg(to_jsonb(f) ORDER BY f.ord) FROM (SELECT ord, id, phrase, method, method_label, value, created_at, cname AS credit_name, cslug AS credit_slug FROM featured ORDER BY ord OFFSET 1) f), '[]'::jsonb),
  'latest_discoveries', coalesce((SELECT jsonb_agg(to_jsonb(d)) FROM (SELECT id, phrase, method, method_label, value, created_at, cname AS credit_name, cslug AS credit_slug FROM named ORDER BY created_at DESC, id DESC LIMIT 5) d), '[]'::jsonb),
  'latest_groups', coalesce((SELECT jsonb_agg(jsonb_build_object('value', g.value, 'credit_name', g.cname, 'credit_slug', g.cslug,
      'latest_at', g.latest_at, 'window_count', g.window_count, 'total_count', g.total_count, 'is_anchor', g.is_anchor, 'members', g.members)
      ORDER BY g.is_anchor DESC, g.latest_at DESC, g.value, g.cslug) FROM grp g), '[]'::jsonb),
  'latest_contributions', coalesce((SELECT jsonb_agg(to_jsonb(c)) FROM (
      SELECT r.id, r.created_at,
             coalesce(nullif(left(btrim(regexp_replace(regexp_replace(coalesce(nullif(btrim(r.title), ''), btrim(r.body)), 'https?://\S+', '', 'g'), '\s+', ' ', 'g')), 120), ''), '(קישור)') AS excerpt,
             CASE WHEN p.id IS NOT NULL THEN p.display_name WHEN r.cid IS NOT NULL OR r.author_user_id IS NOT NULL THEN 'חבר/ת הקהילה' ELSE coalesce(nullif(btrim(r.author_name), ''), 'אורח') END AS author_name,
             p.slug AS author_slug
      FROM latest_c r LEFT JOIN pubw p ON p.id = r.cid ORDER BY r.created_at DESC, r.id DESC) c), '[]'::jsonb),
  'active_writers', coalesce((SELECT jsonb_agg(to_jsonb(w) - 'rank_key' - 'cid' ORDER BY w.rank_key DESC, w.slug) FROM writers w), '[]'::jsonb)
);
$function$;
