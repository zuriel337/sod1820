-- POST 981 — ROLLBACK of post981_baal-shem-tov-igrot.apply.sql. PROPOSAL: NOT APPLIED. Separate explicit approval required.
-- Restores title, excerpt, content and modified from the canonical revision that holds the original row (content md5 cbbf1e9019e80b27e17252a6fc7df21e).
-- Refuses unless the live content is exactly the applied result (md5 92ca11f73ff1e9939e8f1b95fd8475ed) and a matching original revision exists.
do $$
declare
  v_old constant text := 'cbbf1e9019e80b27e17252a6fc7df21e';
  v_new constant text := '92ca11f73ff1e9939e8f1b95fd8475ed';
  v_cnt int; r record;
begin
  if (select md5(content) from public.posts where id = 981 for update) is distinct from v_new then
    raise exception 'post 981 is not the applied version, refusing';
  end if;
  select count(*) into v_cnt from public.post_revisions where post_id = 981 and md5(content) = v_old;
  if v_cnt < 1 then raise exception 'no revision with the original content, refusing'; end if;
  select title, excerpt, content into r from public.post_revisions where post_id = 981 and md5(content) = v_old order by created_at desc limit 1;
  update public.posts set title = r.title, excerpt = r.excerpt, content = r.content, modified = timestamptz '2020-10-25 15:28:42+00' where id = 981;
end $$;
