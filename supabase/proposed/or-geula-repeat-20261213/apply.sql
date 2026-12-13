-- Proposal only. Apply before updating wa-channel-ingest. No change to existing publications, storage, grants or notifications.
begin;
set local lock_timeout = '3s';
do $guard$
begin
  if (select md5(prosrc) from pg_proc where oid='public.hide_or_geula_1600_repeat_v1()'::regprocedure)
       is distinct from 'cf9dcffbc3f380d3732f19625b3d4a52'
     or not exists (select 1 from pg_trigger where tgrelid='public.channel_updates'::regclass
       and tgname='zz_or_geula_1600_repeat' and tgenabled='O' and tgfoid='public.hide_or_geula_1600_repeat_v1()'::regprocedure)
     or not (select relrowsecurity from pg_class where oid='public.media_map'::regclass)
  then raise exception 'Or Geula preconditions changed'; end if;
end $guard$;

-- Same private map as the video upload guard. The first message owns the immutable path.
create unique index if not exists media_map_wa_public_image_sha256 on public.media_map(original_path)
  where reason='wa_public_image_sha256_v1';

-- Public originals read back on 2026-12-13. Verify the row, path, current ETag and length before seeding its SHA-256.
do $seed$
declare r record;
begin
  if not exists (select 1 from pg_indexes where schemaname='public' and tablename='media_map'
    and indexname='media_map_wa_public_image_sha256' and indexdef like 'CREATE UNIQUE INDEX % (original_path) WHERE (reason = ''wa_public_image_sha256_v1''::text)') then
    raise exception 'Media map key changed';
  end if;
  for r in select * from (values
    ('18688e79-c0c0-46b5-b359-8b6b75c3c009','sod1820/2029/image/2026/11/4816c39e-a3bb-5d30-8d7f-720099808316/original.jpg',385881,'9a54e83e2ab126ae5399a446f4ad4a33','4ff6a6e8e894a3b30ba5f2ecfd9eaeee93d5576b0174db3c7dcc0ae0217284c7'),
    ('1e777c07-fb3b-446b-bd60-91a5bb94bd77','sod1820/2029/image/2026/11/5b34ff9a-7d84-5d45-8501-0dd3e54ff648/original.jpg',67039,'bc0dcf702c2e95960ffda127bb94a22c','0278225a5806dbdbe7cc6a4bed1171b56a7e5acf7d48dc4835dda76358179014'),
    ('272aac47-eb40-457d-b692-469214af0efc','sod1820/2029/image/2026/11/60d9484e-a60a-599e-9d4a-3b747fad085c/original.jpg',218112,'0bebfe22ceed2c40751f9075f4481dad','c6aa9c80126e9151c65242ced74606f0e116aa46642a77b541c8d3bb5ba1f877'),
    ('3d754a98-432a-406a-bb70-b337d95f2a37','sod1820/2029/image/2026/12/41d73564-59ee-56ed-af7f-71e5a9058bc5/original.jpg',10499,'6a50adf29347c57a1e2f19a0cfb95b81','ae2a1f74c83dc36ea77878e0911327bb4d154e6453f612072486552d66a1b78a'),
    ('3df18829-7e9b-4998-9c9a-0444fe77455c','sod1820/2029/image/2026/11/de2b0861-cfb2-5fa9-b916-0c52156413a2/original.jpg',315016,'cac672f8ce20397395513ea6fbc7bf92','bd45e7b4f9d0c04f348c31ddfe508a6df08ffc57d019feae12f341c60db68594'),
    ('4910e97c-4abc-4202-a7d6-c46e1a5451f0','sod1820/2029/image/2026/11/63913a51-a508-56e7-b1e4-fc1648049f64/original.jpg',70036,'8381f55579fc4361cc3aee2980db3db4','34236af8a0d7460969c92050231af0a1a28d38c6c8f11872d100340094d0c241'),
    ('4ec9ed64-c573-46f5-a6c8-4a6ada7677b8','sod1820/2029/image/2026/12/1b89ed23-d60c-509c-abeb-7ea537a5a3ee/original.jpg',232920,'7b150e98bfdd71776dd2fd22ee26df5c','c46c2eb8326fbb1405d9f84ddda5fe47723218c7c0228cec0ff57e1a88326ab9'),
    ('675e7652-e341-4854-ab46-e0bc2c4d1ddb','sod1820/2029/image/2026/12/b9fd8f39-91f2-53ff-824e-cb3527e0f930/original.jpg',255372,'4a4fd9d69fe20b741a9ae030a6bd0baa','1393fa6d3b8407217d493acf360de71522dbc67abcddfa96edc1a01bee933013'),
    ('86b3d947-fb9b-416c-a463-00efc296519c','sod1820/2029/image/2026/10/or-geula-election-noach-20261027/source.jpg',496991,'daba254595b3a66de3bde716962a4e5a','401c13f344aa185fa6933ba7af34065c2395b4efa79b5fe63f9057ef6986d69e'),
    ('a519bbdd-22fa-4f50-bb4d-00b9de10aa8b','sod1820/2029/image/2026/12/c186e1be-3aa2-5d8a-b3b1-cfa2dfd59557/original.jpg',262357,'b91475f12392b356af0746e84676c660','c2f92ee91e883ec6c04f95bb97af7b059f434a1ae38f5e9062f2b7f98746b1a2'),
    ('b2deda9c-ecc9-47cd-be6f-0701d42c39c0','sod1820/2029/image/2026/11/f92a4973-ee2b-50e6-9a18-25d59df7b91e/original.jpg',310510,'bad520357da6e47d2863b857ba319190','4176f20ae8eb9e530a91b17e96124ca11425019d8bde1443d49ed608e1ed6a6c'),
    ('bc4dd859-e224-4c94-8574-65cb46cf9183','sod1820/2029/image/2026/11/e685041e-9ee5-5369-8c65-d11042ac2858/original.jpg',20978,'03d3f7912ccd8e05c61e77aef5d63193','ad4492a212dd3d3fe81704db4a81166c8a9949f8d0335a4c4850c984f43f8b55'),
    ('c9eaa194-59d9-406e-aaef-0b045632974d','sod1820/2029/image/2026/11/336beb9a-dc1a-5ee7-892f-16cd534a6c1e/original.jpg',19502,'f9c1864d9c0d3a5bf6b4bc25428bef74','f65a98b0d365596ac69aa72e8019a87f3a5492d9a5e82e8ef8fb1386320555f8'),
    ('d4318c8e-b23a-4fc8-be03-d3b6f65d023b','sod1820/2029/image/2026/12/301b9958-7a07-54c6-8461-cde1740c03ed/original.jpg',377078,'2b2d00e638d8979d46019e57ebf402cf','8fbb24877e466852152f373b838f56f5b7f27020652b71882c9edcc3d29c6780'),
    ('e899fd5c-2c4f-4a34-a4e2-b9bf9ae7f963','sod1820/2029/image/2026/12/62f86157-6955-52fc-b797-df00f677ccc4/original.jpg',214147,'548214025ada4980ad7b279e8837ca79','111ff3e3e7388bad526fab522904af402b8045e80d8e9a14995365d3d445bf29'),
    ('f4905edf-e9d2-4c80-9802-cb236a4a6369','sod1820/2029/image/2026/12/83936e9f-1377-5be2-9364-65277522c99c/original.jpg',170509,'e8dc4a9f4a25bfc57e54e6cab999287e','15864623116a3cc9a638e188452a1c8f2bb962eaf37058b5849c3ec641711e82'),
    ('fd0341b3-a04c-487b-9580-9254719157ab','sod1820/2029/image/2026/11/d6fc0be6-228f-585f-8874-3d2b36a2bb42/original.jpg',346594,'915f612ff36d558e85c0686145adf756','ed4e4335c5d21d1ea6ccace4bdd2c61fe51e47aafbc53ea47a1e75928fd02473')
  ) as v(id, path, bytes, etag, sha) loop
    if not exists (
      select 1 from public.channel_updates c join storage.objects o on o.bucket_id='media' and o.name=r.path
      where c.id=r.id::uuid and c.channel='or-geula' and c.status='live' and c.page_only=false
        and (c.expires_at is null or c.expires_at>now())
        and split_part(c.image_url,'?',1)='https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/'||r.path
        and o.metadata->>'size'=r.bytes::text and trim(both '"' from o.metadata->>'eTag')=r.etag
    ) then raise exception 'Public original changed, refresh evidence for %',r.id; end if;
    insert into public.media_map(storage_key,original_filename,original_path,reason)
      values ('media/'||r.path,split_part(r.path,'/',-1),'sha256:'||r.sha,'wa_public_image_sha256_v1') on conflict do nothing;
    if not exists (select 1 from public.media_map where storage_key='media/'||r.path
      and original_path='sha256:'||r.sha and reason='wa_public_image_sha256_v1')
      then raise exception 'Media ownership differs for %',r.id; end if;
  end loop;
