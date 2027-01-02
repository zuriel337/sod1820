-- POST 31 — verse labels "פסוק \1" -> ט׳..כ׳ (Isaiah 38:9-20). PROPOSAL: NOT APPLIED.
-- Requires a separate explicit ZURIEL approval for this exact file (sha256 in the PR).
-- Self-guarded: refuses unless the live content is exactly the audited one (md5), and
-- verifies the result md5 before it writes. A mismatch raises and nothing changes.
-- Touches posts.content and posts.modified for id=31 only. URL (slug), title, media: untouched.
do $$
declare
  v_old constant text := '992f5a63f51d75263816767664619998';  -- audited live content, 13735 chars
  v_new constant text := 'a55acb018f7de1599c70c3682efc29f5';  -- expected result, 13744 chars
  v_labels constant text[] := array['ט׳','י׳','י״א','י״ב','י״ג','י״ד','ט״ו','ט״ז','י״ז','י״ח','י״ט','כ׳'];
  v_cur text; v_parts text[]; v_out text := ''; i int;
begin
  select content into v_cur from public.posts where id = 31 for update;
  if v_cur is null or md5(v_cur) <> v_old then
    raise exception 'post 31 content is not the audited version (md5 %), refusing', md5(coalesce(v_cur,''));
  end if;
  v_parts := string_to_array(v_cur, 'פסוק \1');
  if array_length(v_parts, 1) <> 13 then
    raise exception 'expected exactly 12 literal labels, found %', array_length(v_parts, 1) - 1;
  end if;
  for i in 1..13 loop
    v_out := v_out || v_parts[i] || case when i <= 12 then 'פסוק ' || v_labels[i] else '' end;
  end loop;
  if md5(v_out) <> v_new then
    raise exception 'computed result md5 % differs from the audited expectation, refusing', md5(v_out);
  end if;
  update public.posts set content = v_out, modified = now() where id = 31;
end $$;
