-- Live definitions read 30.11.2026 (verbatim bodies), for the local harness only.
create table public.analytics_cache(cache_key text primary key, payload jsonb, computed_at timestamptz default now(), cache_kind text, producer text, producer_version text,
  input_identity text, expires_at timestamptz, invalidated_at timestamptz, invalidation_reason text, billable_state text, hit_count bigint default 0, last_hit_at timestamptz);
CREATE OR REPLACE FUNCTION public.analytics_cache_producer_version_v1(p_producer text)
 RETURNS text LANGUAGE plpgsql STABLE SET search_path TO ''
AS $function$
declare
  v_n int;
  v_hash text;
begin
  select count(*), min(md5(pg_catalog.pg_get_functiondef(p.oid)))
    into v_n,v_hash
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname=p_producer and p.prokind='f';
  if v_n <> 1 then return null; end if;
  return v_hash;
end
$function$;
CREATE OR REPLACE FUNCTION public.analytics_cache_get_v1(p_key text, p_producer text)
 RETURNS jsonb LANGUAGE plpgsql SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_payload jsonb;
  v_version text;
begin
  v_version := public.analytics_cache_producer_version_v1(p_producer);
  if v_version is null then return null; end if;

  select c.payload into v_payload
  from public.analytics_cache c
  where c.cache_key=p_key
    and c.cache_kind='memoized_result'
    and c.producer=p_producer
    and c.producer_version=v_version
    and c.input_identity=p_key
    and c.invalidated_at is null
    and c.expires_at > now();

  if v_payload is not null then
    update public.analytics_cache
       set hit_count=hit_count+1,last_hit_at=now()
     where cache_key=p_key
       and producer_version=v_version
       and invalidated_at is null;
  end if;
  return v_payload;
end
$function$;
CREATE OR REPLACE FUNCTION public.analytics_cache_invalidate_v1(p_key text, p_reason text)
 RETURNS boolean LANGUAGE plpgsql SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_n int;
begin
  if p_reason is null or length(btrim(p_reason))<3 then
    raise exception 'invalidation reason required';
  end if;
  update public.analytics_cache
     set invalidated_at=now(),invalidation_reason=left(p_reason,300)
   where cache_key=p_key and cache_kind='memoized_result' and invalidated_at is null;
  get diagnostics v_n=row_count;
  return v_n>0;
end
$function$;
CREATE OR REPLACE FUNCTION public.gematria_public_word_eligible(p_id uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
 select exists(select 1 from public.gematria_words g where g.id=p_id
   and g.is_verified is true and g.is_published is true
   and coalesce(g.is_encrypted,false)=false and coalesce(g.visibility_tier,0)>=0
   and not exists(select 1 from public.gematria_blocklist b where position(b.pattern in g.phrase)>0))
$function$;
CREATE OR REPLACE FUNCTION public.home_featured_picks_v1()
 RETURNS TABLE(ord integer, word_id uuid, method text) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE msg text; arr jsonb;
BEGIN
  SELECT f.message INTO msg FROM public.site_flags f WHERE f.key = 'home_featured_discovery' AND f.enabled;
  IF msg IS NULL OR btrim(msg) = '' THEN RETURN; END IF;
  BEGIN
    IF msg ~ '^\s*\[' THEN arr := msg::jsonb; ELSE arr := jsonb_build_array(jsonb_build_object('id', btrim(msg))); END IF;
  EXCEPTION WHEN others THEN RETURN;
  END;
  IF jsonb_typeof(arr) <> 'array' THEN RETURN; END IF;
  RETURN QUERY SELECT t.o::integer, (t.e->>'id')::uuid, nullif(btrim(t.e->>'method'), '')
    FROM jsonb_array_elements(arr) WITH ORDINALITY AS t(e, o)
    WHERE jsonb_typeof(t.e) = 'object' AND (t.e->>'id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' ORDER BY t.o LIMIT 3;
END;
$function$;
CREATE OR REPLACE FUNCTION public.public_discovery_writer_v1(p_word_id uuid)
 RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
WITH g AS (
  SELECT regexp_replace(coalesce(w.source, ''), '^contribution:', '') AS credit, w.source
  FROM public.gematria_words w
  WHERE w.id = p_word_id AND (w.is_encrypted = false OR w.is_encrypted IS NULL) AND w.is_verified AND w.is_published
    AND public.gematria_public_word_eligible(w.id)
    AND nullif(btrim(w.source), '') IS NOT NULL
    AND w.source !~* '^(promoted|excel_import|entity_|emotion_|auto:|admin_curated|wp_id|wa-vip)' AND lower(btrim(w.source)) <> 'sod1820'
), pw AS (
  SELECT c.id, lower(btrim(x)) AS nm
  FROM public.contributors c, LATERAL unnest(array[c.display_name] || coalesce(c.wa_names, '{}')) x
  WHERE c.active AND c.merged_into IS NULL AND nullif(btrim(x), '') IS NOT NULL
    AND NOT coalesce(c.locked, false) AND NOT coalesce(c.building, false) AND coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
), hit AS (
  SELECT DISTINCT pw.id FROM g JOIN pw ON pw.nm = lower(btrim(g.credit))
)
SELECT CASE WHEN (SELECT count(*) FROM hit) = 1 AND EXISTS (SELECT 1 FROM g) THEN (SELECT id FROM hit) END;
$function$;
CREATE OR REPLACE FUNCTION public.gematria_word_method_value_v1(p_word_id uuid, p_method text DEFAULT NULL::text)
 RETURNS TABLE(method_key text, value bigint, label text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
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
$function$;