end $seed$;

-- Keep the existing BEFORE trigger. Its WHEN clause is live Or Geula only.
-- The protected recurring image stays on hold at intake, even with new words.
-- Only an explicit authenticated admin reveal of a distinct caption can release that occurrence.
create or replace function public.hide_or_geula_1600_repeat_v1()
returns trigger language plpgsql set search_path='' as $function$
declare
  prefix constant text := 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/';
  anchor constant uuid := 'b2deda9c-ecc9-47cd-be6f-0701d42c39c0';
  asset text;
  recurring boolean;
  caption text := btrim(regexp_replace(coalesce(new.text,''),'[[:space:]]+',' ','g'));
begin
  if new.id=anchor or not starts_with(coalesce(new.image_url,''),prefix) then return new; end if;
  asset := split_part(substr(new.image_url,length(prefix)+1),'?',1);
  if split_part(asset,'/',1) not in ('media','gallery') then return new; end if;
  recurring := asset='media/sod1820/2029/image/2026/11/f92a4973-ee2b-50e6-9a18-25d59df7b91e/original.jpg'
    or exists(select 1 from storage.objects o where o.bucket_id=split_part(asset,'/',1)
      and o.name=substr(asset,strpos(asset,'/')+1) and o.metadata->>'size'='310510'
      and trim(both '"' from o.metadata->>'eTag')='bad520357da6e47d2863b857ba319190');
  if not recurring and not starts_with(asset,'media/sod1820/2029/image/') then return new; end if;
  if recurring then
    if tg_op='INSERT' or caption in ('','📷 עדכון') then new.status:='hidden'; return new; end if;
    if old.status='live' and old.image_url=new.image_url and old.channel=new.channel then return new; end if;
    if old.status is distinct from 'hidden' or old.channel is distinct from new.channel
       or old.image_url is distinct from new.image_url or old.text is distinct from new.text
       or public.rd_is_admin() is not true then new.status:='hidden'; return new; end if;
  end if;

  -- Scope duplicate suppression to one channel, identical public media and the same source words.
  -- The ext_msg_id, author, credit and timestamp of every separate message remain intact.
  perform pg_advisory_xact_lock(hashtextextended(case when recurring then anchor::text else asset end,0));
  if exists (
    select 1 from public.channel_updates c
    where c.channel=new.channel and c.id<>new.id and c.status='live'
      and (c.expires_at is null or c.expires_at>now()) and c.page_only is not distinct from new.page_only
      and (split_part(c.image_url,'?',1)=prefix||asset or (recurring and (c.id=anchor or exists(
        select 1 from storage.objects o where o.bucket_id in ('media','gallery')
          and prefix||o.bucket_id||'/'||o.name=split_part(c.image_url,'?',1)
          and o.metadata->>'size'='310510' and trim(both '"' from o.metadata->>'eTag')='bad520357da6e47d2863b857ba319190'))))
      and btrim(regexp_replace(coalesce(c.text,''),'[[:space:]]+',' ','g'))=caption
      and c.credit is not distinct from new.credit and c.contributor_id is not distinct from new.contributor_id
      and c.link_url is not distinct from new.link_url
  ) then new.status:='hidden'; end if;
  return new;
end
$function$;
commit;
