-- #337, proposal only: NOT APPLIED. Rollback of D6-world-activity.sql (v2): drops its index and restores the exact previous live body
-- (md5 7c895e1d38731719102a240ecf7c8259, the memoized feed of docs/reviews/discovery-center-cache-20261130/APPLIED.sql). ACL is unchanged
-- by CREATE OR REPLACE. The stored memo row is invalidated so the next call recomputes with the restored body.
BEGIN;
DO $guard$
BEGIN
  IF (SELECT strpos(prosrc, 'world_activity_d6') FROM pg_proc WHERE oid = 'public.discovery_center_feed_v1()'::regprocedure) = 0 THEN
    RAISE EXCEPTION 'D6 is not applied (no world_activity_d6 marker in the live body); nothing to roll back';
  END IF;
END
$guard$;
DROP INDEX IF EXISTS public.research_objects_world_published_idx;

CREATE OR REPLACE FUNCTION public.discovery_center_feed_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 VOLATILE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  k constant text := 'discovery_center_feed_v1:v1';
  sig text;
  shown text;
  payload jsonb;
  stamp timestamptz;
begin
  -- (1) Inputs whose any change must recompute. Exact and cheap: writers' visibility, the window's contributions and their moderation,
  -- the window's research objects and their channel owner, the admin's pick, blocklist, methods, anchors. gematria_words (15.6k wide
  -- rows, rarely written) is followed by its write counters, which move on every insert, update and delete (visible within seconds).
  sig := md5(concat_ws('|',
    (select concat_ws(':', pg_stat_get_tuples_inserted(c.oid), pg_stat_get_tuples_updated(c.oid), pg_stat_get_tuples_deleted(c.oid))
       from pg_class c where c.oid = 'public.gematria_words'::regclass),
    (select md5(coalesce(string_agg(concat_ws(',', c.id, c.slug, c.display_name, c.kind, c.wa_names::text, c.active, c.merged_into, c.locked, c.building,
        c.dossier_settings->>'visibility'), ';' order by c.id), '')) from public.contributors c),
    (select md5(coalesce(string_agg(concat_ws(',', r.id, r.created_at, r.parent_id, r.author_name, r.author_user_id, r.author_contributor_id, r.status,
        r.deleted_at, r.edited_at, md5(coalesce(r.title, '')), md5(coalesce(r.body, ''))), ';' order by r.id), ''))
      from public.research_contributions r where r.created_at > now() - interval '31 days'),
    (select md5(coalesce(string_agg(concat_ws(',', o.id, o.source_ref, o.privacy_scope, o.status, o.meta #>> '{ext,personal_scope,scope}', cu.contributor_id), ';' order by o.id), ''))
      from public.research_objects o left join public.channel_updates cu on split_part(coalesce(o.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
      where o.created_at > now() - interval '31 days'),
    (select md5(coalesce(string_agg(concat_ws(',', f.message, f.enabled), ';'), '')) from public.site_flags f where f.key = 'home_featured_discovery'),
    (select md5(coalesce(string_agg(b.pattern, ';' order by b.pattern), '')) from public.gematria_blocklist b),
    (select md5(coalesce(string_agg(md5(to_jsonb(m)::text), '' order by m.method_key), '')) from public.gematria_methods m),
    (select md5(coalesce(string_agg(md5(to_jsonb(a)::text), '' order by a.value), '')) from public.number_anchors a),
    (select md5(coalesce(string_agg(md5(to_jsonb(af)::text), '' order by af.primary_value, af.status), '')) from public.anchor_families af)));

  payload := public.analytics_cache_get_v1(k, 'discovery_center_feed_v1');
  -- (2) Privacy, exact and immediate: every word the stored payload SHOWS is re-read by primary key; any change to it (hidden,
  -- unpublished, encrypted, lower tier, re-credited, edited, deleted) makes the payload unusable before the counters even move.
  if payload is not null and payload->>'_sig' = sig and payload->>'_shown' = (
       select md5(coalesce(string_agg(concat_ws(',', g.id, g.phrase, g.source, g.is_verified, g.is_published, g.is_encrypted, g.visibility_tier,
         g.other_method, g.updated_at, g.created_at), ';' order by g.id), '') || ':' || jsonb_array_length(payload->'_shown_ids'))
       from public.gematria_words g where g.id in (select x::uuid from jsonb_array_elements_text(payload->'_shown_ids') x)) then
    return payload - '_sig' - '_shown' - '_shown_ids';
  end if;

  -- One computation per key at a time: the others wait here and then read what it wrote.
  perform pg_advisory_xact_lock(hashtextextended(k, 1820));
  payload := public.analytics_cache_get_v1(k, 'discovery_center_feed_v1');
  if payload is not null and payload->>'_sig' = sig and payload->>'_shown' = (
       select md5(coalesce(string_agg(concat_ws(',', g.id, g.phrase, g.source, g.is_verified, g.is_published, g.is_encrypted, g.visibility_tier,
         g.other_method, g.updated_at, g.created_at), ';' order by g.id), '') || ':' || jsonb_array_length(payload->'_shown_ids'))
       from public.gematria_words g where g.id in (select x::uuid from jsonb_array_elements_text(payload->'_shown_ids') x)) then
    return payload - '_sig' - '_shown' - '_shown_ids';
  end if;

  payload := (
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
)
  );

  -- The words this payload shows, and their exact state now (step 2 compares against it on every hit).
  payload := payload || jsonb_build_object('_shown_ids', coalesce((select jsonb_agg(distinct x) from (
      select payload->'featured'->>'id' x where payload->'featured' is not null and jsonb_typeof(payload->'featured') = 'object'
      union all select e->>'id' from jsonb_array_elements(payload->'featured_with') e
      union all select e->>'id' from jsonb_array_elements(payload->'latest_discoveries') e
      union all select m->>'id' from jsonb_array_elements(payload->'latest_groups') g, jsonb_array_elements(g->'members') m) s where x is not null), '[]'::jsonb));
  shown := (select md5(coalesce(string_agg(concat_ws(',', g.id, g.phrase, g.source, g.is_verified, g.is_published, g.is_encrypted, g.visibility_tier,
         g.other_method, g.updated_at, g.created_at), ';' order by g.id), '') || ':' || jsonb_array_length(payload->'_shown_ids'))
       from public.gematria_words g where g.id in (select x::uuid from jsonb_array_elements_text(payload->'_shown_ids') x));

  stamp := now();
  insert into public.analytics_cache(cache_key, payload, computed_at, cache_kind, producer, producer_version, input_identity, expires_at, billable_state)
  values (k, payload || jsonb_build_object('_sig', sig, '_shown', shown), stamp, 'memoized_result', 'discovery_center_feed_v1',
          public.analytics_cache_producer_version_v1('discovery_center_feed_v1'), k, stamp + interval '10 minutes', 'NOT_BILLABLE')
  on conflict (cache_key) do update set payload = excluded.payload, computed_at = excluded.computed_at, producer = excluded.producer,
    producer_version = excluded.producer_version, input_identity = excluded.input_identity, expires_at = excluded.expires_at,
    cache_kind = excluded.cache_kind, invalidated_at = null, invalidation_reason = null;
  return payload - '_shown_ids';
end
$function$;

DO $verify$
BEGIN
  IF (SELECT md5(prosrc) FROM pg_proc WHERE oid = 'public.discovery_center_feed_v1()'::regprocedure) <> '7c895e1d38731719102a240ecf7c8259' THEN
    RAISE EXCEPTION 'restored body is not 7c895e1d';
  END IF;
  IF (SELECT proacl::text FROM pg_proc WHERE oid = 'public.discovery_center_feed_v1()'::regprocedure)
     IS DISTINCT FROM '{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}' THEN
    RAISE EXCEPTION 'ACL changed';
  END IF;
END
$verify$;
SELECT public.analytics_cache_invalidate_v1('discovery_center_feed_v1:v1', 'rollback-d6');
COMMIT;
