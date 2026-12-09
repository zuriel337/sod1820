-- POST 2602 — ROLLBACK of post2602_zivug-man.apply.sql. PROPOSAL: NOT APPLIED. Separate explicit approval required.
-- Restores title, excerpt, content and modified from the canonical revision that holds the original row (content md5 615b300438daefc62bde396ccc9786f7).
-- Refuses unless the live content is exactly the applied result (md5 cccf2d0abbdbdf32a2cd6576005103a0) and a matching original revision exists.
do $$
declare
  v_old constant text := '615b300438daefc62bde396ccc9786f7';
  v_new constant text := 'cccf2d0abbdbdf32a2cd6576005103a0';
  v_cnt int; r record;
begin
  if (select md5(content) from public.posts where id = 2602 for update) is distinct from v_new then
    raise exception 'post 2602 is not the applied version, refusing';
  end if;
  select count(*) into v_cnt from public.post_revisions where post_id = 2602 and md5(content) = v_old;
  if v_cnt < 1 then raise exception 'no revision with the original content, refusing'; end if;
  select title, excerpt, content into r from public.post_revisions where post_id = 2602 and md5(content) = v_old order by created_at desc limit 1;
  update public.posts set title = r.title, excerpt = r.excerpt, content = r.content, modified = timestamptz '2026-06-15 00:08:09.183542+00' where id = 2602;
end $$;
