CREATE OR REPLACE FUNCTION public.gematria_word_method_value_v1(p_word_id uuid, p_method text DEFAULT NULL::text)
 RETURNS TABLE(method_key text, value bigint, label text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH g AS (
  SELECT w.* FROM public.gematria_words w
  WHERE w.id = p_word_id AND (w.is_encrypted = false OR w.is_encrypted IS NULL) AND w.is_verified AND w.is_published AND public.gematria_public_word_eligible(w.id)
),
req AS (
  SELECT coalesce(nullif(btrim(p_method), ''), nullif(btrim((SELECT other_method FROM g)), ''), 'רגיל') AS k, (nullif(btrim(p_method), '') IS NOT NULL) AS explicit
), m AS (
  SELECT gm.method_key, gm.db_column, gm.display_label FROM public.gematria_methods gm, req
  WHERE gm.method_key = req.k AND gm.active AND gm.in_engine AND gm.db_column IS NOT NULL
), fb AS (
  SELECT gm.method_key, gm.db_column, gm.display_label FROM public.gematria_methods gm, req WHERE NOT req.explicit AND NOT EXISTS (SELECT 1 FROM m) AND gm.method_key = 'רגיל'
), pick AS (SELECT * FROM m UNION ALL SELECT * FROM fb)
SELECT pick.method_key, (to_jsonb(g) ->> pick.db_column)::bigint, pick.display_label FROM g, pick WHERE (to_jsonb(g) ->> pick.db_column) IS NOT NULL;
$function$
