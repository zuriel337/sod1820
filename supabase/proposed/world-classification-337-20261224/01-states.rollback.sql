-- Undoes 01-states.sql. Refused while a row still uses it: roll back 03 and 02 first, and the intake function if it was released.
begin;
set local lock_timeout = '5s';
do $gate$ begin
  if to_regprocedure('public.admin_material_queue_v1(jsonb,integer,text)') is not null then raise exception 'roll back 03-desk first'; end if;
  if exists (select 1 from public.channel_updates where status in ('intake', 'merged') or private_reason is not null) or exists (select 1 from public.research_objects where private_reason is not null) then
    raise exception 'roll back 02-label first: rows still carry a new state or a reason';
  end if;
end $gate$;
do $patch$
declare src text; r record;
begin
  for r in select * from (values
    ('guard_group_source_status_hold_v1()', $a$if new.status not in ('live','intake') or new.status is null or new.private_reason is not null then$a$, $a$if new.status is distinct from 'live' then$a$, '4a289e60d08e4282265adac8b420877a'),
    ('group_source_media_publishable_v1(uuid)', $a$cu.status in ('live','private','intake') and cu.private_reason is null$a$, $a$cu.status in ('live','private')$a$, '045b06220acf5dcf0858364fdbc83221'),
    ('world_group_source_arrivals_v2(integer,timestamp with time zone)', $a$cu.status in ('live','private','intake') and cu.private_reason is null$a$, $a$cu.status in ('live','private')$a$, '3e736b69cde787e8cce20f19eb08753a'),
    ('admin_research_set_publication_v1(uuid,boolean,text)',
      $a$  IF p_publish AND (SELECT public.fn_research_private_reason_v1(o) FROM public.research_objects o WHERE o.id = p_id) IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'private_reason', 'id', p_id);
  END IF;

  v_after := CASE WHEN$a$, $a$  v_after := CASE WHEN$a$, '9d2769e82a65963ffb5bc79158747fd2')) x(f, a, b, h) loop
    src := pg_get_functiondef(('public.' || r.f)::regprocedure);
    execute replace(src, r.a, r.b);
    if md5(pg_get_functiondef(('public.' || r.f)::regprocedure)) <> r.h then raise exception 'rollback did not restore the exact text of %', r.f; end if;
  end loop;
end $patch$;
drop function public.fn_research_private_reason_v1(public.research_objects);
alter table public.channel_updates drop column private_reason;
alter table public.research_objects drop column private_reason;
commit;
