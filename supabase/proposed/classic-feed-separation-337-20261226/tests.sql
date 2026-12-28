-- Behaviour of 10-apply-feed-filter.sql, after seed.sql. Every case prints PASS or FAIL.
\set QUIET on
\pset format unaligned
\pset tuples_only on
\o /dev/null
set search_path = c, public;
create function c.has(p_ids uuid[], p_id uuid) returns boolean language sql as $$ select p_id = any(p_ids) $$;
-- the gap this closes: before the apply the feed carried the place roots
select c.ok('before: a new place root was in the feed (the gap)', c.has(feed, post_new) and c.has(feed, number_new) and c.has(feed, topic_new) and c.has(feed, book_new) and c.has(feed, journey_new)) from pre, k;
-- the chat stays exactly as it was
select c.ok('chat: the old chat root stays', c.has(c.ids(), chat_old)) from k;
select c.ok('chat: the room root stays', c.has(c.ids(), room) and c.has(c.ids(), room_new)) from k;
select c.ok('chat: a new chat root stays', c.has(c.ids(), chat_new)) from k;
select c.ok('chat: a deleted chat root with a live reply stays as a tombstone', c.has(c.ids(), chat_gone)) from g;
-- the history: place roots written before the cut stay, with the classic discussion under them
select c.ok('history: the old post comment (with a reply written in the chat) stays', c.has(c.ids(), post_old)) from k;
select c.ok('history: the old number comment stays', c.has(c.ids(), number_old)) from k;
select c.ok('history: its reply is still there, approved, under it', exists (select 1 from public.research_contributions r where r.id = reply_old and r.parent_id = post_old and r.status = 'approved' and r.deleted_at is null)) from kids, k;
select c.ok('history: its reply count is unchanged in v2', (select reply_count from public.community_feed_page_v2(0, 100, 'newest') where id = (select post_old from k)) = post_old_replies) from pre;
-- the separation: place roots written after the cut are not in the chat feed
select c.ok('separation: no new place root in the feed: ' || n, not c.has(c.ids(), i)) from k, lateral (values ('post', post_new), ('number', number_new), ('topic', topic_new), ('book', book_new), ('journey', journey_new)) v(n, i);
select c.ok('separation: no new place root in v2 (the wrapper the app reads)', not (c.ids2() && array[post_new, number_new, topic_new, book_new, journey_new])) from k;
select c.ok('separation: a deleted place root with a live reply is not a tombstone in the chat', not c.has(c.ids(), place_gone)) from g;
select c.ok('separation: a pending or hidden place root stays out (as before)', not exists (select 1 from public.community_feed_page(0, 100, 'newest') f where f.body in ('ממתין: מקום', 'מוסתר: מקום')));
select c.ok('separation: the oldest-first order is filtered too', not (c.ids('oldest') && array[post_new, number_new, topic_new, book_new, journey_new])) from k;
select c.ok('separation: the total shrinks by exactly the five new place roots and the one place tombstone', c.total() = pre.total - 6) from pre;
select c.ok('separation: a reply is never a feed root, before or after', not c.has(c.ids(), reply_new) and not c.has(c.ids(), reply_old)) from kids;
-- nothing is lost
select c.ok('nothing deleted: every row is still in the table', (select count(*) from public.research_contributions) = pre.rows_n) from pre;
select c.ok('nothing changed in the rows of the places', exists (select 1 from public.research_contributions r where r.id = post_new and r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null)) from k;
select c.ok('the feed has the same chat rows as before, in the same order', (select array_agg(x) from unnest(c.ids()) x) = (select array_agg(x) from unnest(feed) with ordinality t(x, o) where x not in (select post_new from k union select number_new from k union select topic_new from k union select book_new from k union select journey_new from k union select place_gone from g))) from pre;
\o
select case when ok then 'PASS ' else 'FAIL ' end || name from c.r order by n;
