-- PROPOSAL ONLY - NOT APPLIED (337, 30.11.2026). Needs ZURIEL's explicit approval for this exact file (CLAUDE.md 0.4).
-- writer_public_contributions_page_v1: same signature, same columns, same rows, same order; faster.
-- Why: the live body evaluates "no other contributor uses this name" (a scan of all contributors) once per candidate row
-- (1,473 times for one page of a writer with 2,468 contributions: 1.2 s a page, and the writer page reads up to 6 pages in sequence).
-- Change: the writer's own unique names are computed ONCE, and the three attribution branches (account id, user id, unique name)
-- are an indexed-friendly UNION of ids. The attribution rule is unchanged. No new table, index or function.
-- Evidence (rolled-back transaction on live data, 30.11.2026): 32 public writers, 38 pages, 0 differing pages; 40,285 ms -> 1,002 ms total.
-- Rollback: ROLLBACK.sql (the exact live definition).
begin;
do $guard$
begin
  if (select md5(prosrc) from pg_proc where oid='public.writer_public_contributions_page_v1(uuid,integer,integer)'::regprocedure) <> '556e09431dafb941caff1288a89b8b9f' then
    raise exception 'writer_public_contributions_page_v1 live body is not 556e0943; refusing';
  end if;
end $guard$;
CREATE OR REPLACE FUNCTION public.writer_public_contributions_page_v1(p_contributor_id uuid, p_limit integer DEFAULT 100, p_offset integer DEFAULT 0)
 RETURNS TABLE(id uuid, created_at timestamp with time zone, author_contributor_id uuid, author_name text, intent text, origin text, research_state text, status text, target_type text, target_id text, title text, body text, image_url text, media jsonb, projected_insight_id uuid, graph_node_id uuid, convergence_slug text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 WITH writer AS (
  SELECT c.id,c.user_id,c.display_name,c.wa_names FROM public.contributors c
  WHERE c.id=p_contributor_id AND c.active
    AND NOT coalesce(c.locked,false) AND NOT coalesce(c.building,false)
    AND coalesce(c.dossier_settings->>'visibility','public')='public'
 ), own_names AS (   -- names of this writer that no other contributor uses (computed once, not per row)
  SELECT DISTINCT n.nm FROM writer c, LATERAL unnest(array[c.display_name] || coalesce(c.wa_names,'{}')) n(nm)
  WHERE n.nm IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.contributors other WHERE other.id<>c.id
      AND (other.display_name=n.nm OR n.nm=ANY(other.wa_names)))
 ), hit AS (
  SELECT r.id FROM public.research_contributions r JOIN writer c ON r.author_contributor_id=c.id
  UNION
  SELECT r.id FROM public.research_contributions r JOIN writer c ON r.author_contributor_id IS NULL AND r.author_user_id=c.user_id
  UNION
  SELECT r.id FROM public.research_contributions r JOIN own_names o ON r.author_name=o.nm
   WHERE r.author_contributor_id IS NULL AND r.author_user_id IS NULL
 )
 SELECT r.id,r.created_at,r.author_contributor_id,r.author_name,r.intent,r.origin,
   r.research_state,r.status,r.target_type,r.target_id,r.title,r.body,r.image_url,r.media,
   r.projected_insight_id,r.graph_node_id,r.convergence_slug
 FROM public.research_contributions r JOIN hit h ON h.id=r.id
 WHERE r.status IN ('approved','published') AND r.parent_id IS NULL
 ORDER BY r.created_at DESC,r.id DESC
 LIMIT greatest(1,least(coalesce(p_limit,100),200))
 OFFSET greatest(0,coalesce(p_offset,0));
$function$;
do $verify$
begin
  if (select proacl::text from pg_proc where oid='public.writer_public_contributions_page_v1(uuid,integer,integer)'::regprocedure)
     is distinct from '{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}' then raise exception 'ACL changed'; end if;
end $verify$;
commit;
