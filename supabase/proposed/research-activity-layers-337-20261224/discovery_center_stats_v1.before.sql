CREATE OR REPLACE FUNCTION public.discovery_center_stats_v1()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH pubw AS (
  SELECT c.id, c.display_name, c.wa_names FROM public.contributors c
  WHERE c.active AND c.merged_into IS NULL AND NOT coalesce(c.locked, false) AND NOT coalesce(c.building, false) AND coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
), names AS (
  SELECT p.id, lower(btrim(x)) AS nm FROM pubw p, LATERAL unnest(array[p.display_name] || coalesce(p.wa_names, '{}')) x WHERE nullif(btrim(x), '') IS NOT NULL
), uq AS (SELECT nm, (array_agg(id))[1] AS cid FROM names GROUP BY nm HAVING count(DISTINCT id) = 1),
pub_rc AS (SELECT DISTINCT coalesce(r.author_contributor_id, CASE WHEN r.author_user_id IS NULL THEN (SELECT cid FROM uq WHERE nm = lower(btrim(r.author_name))) END) AS cid
  FROM public.research_contributions r WHERE r.deleted_at IS NULL AND r.status IN ('approved', 'published') AND nullif(btrim(r.body), '') IS NOT NULL
   AND (r.author_contributor_id IN (SELECT id FROM pubw) OR (r.author_contributor_id IS NULL AND r.author_user_id IS NULL AND lower(btrim(r.author_name)) IN (SELECT nm FROM uq)))),
pub_ro AS (SELECT DISTINCT cu.contributor_id AS cid FROM public.channel_updates cu JOIN public.research_objects o ON split_part(coalesce(o.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
  WHERE cu.contributor_id IN (SELECT id FROM pubw) AND o.privacy_scope = 'public' AND o.status IN ('approved', 'canonical', 'candidate') AND coalesce(o.meta #>> '{ext,personal_scope,scope}', '') <> 'person_only'),
pub_gw AS (
  WITH c AS MATERIALIZED (   -- מסננים לפי שם וקרדיט לפני פונקציית הזכאות (מאות שורות, לא 12,579)
    SELECT g.id, u.cid FROM public.gematria_words g JOIN uq u ON u.nm = lower(btrim(regexp_replace(coalesce(g.source, ''), '^contribution:', '')))
    WHERE (g.is_encrypted = false OR g.is_encrypted IS NULL) AND g.is_verified AND g.is_published AND lower(btrim(g.source)) <> 'sod1820')
  SELECT DISTINCT cid FROM c WHERE public.gematria_public_word_eligible(id))
SELECT jsonb_build_object(
  'generated_at', now(),
  'gematria_public', (SELECT count(DISTINCT lower(btrim(g.phrase))) FROM public.gematria_words g WHERE (g.is_encrypted = false OR g.is_encrypted IS NULL) AND g.is_verified AND g.is_published AND public.gematria_public_word_eligible(g.id)),
  'contributions', (SELECT count(*) FROM public.research_contributions r WHERE r.deleted_at IS NULL AND r.status IN ('approved', 'published') AND r.parent_id IS NULL AND nullif(btrim(r.body), '') IS NOT NULL),
  'replies', (SELECT count(*) FROM public.research_contributions r WHERE r.deleted_at IS NULL AND r.status IN ('approved', 'published') AND r.parent_id IS NOT NULL AND nullif(btrim(r.body), '') IS NOT NULL),
  'research_public', (SELECT count(*) FROM public.research_objects o LEFT JOIN public.channel_updates cu ON split_part(coalesce(o.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
      WHERE o.privacy_scope = 'public' AND o.status IN ('approved', 'canonical', 'candidate') AND coalesce(o.meta #>> '{ext,personal_scope,scope}', '') <> 'person_only'
        AND (split_part(coalesce(o.source_ref, ''), '#', 1) NOT LIKE 'channel_updates:%' OR cu.id IS NOT NULL)),
  'updates_live', (SELECT count(*) FROM public.channel_updates WHERE status = 'live' AND (expires_at IS NULL OR expires_at > now())),
  'ciphers_public', (SELECT count(*) FROM public.els_records WHERE status = 'published' AND visibility = 'public'),
  'writers_with_public_material', (SELECT count(DISTINCT cid) FROM (SELECT cid FROM pub_rc WHERE cid IN (SELECT id FROM pubw) UNION SELECT cid FROM pub_ro UNION SELECT cid FROM pub_gw) w)
);
$function$
