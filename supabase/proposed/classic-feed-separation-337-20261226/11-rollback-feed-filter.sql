-- חזרה מדויקת של 10-apply-feed-filter.sql: community_feed_page חוזרת לגיבוב שנקרא בחי (35ea7ff4…). רצה רק על התוצאה של ההחלה.
do $do$
declare
  v_def text; v_new text;
  v_before constant text := '35ea7ff4ff0adde585094cff0c92a881';
  v_after  constant text := 'c0d5fc0564aee2f00ad6e7dc46462160';
  v_old constant text := $q$r.origin in ('openweb','community_2029')$q$;
  v_add constant text := $q$ and (coalesce(r.target_type, '') not in ('number', 'post', 'topic', 'book', 'journey') or r.created_at < timestamptz '2026-12-26 00:00:00+00')$q$;
begin
  select pg_get_functiondef('public.community_feed_page(integer,integer,text)'::regprocedure) into strict v_def;
  if md5(v_def) = v_before then raise exception 'already rolled back'; end if;
  if md5(v_def) <> v_after then raise exception 'community_feed_page is not the applied version (md5 %), nothing was changed', md5(v_def); end if;
  if (length(v_def) - length(replace(v_def, v_old || v_add, ''))) / length(v_old || v_add) <> 2 then raise exception 'anchor not found exactly twice, nothing was changed'; end if;
  v_new := replace(v_def, v_old || v_add, v_old);
  execute v_new;
  if md5(pg_get_functiondef('public.community_feed_page(integer,integer,text)'::regprocedure)) <> v_before then
    raise exception 'the stored definition does not match the original, nothing was changed';
  end if;
end
$do$;
