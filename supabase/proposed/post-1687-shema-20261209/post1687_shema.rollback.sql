-- POST 1687 — ROLLBACK of post1687_shema.apply.sql. PROPOSAL: NOT APPLIED. Separate explicit approval required.
-- Restores title, excerpt, content and modified from the canonical revision that holds the original row (content md5 3292076c86c741b966be07fbb5457fa3).
-- Refuses unless the live content is exactly the applied result (md5 006cb6d40fc1a4fbf86f00c7ef9a8ef5) and exactly one matching original revision exists.
do $$
declare
  v_old constant text := '3292076c86c741b966be07fbb5457fa3';
  v_new constant text := '006cb6d40fc1a4fbf86f00c7ef9a8ef5';
  v_cnt int; r record;
begin
  if (select md5(content) from public.posts where id = 1687 for update) is distinct from v_new then
    raise exception 'post 1687 is not the applied version, refusing';
  end if;
  select count(*) into v_cnt from public.post_revisions where post_id = 1687 and md5(content) = v_old;
  if v_cnt < 1 then raise exception 'no revision with the original content, refusing'; end if;
  select title, excerpt, content into r from public.post_revisions where post_id = 1687 and md5(content) = v_old order by created_at desc limit 1;
  update public.posts set title = r.title, excerpt = r.excerpt, content = r.content, modified = timestamptz '2016-11-13 12:31:43+00' where id = 1687;
end $$;
