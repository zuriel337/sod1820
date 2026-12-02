-- #337, proposal only: NOT APPLIED. Needs ZURIEL's explicit approval for this exact file (CLAUDE.md 0.4). v2, 2.12.2026 (completes the 26.11 proposal).
-- Extend the deployed feed and its cache in place. No API, grant, table or publication action is added; the only addition besides the function
-- body is ONE small partial index on research_objects (below), which keeps the per-call signature cheap: without it the signature reads all
-- 12.3k wide research rows on every call (measured 128 ms warm, Seq Scan, 21k buffers) and the memoization of the feed buys nothing.
-- Reject any input drift: the live body must be exactly the one this file was written against (md5 below).
-- Rollback: ROLLBACK-D6.sql (drops the index and restores the exact previous body).
BEGIN;
-- Partial: it holds only the rows approved for publication (48 today), so it costs almost nothing on write and the signature read becomes an index scan.
CREATE INDEX IF NOT EXISTS research_objects_world_published_idx
  ON public.research_objects (created_at DESC, id)
  WHERE privacy_scope = 'public' AND status IN ('approved', 'canonical') AND meta #>> '{governance,published}' = 'true';
ANALYZE public.research_objects;
DO $d6$
DECLARE
  f constant regprocedure := 'public.discovery_center_feed_v1()'::regprocedure;
  definition text := pg_get_functiondef(f);
  before_body text := (SELECT p.prosrc FROM pg_proc p WHERE p.oid = f);
  declaration constant text := '  stamp timestamptz;';
  signature constant text := '  sig := md5(concat_ws(''|'',';
  payload_anchor constant text := '  -- The words this payload shows,';
  inputs constant text := $world_inputs$

  -- These are the exact public inputs for both the list and the counters. Their projection is included in the existing signature
  -- to invalidate a cached result immediately on revocation, loss of source, or re-credit.
  -- v2 (2.12.2026): (1) any finding approved for publication (meta.governance.published = true) is admitted whatever its type, with a
  -- generic type when the producer sets none; (2) credit also resolves through the public-profile rule of the Discovery Center (D1) when
  -- the source is a Post or a gallery image, and a private profile never yields a name; (3) published public ciphers of the library
  -- (the same predicate as the library and the ciphers counter) are included, linked to their own page.
  WITH pubw AS (
    SELECT c.id, c.slug, c.display_name, c.wa_names
      FROM public.contributors c
     WHERE c.active AND c.merged_into IS NULL AND NOT coalesce(c.locked, false) AND NOT coalesce(c.building, false)
       AND coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
  ), names AS (
    SELECT p.id, lower(btrim(x)) AS nm
      FROM pubw p, LATERAL unnest(array[p.display_name] || coalesce(p.wa_names, '{}')) x
     WHERE nullif(btrim(x), '') IS NOT NULL
  ), uq AS (
    SELECT nm, (array_agg(id))[1] AS cid FROM names GROUP BY nm HAVING count(DISTINCT id) = 1
  ), families(relation, family) AS (VALUES
    ('equals', 'gematria'), ('anagram_of', 'anagram'), ('symmetry_of', 'symmetry'),
    ('has_language_bridge', 'language'), ('cipher_link', 'cipher'), ('converges_on', 'convergence')
  ), linked AS MATERIALIZED (
    SELECT e.id, e.created_at AS at, r.id AS finding_id,
           coalesce(f.family, CASE
             WHEN r.engine_verified AND nullif(r.engine_detail->>'claimed_method', '') IS NOT NULL THEN 'gematria'
             WHEN r.engine_detail->>'type' ~ '^[a-z][a-z0-9_]{0,31}$' THEN r.engine_detail->>'type'
             ELSE 'research' END) AS family,
           CASE WHEN f.family = 'gematria' THEN n.label
                ELSE coalesce(nullif(btrim(r.meta#>>'{ext,presentation,variants,he,title}'), ''),
                              nullif(btrim(r.engine_detail->>'claimed_expression'), '')) END AS phrase,
           r.value AS stored_value, e.metadata->>'value' AS edge_value,
           e.metadata->>'source' AS batch, e.metadata->>'method_key' AS method, e.metadata->'source_occurrences' AS occurrences
      FROM public.edges e
      LEFT JOIN families f ON f.relation = e.relation_type
      JOIN public.research_objects r ON r.id = CASE
        WHEN pg_input_is_valid(e.metadata->>'research_object_id', 'uuid')
        THEN (e.metadata->>'research_object_id')::uuid END
      JOIN public.nodes origin ON origin.id = e.from_node AND origin.is_active
      JOIN public.nodes n ON n.id = e.to_node AND n.is_active
     WHERE e.metadata ? 'research_object_id'
       AND e.metadata->>'space' = 'core'
       AND e.created_at <= now()
       AND split_part(r.source_ref, '#', 1) = e.metadata->>'source_ref'
       AND ((coalesce(f.family, '') <> 'gematria' AND e.metadata->>'visibility' = 'public'
              AND r.meta#>>'{governance,published}' = 'true') OR (f.family = 'gematria'
         AND e.metadata->>'scope' = 'atomic_calculation'
         AND nullif(e.metadata->>'method_key', '') IS NOT NULL
         AND origin.type = 'number' AND origin.label = e.metadata->>'value'
         AND EXISTS (
           SELECT 1 FROM public.gematria_words g
            WHERE g.id = CASE WHEN n.identity_key LIKE 'gw:%'
                    AND pg_input_is_valid(substr(n.identity_key, 4), 'uuid')
                  THEN substr(n.identity_key, 4)::uuid END
              AND g.phrase = n.label AND public.gematria_public_word_eligible(g.id)
         )
       ))
  ), events AS (
    SELECT r.id, r.id AS finding_id, 'discovery'::text AS kind, p.family, p.at,
           coalesce(nullif(btrim(r.engine_detail->>'claimed_expression'), ''),
                    nullif(btrim(r.meta#>>'{ext,presentation,variants,he,title}'), '')) AS phrase,
           r.value, r.meta#>>'{ext,corpus_batch,task_key}' AS batch, r.engine_detail->>'claimed_method' AS method
      FROM public.research_objects r
      CROSS JOIN LATERAL (
        SELECT coalesce(CASE WHEN pg_input_is_valid(date_basis.stamp, 'timestamp with time zone')
                          AND date_basis.stamp ~ '^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:?\d{2})$'
                    THEN date_basis.stamp::timestamptz END, r.created_at) AS at,
               CASE WHEN r.engine_verified AND nullif(r.engine_detail->>'claimed_method','') IS NOT NULL THEN 'gematria'
                    WHEN r.engine_detail->>'type' ~ '^[a-z][a-z0-9_]{0,31}$' THEN r.engine_detail->>'type'
                    ELSE 'research' END AS family
          FROM (SELECT coalesce(r.meta#>>'{governance,published_at}', r.meta#>>'{governance,approved_at}') AS stamp) date_basis
      ) p
     WHERE r.privacy_scope = 'public' AND r.status IN ('approved', 'canonical')
       AND r.meta#>>'{governance,published}' = 'true'
       AND p.at <= now()
    UNION ALL
    SELECT l.id, l.finding_id, 'attachment', l.family, l.at, l.phrase,
           CASE WHEN pg_input_is_valid(l.edge_value, 'integer') THEN l.edge_value::integer ELSE l.stored_value END,
           l.batch, l.method
      FROM linked l
  ), admitted AS (
    SELECT e.id, e.finding_id, e.kind, e.family AS type, e.at, e.phrase, e.value, e.method,
           coalesce(channel.created_at, post.date::timestamptz, gallery.created_at) AS source_at,
           author.display_name AS credit_name, author.slug AS credit_slug,
           CASE WHEN e.batch ~ '^[a-zA-Z0-9_-]{1,96}$' THEN e.batch END AS batch,
           'research'::text AS source, NULL::text AS slug
      FROM events e
      JOIN public.research_objects r ON r.id = e.finding_id
      CROSS JOIN LATERAL (SELECT split_part(r.source_ref, '#', 1) AS ref) source
      LEFT JOIN public.channel_updates channel ON channel.id = CASE WHEN source.ref LIKE 'channel_updates:%'
             AND pg_input_is_valid(split_part(source.ref, ':', 2), 'uuid')
             THEN split_part(source.ref, ':', 2)::uuid END
           AND source.ref = 'channel_updates:' || channel.id::text AND channel.status = 'live'
           AND NOT coalesce(channel.page_only, false)
           AND (channel.expires_at IS NULL OR channel.expires_at > now())
           AND lower(coalesce(channel.channel, '')) NOT IN ('or_hageula', 'or_geula', 'or-hageula', 'or-geula')
      LEFT JOIN public.posts post ON post.id = CASE WHEN source.ref LIKE 'posts:%'
             AND pg_input_is_valid(split_part(source.ref, ':', 2), 'integer')
             THEN split_part(source.ref, ':', 2)::integer END
           AND source.ref = 'posts:' || post.id::text AND nullif(btrim(post.slug),'') IS NOT NULL
           AND NOT coalesce(post.home_hidden,false) AND NOT coalesce(post.tags,'{}') && ARRAY['טיוטה','פורום']
           AND coalesce(lower(post.source),'') NOT IN ('gpt-draft','web') AND post.date <= now()
      LEFT JOIN public.gallery_images gallery ON gallery.id = CASE WHEN source.ref LIKE 'gallery_images:%'
             AND pg_input_is_valid(split_part(source.ref, ':', 2), 'uuid')
             THEN split_part(source.ref, ':', 2)::uuid END
           AND source.ref = 'gallery_images:' || gallery.id::text
           AND gallery.wp_gallery_id IS NOT NULL AND gallery.published::text IN ('1','true') AND gallery.min_tier = 0 AND NOT coalesce(gallery.curator_hidden,false)
      LEFT JOIN uq ON uq.nm = lower(btrim(r.contributor))
      LEFT JOIN public.contributors author ON author.id = coalesce(channel.contributor_id, uq.cid)
           AND author.active AND NOT coalesce(author.locked,false) AND NOT coalesce(author.building,false)
           AND author.merged_into IS NULL AND coalesce(author.dossier_settings->>'visibility','public') = 'public'
     WHERE r.privacy_scope = 'public' AND r.status IN ('approved', 'canonical')
       AND coalesce(r.meta#>>'{ext,personal_scope,scope}', '') <> 'person_only'
       AND coalesce(lower(btrim(r.source)),'') NOT IN ('openweb_legacy','or-geula')
       AND coalesce(btrim(r.contributor),'') <> 'אור הגאולה'
       AND coalesce(r.meta#>>'{ext,presentation,statement_role}', 'research_statement') = 'research_statement'
       AND (channel.id IS NOT NULL OR post.id IS NOT NULL OR gallery.id IS NOT NULL)
       AND length(btrim(e.phrase)) BETWEEN 1 AND 180
       AND e.phrase !~ '[[:cntrl:]<>@]' AND e.phrase !~* 'https?://'
       AND e.phrase !~ '[0-9][0-9 ()+-]{7,}[0-9]'
  ), unique_findings AS (
    SELECT DISTINCT ON (a.finding_id) a.*
      FROM admitted a
     WHERE a.kind = 'attachment' OR NOT EXISTS (
       SELECT 1 FROM linked l
       JOIN admitted attachment ON attachment.id = l.id AND attachment.kind = 'attachment'
       CROSS JOIN LATERAL jsonb_array_elements(
         CASE WHEN jsonb_typeof(l.occurrences) = 'array' THEN l.occurrences ELSE '[]'::jsonb END
       ) occurrence
       WHERE occurrence->>'research_object_id' = a.finding_id::text AND attachment.at >= a.at
     )
     ORDER BY a.finding_id, a.at DESC, a.id DESC
  ), ciphers AS (
    -- The central library predicate (status published, visibility public, not hidden from the Home), the same rows the ciphers counter counts.
    -- A cipher has no publication timestamp: its date is the date it was created.
    SELECT c.id, c.id AS finding_id, 'discovery'::text AS kind, 'cipher'::text AS type, c.created_at AS at, btrim(c.title) AS phrase,
           CASE WHEN c.primary_number BETWEEN 1 AND 2147483647 THEN c.primary_number END AS value,
           NULL::text AS method, NULL::timestamptz AS source_at,
           author.display_name AS credit_name, author.slug AS credit_slug, NULL::text AS batch,
           'cipher'::text AS source, c.slug AS slug
      FROM public.els_records c
      LEFT JOIN uq ON uq.nm = lower(btrim(c.author_name))
      LEFT JOIN pubw author ON author.id = uq.cid
     WHERE c.status = 'published' AND c.visibility = 'public' AND NOT coalesce(c.home_hidden, false)
       AND c.created_at <= now()
       AND length(c.slug) BETWEEN 1 AND 200 AND c.slug !~ '[/?#[:space:][:cntrl:]]'
       AND length(btrim(c.title)) BETWEEN 1 AND 180
       AND c.title !~ '[[:cntrl:]<>@]' AND c.title !~* 'https?://'
       AND c.title !~ '[0-9][0-9 ()+-]{7,}[0-9]'
  ), world AS (
    SELECT * FROM unique_findings
    UNION ALL
    SELECT * FROM ciphers
  )
  SELECT coalesce(jsonb_agg(to_jsonb(w) ORDER BY w.at DESC, w.id DESC), '[]'::jsonb)
    INTO world_inputs FROM world w;

$world_inputs$;
  period_inputs constant text := $world_periods$
  -- Add only bounded output to the already memoized feed.
  payload := payload || (
    WITH windows(key, since) AS (VALUES
      ('day', local_day::timestamp AT TIME ZONE 'Asia/Jerusalem'),
      ('week', (local_day - extract(dow FROM local_day)::int)::timestamp AT TIME ZONE 'Asia/Jerusalem'),
      ('month', date_trunc('month', local_day::timestamp) AT TIME ZONE 'Asia/Jerusalem'),
      ('total', '-infinity'::timestamptz)
    ), activity AS MATERIALIZED (
      SELECT * FROM jsonb_to_recordset(world_inputs)
        AS a(id uuid, finding_id uuid, kind text, type text, at timestamptz, phrase text, value int, method text,
             source_at timestamptz, credit_name text, credit_slug text, batch text, source text, slug text)
    ), scoped AS MATERIALIZED (
      SELECT w.key, a.* FROM windows w JOIN activity a ON a.at >= w.since
    ), counts AS (
      SELECT key, count(*) FILTER (WHERE kind = 'discovery') AS discovery,
             count(*) FILTER (WHERE kind = 'attachment') AS attachment
        FROM scoped GROUP BY key
    ), groups AS (
      SELECT key, 'researchers' AS dimension, credit_slug AS id, credit_slug AS slug,
             max(credit_name) AS label, NULL::timestamptz AS at,
             count(*) FILTER (WHERE kind = 'discovery') AS discovery,
             count(*) FILTER (WHERE kind = 'attachment') AS attachment
        FROM scoped WHERE credit_slug IS NOT NULL GROUP BY key, credit_slug
      UNION ALL
      SELECT key, 'batches', batch, NULL, CASE WHEN count(DISTINCT credit_name) = 1 THEN max(credit_name) END,
             max(at), count(*) FILTER (WHERE kind = 'discovery'), count(*) FILTER (WHERE kind = 'attachment')
        FROM scoped WHERE batch IS NOT NULL GROUP BY key, batch
    ), ranked AS (
      SELECT *, row_number() OVER (PARTITION BY key, dimension ORDER BY discovery + attachment DESC, id) AS rank
        FROM groups
    ), grouped AS (
      SELECT key, dimension, jsonb_agg(jsonb_build_object(
        'id', id, 'slug', slug, 'label', label, 'at', at, 'discovery', discovery, 'attachment', attachment
      ) ORDER BY rank) AS items FROM ranked WHERE rank <= 12 GROUP BY key, dimension
    )
    SELECT jsonb_build_object('world_activity', jsonb_build_object(
      'items', coalesce((SELECT jsonb_agg(to_jsonb(latest) ORDER BY latest.at DESC, latest.id DESC)
                          FROM (SELECT * FROM activity ORDER BY at DESC,id DESC LIMIT 10) latest), '[]'::jsonb),
      'periods', (SELECT jsonb_object_agg(w.key, jsonb_build_object(
        'discovery', coalesce(c.discovery,0), 'attachment', coalesce(c.attachment,0),
        'researchers', coalesce(authors.items,'[]'::jsonb), 'batches', coalesce(batches.items,'[]'::jsonb)
      )) FROM windows w LEFT JOIN counts c USING (key)
         LEFT JOIN grouped authors ON authors.key = w.key AND authors.dimension = 'researchers'
         LEFT JOIN grouped batches ON batches.key = w.key AND batches.dimension = 'batches')
    ))
  );

$world_periods$;
BEGIN
  IF md5(before_body) <> '7c895e1d38731719102a240ecf7c8259'
    OR cardinality(string_to_array(definition, declaration)) <> 2
    OR cardinality(string_to_array(definition, signature)) <> 2
    OR cardinality(string_to_array(definition, payload_anchor)) <> 2 THEN
    RAISE EXCEPTION 'D6 discovery_center_feed_v1 source changed; reread and review its exact version';
  END IF;
  definition := replace(definition, declaration, declaration || E'\n  world_inputs jsonb;\n  local_day date := (now() AT TIME ZONE ''Asia/Jerusalem'')::date;');
  definition := replace(definition, signature, inputs || signature || E'\n    ''world_activity_d6'', local_day::text, world_inputs::text,');
  definition := replace(definition, payload_anchor, period_inputs || payload_anchor);
  EXECUTE definition;
END
$d6$;
COMMIT;
