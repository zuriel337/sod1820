-- Reverses post31_verse_labels.apply.sql. PROPOSAL: NOT APPLIED. Needs its own explicit approval.
-- Guarded by the post-apply md5; restores the audited content exactly and the earlier modified time.
do $$
declare
  v_new constant text := 'a55acb018f7de1599c70c3682efc29f5';
  v_old constant text := '992f5a63f51d75263816767664619998';
  v_labels constant text[] := array['ט׳','י׳','י״א','י״ב','י״ג','י״ד','ט״ו','ט״ז','י״ז','י״ח','י״ט','כ׳'];
  v_cur text; i int;
begin
  select content into v_cur from public.posts where id = 31 for update;
  if v_cur is null or md5(v_cur) <> v_new then
    raise exception 'post 31 content is not the post-apply version (md5 %), refusing', md5(coalesce(v_cur,''));
  end if;
  for i in 1..12 loop
    if (length(v_cur) - length(replace(v_cur, '>פסוק ' || v_labels[i] || '</small>', ''))) <> length('>פסוק ' || v_labels[i] || '</small>') then
      raise exception 'label % is not unique, refusing', v_labels[i];
    end if;
    v_cur := replace(v_cur, '>פסוק ' || v_labels[i] || '</small>', '>פסוק \1</small>');
  end loop;
  if md5(v_cur) <> v_old then
    raise exception 'restored md5 % differs from the audited original, refusing', md5(v_cur);
  end if;
  update public.posts set content = v_cur, modified = '2026-11-23 05:29:03.41139+00' where id = 31;
end $$;
