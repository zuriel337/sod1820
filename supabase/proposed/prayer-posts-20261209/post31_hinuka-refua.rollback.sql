-- POST 31 — ROLLBACK of post31_hinuka-refua.apply.sql. PROPOSAL: NOT APPLIED. Separate explicit approval required.
-- Restores title, excerpt, content and modified from the canonical revision that holds the original row (content md5 a55acb018f7de1599c70c3682efc29f5).
-- Refuses unless the live content is exactly the applied result (md5 907b0005b23594680ba3c30985861283) and a matching original revision exists.
do $$
declare
  v_old constant text := 'a55acb018f7de1599c70c3682efc29f5';
  v_new constant text := '907b0005b23594680ba3c30985861283';
  v_cnt int; r record;
begin
  if (select md5(content) from public.posts where id = 31 for update) is distinct from v_new then
    raise exception 'post 31 is not the applied version, refusing';
  end if;
  select count(*) into v_cnt from public.post_revisions where post_id = 31 and md5(content) = v_old;
  if v_cnt < 1 then raise exception 'no revision with the original content, refusing'; end if;
  select title, excerpt, content into r from public.post_revisions where post_id = 31 and md5(content) = v_old order by created_at desc limit 1;
  update public.posts set title = r.title, excerpt = r.excerpt, content = r.content, modified = timestamptz '2026-12-09 01:11:12.159434+00' where id = 31;
end $$;
