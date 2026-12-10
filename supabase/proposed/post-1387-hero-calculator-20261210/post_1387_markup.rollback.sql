-- Rollback for post_1387_markup.apply.sql: restores the exact previous content from the revision the snapshot trigger kept (md5 a408462d...). Guard: the live content must still be the applied one.
do $rb$
declare prev text;
begin
  if (select md5(content) from public.posts where id = 1387) is distinct from '7f6809fee8c577168e00e81c2566d60b' then
    raise exception 'post 1387 is no longer the applied version; nothing was written';
  end if;
  select content into prev from public.post_revisions where post_id = 1387 and md5(content) = 'a408462dd0a8e0b9ca8d58c2b7c98b37' order by created_at desc limit 1;
  if prev is null then raise exception 'previous revision not found; nothing was written'; end if;
  update public.posts set content = prev where id = 1387;
end
$rb$;
