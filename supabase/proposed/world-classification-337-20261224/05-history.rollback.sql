begin;
alter policy cu_public_read on public.channel_updates using (status = 'live' and (expires_at is null or expires_at > now()));
commit;
