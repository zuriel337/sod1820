-- Disposable PostgreSQL only. No production URL or data.
\set ON_ERROR_STOP on
\set follow_series_only true
\i tests/sql/follow_category_series_alignment_v1.sql
create table public.channel_updates (
  id uuid primary key, channel text, status text, page_only boolean, created_at timestamptz,
  expires_at timestamptz, seo_title text, text text, image_url text
);
create table public.qa_video_assets (
  public_id text, primary_source_type text, primary_source_id text, media_url text, asset_key text
);
create view public.video_media_assets_v1 as select * from public.qa_video_assets;
\i tests/fixtures/follow-or-geula-live-definition.sql
create trigger trg_or_geula_notify after insert on public.channel_updates for each row execute function public.notify_on_or_geula_update();
\i supabase/proposed/follow-or-geula-20261129/apply.sql
update notification_prefs set topics = array['channel:or-geula','series:messages-from-righteous'] where user_id='00000000-0000-4000-8000-000000000001';
update notification_prefs set topics = array['series:messages-from-righteous'] where user_id='00000000-0000-4000-8000-000000000002';
insert into qa_video_assets values
  ('25e378462b55298219e5f7562698bfa7','channel_update','9d4e6b80-f52b-4461-9231-ca30f37f0db9',
   'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/qa.mp4','qa-media');
insert into channel_updates values
  ('9d4e6b80-f52b-4461-9231-ca30f37f0db9','or-geula','pending',false,now(),null,'מסר מאושר',null,
   'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/qa.mp4'),
  ('11111111-1111-4111-8111-111111111111','or-geula','live',false,now(),null,null,'עדכון ערוץ בלבד',null),
  ('11111111-1111-4111-8111-111111111112','or-geula','live',true,now(),null,null,'מוחזק בדף בלבד',null),
  ('11111111-1111-4111-8111-111111111113','or-geula','live',false,now()-interval '3 hours',null,null,'היסטוריה',null),
  ('11111111-1111-4111-8111-111111111114','or-geula','live',false,now(),now()-interval '1 second',null,'פג תוקף',null);
select pg_temp.ok((select count(*) from user_notifications where kind='or_geula_new')=1,'pending does not notify');
update channel_updates set status='live' where id='9d4e6b80-f52b-4461-9231-ca30f37f0db9';
update channel_updates set status='live' where id='9d4e6b80-f52b-4461-9231-ca30f37f0db9';
select pg_temp.ok((select count(*) from user_notifications where kind='or_geula_new')=3,'exactly two approved receipts and one channel-only receipt');
select pg_temp.ok((select count(*) from user_notifications where kind='or_geula_new' and source_ref='9d4e6b80-f52b-4461-9231-ca30f37f0db9' and user_id='00000000-0000-4000-8000-000000000001')=1,'one receipt for channel + series');
select pg_temp.ok((select link from user_notifications where kind='or_geula_new' and user_id='00000000-0000-4000-8000-000000000002')='/video/25e378462b55298219e5f7562698bfa7','series-only follower reaches approved video');
select md5(pg_get_functiondef('public.notify_on_or_geula_update()'::regprocedure)) as or_geula_postimage;
\i supabase/proposed/follow-or-geula-20261129/rollback.sql
select pg_temp.ok(md5(pg_get_functiondef('public.notify_on_or_geula_update()'::regprocedure))='e65d78369f04c363b3e2857759a959fe','exact previous producer restored');
select pg_temp.ok((select count(*) from user_notifications where kind='or_geula_new')=3,'rollback preserves receipts');
