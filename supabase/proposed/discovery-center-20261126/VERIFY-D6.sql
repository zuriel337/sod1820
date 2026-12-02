-- #337, read-only checks AFTER D6-world-activity.sql is applied. Nothing here writes (the feed call only refreshes its own memo row, as any visit does).
-- 1. The body carries D6 and the ACL is unchanged; the index exists and the signature read uses it.
SELECT strpos(prosrc, 'world_activity_d6') > 0 AS d6_in_body, proacl::text AS acl,
       proacl::text = '{=X/postgres,postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}' AS acl_unchanged
  FROM pg_proc WHERE oid = 'public.discovery_center_feed_v1()'::regprocedure;
SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'research_objects_world_published_idx';
-- Acceptance: an Index Scan on research_objects_world_published_idx, Execution Time well under 10 ms (before D6: Seq Scan, 128 ms, 21,273 buffers).
EXPLAIN (ANALYZE, BUFFERS, SUMMARY)
  SELECT count(*) FROM public.research_objects r
   WHERE r.privacy_scope = 'public' AND r.status IN ('approved', 'canonical') AND r.meta #>> '{governance,published}' = 'true';
-- 2. The payload: newest first, bounded, every credit is a public profile, every cipher link points at a public library row.
WITH feed AS (SELECT public.discovery_center_feed_v1() AS f),
items AS (SELECT i.ord, i.item FROM feed, jsonb_array_elements(f->'world_activity'->'items') WITH ORDINALITY i(item, ord))
SELECT (SELECT count(*) FROM items) AS item_count,                                      -- 1..10
       (SELECT bool_and((a.item->>'at')::timestamptz >= (b.item->>'at')::timestamptz)
          FROM items a JOIN items b ON b.ord = a.ord + 1) AS newest_first,
       (SELECT count(*) FROM items i WHERE i.item->>'credit_slug' IS NOT NULL AND NOT EXISTS (
          SELECT 1 FROM public.contributors c WHERE c.slug = i.item->>'credit_slug' AND c.active AND c.merged_into IS NULL
            AND NOT coalesce(c.locked, false) AND NOT coalesce(c.building, false)
            AND coalesce(c.dossier_settings->>'visibility', 'public') = 'public')) AS credit_not_public,   -- must be 0
       (SELECT count(*) FROM items i WHERE i.item->>'source' = 'cipher' AND NOT EXISTS (
          SELECT 1 FROM public.els_records e WHERE e.id = (i.item->>'finding_id')::uuid AND e.slug = i.item->>'slug'
            AND e.status = 'published' AND e.visibility = 'public')) AS cipher_not_public,                  -- must be 0
       (SELECT count(*) FROM items i WHERE i.item->>'kind' NOT IN ('discovery', 'attachment')) AS bad_kind;   -- must be 0
-- 3. The periods agree with the rows they count (discovery + attachment, total).
SELECT f->'world_activity'->'periods'->'total'->>'discovery' AS discovery_total,
       f->'world_activity'->'periods'->'total'->>'attachment' AS attachment_total
  FROM (SELECT public.discovery_center_feed_v1() AS f) x;
-- 4. What was approved for publication but is NOT shown, and why (a published finding that disappears must be visible here).
SELECT r.id, left(coalesce(r.engine_detail->>'claimed_expression', r.meta#>>'{ext,presentation,variants,he,title}', r.statement), 40) AS phrase,
       CASE WHEN coalesce(r.meta#>>'{ext,personal_scope,scope}', '') = 'person_only' THEN 'person_only'
            WHEN coalesce(btrim(r.contributor), '') = 'אור הגאולה' OR coalesce(lower(btrim(r.source)), '') IN ('openweb_legacy', 'or-geula') THEN 'or_hageula_or_legacy'
            WHEN coalesce(r.meta#>>'{ext,presentation,statement_role}', 'research_statement') <> 'research_statement' THEN 'not_a_research_statement'
            ELSE 'no_live_source_or_unusable_title' END AS reason
  FROM public.research_objects r
 WHERE r.privacy_scope = 'public' AND r.status IN ('approved', 'canonical') AND r.meta#>>'{governance,published}' = 'true'
   AND NOT EXISTS (SELECT 1 FROM public.discovery_center_feed_v1() f, jsonb_array_elements(f->'world_activity'->'items') i WHERE i.value->>'finding_id' = r.id::text)
 LIMIT 50;   -- the list is the newest 10, so rows beyond it appear here as well: compare against the periods total above
