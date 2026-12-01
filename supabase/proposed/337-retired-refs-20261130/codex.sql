-- Lock order: nodes first (versions.sql), then the two existing codex rows by id.
-- Row locks and hashes prevent either direction from overwriting a concurrent edit.
do $pointers$
declare
  applying constant boolean := current_setting('sod337.operation')='apply';
  p record;
  row_body text;
  next_body text;
begin
  if (select count(*) from pg_temp.codex_pointers) <> 2 then raise exception 'incomplete pointers'; end if;
  for p in select * from pg_temp.codex_pointers order by id loop
    select body into strict row_body from public.project_codex where id=p.id and slug=p.slug for update;
    if md5(row_body) is distinct from (case when applying then p.old_hash else p.new_hash end) then
      raise exception 'codex pointer drift: %',p.slug;
    end if;
    next_body := case when applying then replace(row_body,p.old_text,p.new_text)
                      else replace(row_body,p.new_text,p.old_text) end;
    if md5(next_body) is distinct from (case when applying then p.new_hash else p.old_hash end) then
      raise exception 'codex replacement mismatch: %',p.slug;
    end if;
    update public.project_codex set body=next_body where id=p.id and slug=p.slug;
  end loop;
end
$pointers$;
