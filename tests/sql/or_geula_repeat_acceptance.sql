-- Run only on a throwaway PostgreSQL database named og337_test. No real accounts, files, jobs or sends.
\set ON_ERROR_STOP on
do $$begin if current_database()<>'og337_test' or to_regclass('public.channel_updates') is not null
  then raise exception 'empty local og337_test only'; end if; end$$;
create schema storage;
create table storage.objects(bucket_id text,name text,metadata jsonb);
create table public.media_map(storage_key text unique,original_filename text,original_path text,reason text);
alter table public.media_map enable row level security;
create table public.channel_updates(id uuid primary key default gen_random_uuid(), channel text default 'or-geula',
  status text default 'live', image_url text, text text, credit text, contributor_id uuid, link_url text,
  page_only boolean default false, expires_at timestamptz, ext_msg_id text unique);
create function public.rd_is_admin() returns boolean language sql as $$select current_setting('test.admin',true)='yes'$$;
-- Existing trigger body, before the proposed change.
CREATE OR REPLACE FUNCTION public.hide_or_geula_1600_repeat_v1()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare object_path text; storage_bucket text; prefix constant text := 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/';
begin
 if new.id='b2deda9c-ecc9-47cd-be6f-0701d42c39c0'::uuid or not starts_with(coalesce(new.image_url,''),prefix) then return new; end if;
 object_path := split_part(substr(new.image_url,length(prefix)+1),'?',1);
 storage_bucket := split_part(object_path,'/',1);
 if storage_bucket in ('media','gallery') and exists(select 1 from storage.objects o where o.bucket_id=storage_bucket and o.name=substr(object_path,length(storage_bucket)+2) and o.metadata->>'size'='310510' and trim(both '"' from o.metadata->>'eTag')='bad520357da6e47d2863b857ba319190') then new.status := 'hidden'; end if;
 return new;
end $function$;

create trigger zz_or_geula_1600_repeat before insert or update of image_url,status,channel on public.channel_updates
for each row when(new.channel='or-geula' and new.status='live') execute function public.hide_or_geula_1600_repeat_v1();
-- Derive metadata fixtures from the pinned public manifest in apply.sql (psql runs this command locally).
\set seeds `sed -n '/^    (.*original\.jpg/ p; /^    (.*source\.jpg/ p' supabase/proposed/or-geula-repeat-20261213/apply.sql`
create temp table fixtures as select * from (values :seeds) as v(id,path,bytes,etag,sha);
insert into storage.objects select 'media',path,jsonb_build_object('size',bytes,'eTag',etag) from fixtures;
insert into public.channel_updates(id,image_url,text)
  select id::uuid,'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/'||path,'📷 עדכון' from fixtures;
insert into public.channel_updates(ext_msg_id,image_url,text)
  select 'older',image_url,'כיתוב אחר' from public.channel_updates where id='b2deda9c-ecc9-47cd-be6f-0701d42c39c0';
\ir ../../supabase/proposed/or-geula-repeat-20261213/apply.sql
do $$
declare a text; b text;
begin
  select image_url into strict a from public.channel_updates where ext_msg_id='older' and status='hidden';
  select image_url into strict b from public.channel_updates where id='18688e79-c0c0-46b5-b359-8b6b75c3c009';
  assert (select count(*)=17 from public.media_map);
  begin
    insert into public.media_map select 'other',original_filename,original_path,reason from public.media_map limit 1;
    raise exception 'two paths claimed the same digest';
  exception when unique_violation then null; end;
  insert into public.channel_updates(ext_msg_id,image_url,text) values
    ('repeat',a,'📷 עדכון'),('new',a,'חומר אחר'),('same',b,'📷 עדכון'),('distinct',b,'טקסט חדש'),
    ('spacing',b,'  טקסט   חדש '),('distinct2',b,'טקסט חדש לגמרי');
  assert (select count(*)=4 from public.channel_updates where ext_msg_id in ('repeat','new','same','spacing') and status='hidden');
  assert (select count(*)=2 from public.channel_updates where ext_msg_id in ('distinct','distinct2') and status='live');
  update public.channel_updates set status='live' where ext_msg_id='older';
  assert (select status='hidden' from public.channel_updates where ext_msg_id='older');
  perform set_config('test.admin','yes',true);
  update public.channel_updates set status='live' where ext_msg_id in ('older','repeat');
  assert (select status='live' from public.channel_updates where ext_msg_id='older');
  assert (select status='hidden' from public.channel_updates where ext_msg_id='repeat');
  assert (select status='hidden' from public.channel_updates where ext_msg_id='new');
  insert into public.channel_updates(ext_msg_id,channel,status,image_url,text) values('other','other','private',a,'כיתוב');
  assert (select status='private' from public.channel_updates where ext_msg_id='other');
  assert (select count(*)=17 from storage.objects);
end $$;
\ir ../../supabase/proposed/or-geula-repeat-20261213/rollback.sql
do $$begin
  assert (select md5(prosrc)='cf9dcffbc3f380d3732f19625b3d4a52' from pg_proc where oid='public.hide_or_geula_1600_repeat_v1()'::regprocedure);
  assert (select count(*)=17 from public.media_map);
  assert (select count(*)=25 from public.channel_updates);
  assert (select status='hidden' from public.channel_updates where ext_msg_id='new');
end $$;
select 'PASS unique media, separate publications, holds, explicit admin only, rollback';
