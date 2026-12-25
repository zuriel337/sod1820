-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA (CLAUDE.md 0.4). Task 337, 24.12.2026.
-- File 1 of the classification repair: "waiting" and "private" stop being the same word.
--   private_reason   on a message and on a finding: why it is private, from a closed list. Empty = not private, only not opened yet.
--                    A row with a reason cannot be public: the database refuses, whoever writes (a person, an agent, a bulk action, a restoration).
--   'intake'         a message state: waiting for processing. It is read by no visitor, exactly like 'private' today; only the name is true.
--   'merged'         a message state: a picture row whose content is carried by its text row (nine rows, file 02).
-- Nothing is opened, no row changes, no grant and no read policy changes in this file. New rows keep today's behaviour until the intake function is released.
-- The three functions below keep their text; each is patched in one exact place, after its fingerprint is checked.
begin;
set local lock_timeout = '5s';
do $gate$ declare r record; begin
  for r in select * from (values
    ('guard_group_source_status_hold_v1()', '4a289e60d08e4282265adac8b420877a'),
    ('group_source_media_publishable_v1(uuid)', '045b06220acf5dcf0858364fdbc83221'),
    ('world_group_source_arrivals_v2(integer,timestamp with time zone)', '3e736b69cde787e8cce20f19eb08753a'),
    ('admin_research_set_publication_v1(uuid,boolean,text)', '9d2769e82a65963ffb5bc79158747fd2')) x(f, h) loop
    if to_regprocedure('public.' || r.f) is null or md5(pg_get_functiondef(('public.' || r.f)::regprocedure)) <> r.h then raise exception 'drift: % changed since 24.12.2026', r.f; end if;
  end loop;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and column_name = 'private_reason' and table_name in ('channel_updates', 'research_objects')) then
    raise exception 'private_reason already exists';
  end if;
end $gate$;

alter table public.channel_updates add column private_reason text;
alter table public.research_objects add column private_reason text;
comment on column public.channel_updates.private_reason is 'Why this message is private: personal, life_journey, confidential_source, private_conversation, hide_request. Empty = not private (graph_privacy_foundation_law v2).';
comment on column public.research_objects.private_reason is 'Why this finding is private: personal, life_journey, confidential_source, private_conversation, hide_request. Empty = not private (graph_privacy_foundation_law v2).';
alter table public.channel_updates add constraint channel_updates_private_reason_check
  check (private_reason is null or private_reason in ('personal', 'life_journey', 'confidential_source', 'private_conversation', 'hide_request') and status in ('private', 'hidden', 'off')) not valid;
alter table public.research_objects add constraint research_objects_private_reason_check
  check (private_reason is null or private_reason in ('personal', 'life_journey', 'confidential_source', 'private_conversation', 'hide_request') and privacy_scope <> 'public') not valid;
alter table public.channel_updates validate constraint channel_updates_private_reason_check;
alter table public.research_objects validate constraint research_objects_private_reason_check;

-- The one answer to "is this finding private, and why": the recorded reason, or a personal mark the row already carries. Internal.
create function public.fn_research_private_reason_v1(r public.research_objects)
returns text language sql stable
as $function$
  select coalesce(r.private_reason,
    case when r.meta #>> '{ext,personal_scope,scope}' = 'person_only' or r.source in ('family_input', 'user_supplied_private_name_research') then 'personal'
         when r.source_ref ~ '^[0-9]+@(c\.us|s\.whatsapp\.net|lid)' then 'private_conversation' end)
$function$;
revoke all on function public.fn_research_private_reason_v1(public.research_objects) from public, anon, authenticated;

do $patch$
declare src text; r record;
begin
  for r in select * from (values
    -- the marker of a group message is closed when the message leaves view, not when it is renamed from 'private' to 'intake'
    ('guard_group_source_status_hold_v1()', $a$if new.status is distinct from 'live' then$a$, $a$if new.status not in ('live','intake') or new.status is null or new.private_reason is not null then$a$),
    ('group_source_media_publishable_v1(uuid)', $a$cu.status in ('live','private')$a$, $a$cu.status in ('live','private','intake') and cu.private_reason is null$a$),
    ('world_group_source_arrivals_v2(integer,timestamp with time zone)', $a$cu.status in ('live','private')$a$, $a$cu.status in ('live','private','intake') and cu.private_reason is null$a$),
    ('admin_research_set_publication_v1(uuid,boolean,text)', $a$  v_after := CASE WHEN$a$,
      $a$  IF p_publish AND (SELECT public.fn_research_private_reason_v1(o) FROM public.research_objects o WHERE o.id = p_id) IS NOT NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'private_reason', 'id', p_id);
  END IF;

  v_after := CASE WHEN$a$)) x(f, a, b) loop
    src := pg_get_functiondef(('public.' || r.f)::regprocedure);
    if length(src) - length(replace(src, r.a, '')) <> length(r.a) then raise exception 'anchor is not unique in %', r.f; end if;
    execute replace(src, r.a, r.b);
  end loop;
end $patch$;
commit;
