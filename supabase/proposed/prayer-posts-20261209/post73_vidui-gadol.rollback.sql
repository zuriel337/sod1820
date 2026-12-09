-- POST 73 — ROLLBACK of post73_vidui-gadol.apply.sql. PROPOSAL: NOT APPLIED. Separate explicit approval required.
-- Restores title, excerpt, content and modified from the canonical revision that holds the original row (content md5 85e27679fbb63bd164f7b7dd7b9bdac2).
-- Refuses unless the live content is exactly the applied result (md5 c28224dbe23a6e78084e59733121728f) and a matching original revision exists.
do $$
declare
  v_old constant text := '85e27679fbb63bd164f7b7dd7b9bdac2';
  v_new constant text := 'c28224dbe23a6e78084e59733121728f';
  v_cnt int; r record;
begin
  if (select md5(content) from public.posts where id = 73 for update) is distinct from v_new then
    raise exception 'post 73 is not the applied version, refusing';
  end if;
  select count(*) into v_cnt from public.post_revisions where post_id = 73 and md5(content) = v_old;
  if v_cnt < 1 then raise exception 'no revision with the original content, refusing'; end if;
  select title, excerpt, content into r from public.post_revisions where post_id = 73 and md5(content) = v_old order by created_at desc limit 1;
  update public.posts set title = r.title, excerpt = r.excerpt, content = r.content, modified = timestamptz '2024-12-12 18:40:17+00' where id = 73;
end $$;
