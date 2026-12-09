-- POST 192 — ROLLBACK of post192_refua-gross.apply.sql. PROPOSAL: NOT APPLIED. Separate explicit approval required.
-- Restores title, excerpt, content and modified from the canonical revision that holds the original row (content md5 280c1838e0b6ae2850c7731138ee77e0).
-- Refuses unless the live content is exactly the applied result (md5 9ce33c24cededd8915d86c445acadff1) and a matching original revision exists.
do $$
declare
  v_old constant text := '280c1838e0b6ae2850c7731138ee77e0';
  v_new constant text := '9ce33c24cededd8915d86c445acadff1';
  v_cnt int; r record;
begin
  if (select md5(content) from public.posts where id = 192 for update) is distinct from v_new then
    raise exception 'post 192 is not the applied version, refusing';
  end if;
  select count(*) into v_cnt from public.post_revisions where post_id = 192 and md5(content) = v_old;
  if v_cnt < 1 then raise exception 'no revision with the original content, refusing'; end if;
  select title, excerpt, content into r from public.post_revisions where post_id = 192 and md5(content) = v_old order by created_at desc limit 1;
  update public.posts set title = r.title, excerpt = r.excerpt, content = r.content, modified = timestamptz '2023-05-18 17:22:00+00' where id = 192;
end $$;
