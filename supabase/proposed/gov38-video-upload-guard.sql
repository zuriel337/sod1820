-- Proposal only. Deploy with agent-upload. No Storage mutations or public grants.
begin;
create unique index if not exists media_map_video_sha256
  on public.media_map(original_path) where reason='agent_video_sha256_v1';

-- Existing private media map holds one durable destination per digest.
-- A failed transport can retry the same path with a fresh ticket, never upsert.
create or replace function public.media_video_destination(p_destination text,p_sha256 text)
returns text language plpgsql security invoker set search_path='' as $$
declare destination text; digest_key text;
begin
  if p_destination is null or p_destination !~ '^(media|gallery)/[^?#]+$'
    or p_sha256 is null or p_sha256 !~ '^[a-f0-9]{64}$' then raise exception 'invalid video identity'; end if;
  digest_key := 'sha256:'||p_sha256;
  insert into public.media_map(storage_key,original_filename,original_path,reason)
    values(p_destination,split_part(p_destination,'/',-1),digest_key,'agent_video_sha256_v1')
    on conflict do nothing;
  select storage_key into strict destination from public.media_map
   where reason='agent_video_sha256_v1' and original_path=digest_key;
  if destination=p_destination then return 'write'; end if;
  return 'reuse_required';
end $$;
revoke all on function public.media_video_destination(text,text) from public,anon,authenticated;
grant execute on function public.media_video_destination(text,text) to service_role;

create or replace function public.agent_upload_video_destination(p_token text,p_sha256 text)
returns text language plpgsql security invoker set search_path='' as $$
declare t public.agent_upload_tickets%rowtype;
begin
  select * into strict t from public.agent_upload_tickets
   where token=p_token and consumed_at is not null and consumed_at >= now()-interval '15 minutes'
     and mime='video/mp4' and bucket in ('media','gallery') and not allow_overwrite
     and (sha256 is null or sha256=p_sha256);
  if p_sha256 is null or p_sha256 !~ '^[a-f0-9]{64}$' then raise exception 'invalid digest'; end if;
  return public.media_video_destination(t.bucket||'/'||t.path,p_sha256);
end $$;
revoke all on function public.agent_upload_video_destination(text,text) from public,anon,authenticated;
grant execute on function public.agent_upload_video_destination(text,text) to service_role;

-- Reserve the verified GOV38 source. A conflicting mapping aborts the transaction.
insert into public.media_map(storage_key,original_filename,original_path,reason)
values ('media/sod1820/2029/video/2026/12/a3ca89c1-8456-4d9c-a708-33f9d58165db/original.mp4',
 'original.mp4','sha256:c9b4480c6577c7359a6b414d9d6ef566cf31d21aebeef97fef96761af25c1140','agent_video_sha256_v1')
on conflict (storage_key) do nothing;
do $$begin
 if not exists(select 1 from public.media_map where reason='agent_video_sha256_v1'
   and storage_key='media/sod1820/2029/video/2026/12/a3ca89c1-8456-4d9c-a708-33f9d58165db/original.mp4'
   and original_path='sha256:c9b4480c6577c7359a6b414d9d6ef566cf31d21aebeef97fef96761af25c1140')
 then raise exception 'conflicting video identity'; end if;
end$$;
commit;
