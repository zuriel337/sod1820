-- PROPOSAL, not applied. The ten posts whose computed room is not the room approved on 29.12.2026 get the manual mark, in their own tags and nowhere else.
-- "modified" is not touched, so no post moves in the updates list. A tag change on a public post sends no notification (notify_on_post_publish); it refreshes the ten post documents.
-- The same can be done by hand in the management centre: content, "מימד חמש: חדרי הסרטונים".
begin;
create temporary table rooms_337(id bigint primary key, room text not null) on commit drop;
insert into rooms_337 values
  (5066, 'mind'),
  (5079, 'mind'),
  (5085, 'mind'),
  (5130, 'mind'),
  (5133, 'mind'),
  (5134, 'universe'),
  (5142, 'universe'),
  (5061, 'connection'),
  (5073, 'connection'),
  (5163, 'connection');
do $do$
declare changed integer;
begin
  if exists (select 1 from rooms_337 r join public.posts p on p.id = r.id, unnest(p.tags) t where t like '2029-dim5-room-%') then raise exception 'a post already has a manual room'; end if;
  update public.posts p set tags = coalesce(p.tags, '{}') || ('2029-dim5-room-' || r.room) from rooms_337 r where p.id = r.id and 'מימד חמש' = any(p.categories);
  get diagnostics changed = row_count;
  if changed <> 10 then raise exception 'expected 10 posts, found %', changed; end if;
end $do$;
commit;
