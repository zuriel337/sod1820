-- POST 2603 — ROLLBACK of post2603_zivug-woman.apply.sql. PROPOSAL: NOT APPLIED. Separate explicit approval required.
-- Restores title, excerpt, content and modified from the canonical revision that holds the original row (content md5 48d5842c67a1a618df5378dd32e6d1da).
-- Refuses unless the live content is exactly the applied result (md5 f2e478bd722d5818a29448d081768dbc) and a matching original revision exists.
do $$
declare
  v_old constant text := '48d5842c67a1a618df5378dd32e6d1da';
  v_new constant text := 'f2e478bd722d5818a29448d081768dbc';
  v_cnt int; r record;
begin
  if (select md5(content) from public.posts where id = 2603 for update) is distinct from v_new then
    raise exception 'post 2603 is not the applied version, refusing';
  end if;
  select count(*) into v_cnt from public.post_revisions where post_id = 2603 and md5(content) = v_old;
  if v_cnt < 1 then raise exception 'no revision with the original content, refusing'; end if;
  select title, excerpt, content into r from public.post_revisions where post_id = 2603 and md5(content) = v_old order by created_at desc limit 1;
  update public.posts set title = r.title, excerpt = r.excerpt, content = r.content, modified = timestamptz '2026-06-15 00:08:09.183542+00' where id = 2603;
end $$;
