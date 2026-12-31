-- Removes the manual mark from the same ten posts, only where it is still the one that was written; every other tag stays.
begin;
update public.posts p set tags = array_remove(p.tags, '2029-dim5-room-' || r.room)
from (values
  (5066, 'mind'),
  (5079, 'mind'),
  (5085, 'mind'),
  (5130, 'mind'),
  (5133, 'mind'),
  (5134, 'universe'),
  (5142, 'universe'),
  (5061, 'connection'),
  (5073, 'connection'),
  (5163, 'connection')
) as r(id, room) where p.id = r.id;
commit;
