-- Seed for the local check: rows on a throwaway database that holds the verbatim live definitions. Run BEFORE the apply; it records what the unfiltered feed returned.
\set QUIET on
\pset format unaligned
\pset tuples_only on
create schema c; create table c.r(n serial, name text, ok boolean);
\o /dev/null
set search_path = c, public;
create function c.ok(a text, b boolean) returns void language sql as $$ insert into c.r(name, ok) values (a, coalesce(b, false)) $$;
create function c.ins(p_body text, p_ttype text, p_tid text, p_origin text, p_parent uuid, p_created timestamptz, p_status text default 'approved') returns uuid language sql as $$
  insert into public.research_contributions(author_name, origin, status, body, target_type, target_id, parent_id, created_at)
  values ('x', p_origin, p_status, p_body, p_ttype, p_tid, p_parent, p_created) returning id $$;
create function c.ids(p_sort text default 'newest') returns uuid[] language sql as $$ select coalesce(array_agg(id), '{}') from public.community_feed_page(0, 100, p_sort) $$;
create function c.ids2() returns uuid[] language sql as $$ select coalesce(array_agg(id), '{}') from public.community_feed_page_v2(0, 100, 'newest') $$;
create function c.total() returns bigint language sql as $$ select max(total_count) from public.community_feed_page(0, 100, 'newest') $$;
create table c.k as select
  c.ins('שורש ותיק של הצ׳אט', null, null, 'openweb', null, '2026-01-10 10:00+00') chat_old,
  c.ins('שורש חדר הקהילה', 'home', 'community', 'community_2029', null, '2026-12-01 10:00+00') room,
  c.ins('תגובת פוסט ותיקה', 'post', '5147', 'community_2029', null, '2026-11-29 15:00+00') post_old,
  c.ins('תגובת מספר ותיקה', 'number', '9', 'community_2029', null, '2026-12-16 21:00+00') number_old,
  c.ins('תגובת פוסט חדשה', 'post', '5200', 'community_2029', null, '2026-12-26 08:00+00') post_new,
  c.ins('תגובת מספר חדשה', 'number', '77', 'community_2029', null, '2026-12-27 08:00+00') number_new,
  c.ins('תגובת נושא חדשה', 'topic', 'tiferet', 'community_2029', null, '2026-12-27 09:00+00') topic_new,
  c.ins('תגובת ספר חדשה', 'book', 'ahavat-torah', 'community_2029', null, '2026-12-27 09:30+00') book_new,
  c.ins('תגובת מסע חדשה', 'journey', 'jr#st-1', 'community_2029', null, '2026-12-27 10:00+00') journey_new,
  c.ins('שורש צ׳אט חדש', null, null, 'openweb', null, '2026-12-27 11:00+00') chat_new,
  c.ins('שורש חדר חדש', 'home', 'community', 'community_2029', null, '2026-12-27 12:00+00') room_new;
create table c.kids as select
  c.ins('תשובה בצ׳אט לתגובת פוסט ותיקה', 'home', 'community', 'community_2029', (select post_old from k), '2026-11-29 16:00+00') reply_old,
  c.ins('תשובה לתגובת פוסט חדשה', 'post', '5200', 'community_2029', (select post_new from k), '2026-12-27 13:00+00') reply_new;
-- a deleted new place root with a live reply, a deleted chat root with a live reply, a pending new place root, a hidden new place root
insert into public.research_contributions(author_name, origin, status, body, target_type, target_id, created_at, deleted_at)
  values ('x', 'community_2029', 'approved', 'נמחק: מקום', 'post', '5300', '2026-12-27 14:00+00', '2026-12-27 15:00+00'),
         ('x', 'openweb', 'approved', 'נמחק: צ׳אט', null, null, '2026-12-27 14:10+00', '2026-12-27 15:10+00');
create table c.g as select (select id from public.research_contributions where body = 'נמחק: מקום') place_gone, (select id from public.research_contributions where body = 'נמחק: צ׳אט') chat_gone;
select c.ins('תשובה חיה תחת מחוק (מקום)', 'post', '5300', 'community_2029', place_gone, '2026-12-27 14:30+00') from g;
select c.ins('תשובה חיה תחת מחוק (צ׳אט)', null, null, 'openweb', chat_gone, '2026-12-27 14:40+00') from g;
select c.ins('ממתין: מקום', 'post', '5301', 'community_2029', null, '2026-12-27 16:00+00', 'pending');
insert into public.research_contributions(author_name, origin, status, body, target_type, target_id, created_at, thread_hidden_at) values ('x', 'community_2029', 'approved', 'מוסתר: מקום', 'post', '5302', '2026-12-27 16:10+00', now());
create table c.pre as select c.ids() feed, c.ids2() feed2, c.total() total, (select count(*) from public.research_contributions) rows_n,
  (select reply_count from public.community_feed_page_v2(0, 100, 'newest') where id = (select post_old from k)) post_old_replies;
\o
