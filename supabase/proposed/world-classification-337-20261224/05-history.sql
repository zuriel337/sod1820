-- PROPOSAL ONLY. NOT APPLIED. CHANGES A READ PERMISSION: needs its own explicit ZURIEL approval. Independent of files 01 to 04.
-- File 5: the end of a message's time in "now" stops hiding the message itself, in the two public research groups only.
-- Today cu_public_read closes a live message the moment its time ends, so its page, its researcher and its findings lose their source.
-- After: a live message of torat-haremez or gilui-yomi stays readable as history. Announcements of the site and or-geula keep today's rule.
-- The "now" panels do not change: every reader that shows current messages filters the end time by itself (README, "expiry").
begin;
do $run$ begin
  if (select pg_get_expr(polqual, polrelid) from pg_policy where polrelid = 'public.channel_updates'::regclass and polname = 'cu_public_read')
     is distinct from '((status = ''live''::text) AND ((expires_at IS NULL) OR (expires_at > now())))' then raise exception 'drift: cu_public_read changed since 24.12.2026'; end if;
end $run$;
alter policy cu_public_read on public.channel_updates
  using (status = 'live' and (expires_at is null or expires_at > now() or channel in ('torat-haremez', 'gilui-yomi')));
commit;
