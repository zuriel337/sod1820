-- #337, read-only checks AFTER D7 is applied.
SELECT public.canonical_follow_subject('series', 'beyond-the-stars') AS new_subject,          -- series:beyond-the-stars
       public.canonical_follow_subject('series', 'dimension-five') AS parent_subject,         -- series:dimension-five (unchanged)
       public.canonical_follow_subject('series', 'nope') AS unknown_is_empty;                  -- (empty)
SELECT public.post_content_series_keys_v1(ARRAY['מימד חמש'], ARRAY['מעבר לכוכבים'], 'בדרך לנצח', NULL) AS member,          -- {beyond-the-stars,dimension-five}
       public.post_content_series_keys_v1(ARRAY['מימד חמש'], ARRAY[]::text[], 'בדרך לנצח', NULL) AS parent_only,           -- {dimension-five}
       public.post_content_series_keys_v1(ARRAY['מימד חמש'], ARRAY['מעבר לכוכבים'], 'אחר', NULL) AS tag_without_parent;   -- {} (the tag alone does not admit a Post)
-- Live Posts carrying the tag: how many the function recognises as members of the sub-series (the rest are tagged but outside the parent's admission).
SELECT count(*) AS tagged, count(*) FILTER (WHERE 'beyond-the-stars' = ANY(public.post_content_series_keys_v1(categories, tags, author, id))) AS recognised
  FROM public.posts WHERE 'מעבר לכוכבים' = ANY(coalesce(tags, '{}'::text[]));
SELECT proname, proacl::text FROM pg_proc WHERE oid IN ('public.canonical_follow_subject(text,text)'::regprocedure, 'public.post_content_series_keys_v1(text[],text[],text,bigint)'::regprocedure);
