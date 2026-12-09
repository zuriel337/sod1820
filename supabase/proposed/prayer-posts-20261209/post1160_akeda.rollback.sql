-- POST 1160 — ROLLBACK of post1160_akeda.apply.sql. PROPOSAL: NOT APPLIED. Separate explicit approval required.
-- Restores title, excerpt, content and modified from the canonical revision that holds the original row (content md5 556f11fdcdb62e655e223b6e75a51f67).
-- Refuses unless the live content is exactly the applied result (md5 a51fc13fb782f772eceaf04d6f691d53) and a matching original revision exists.
do $$
declare
  v_old constant text := '556f11fdcdb62e655e223b6e75a51f67';
  v_new constant text := 'a51fc13fb782f772eceaf04d6f691d53';
  v_cnt int; r record;
begin
  if (select md5(content) from public.posts where id = 1160 for update) is distinct from v_new then
    raise exception 'post 1160 is not the applied version, refusing';
  end if;
  select count(*) into v_cnt from public.post_revisions where post_id = 1160 and md5(content) = v_old;
  if v_cnt < 1 then raise exception 'no revision with the original content, refusing'; end if;
  select title, excerpt, content into r from public.post_revisions where post_id = 1160 and md5(content) = v_old order by created_at desc limit 1;
  update public.posts set title = r.title, excerpt = r.excerpt, content = r.content, modified = timestamptz '2017-08-27 23:38:58+00' where id = 1160;
end $$;
