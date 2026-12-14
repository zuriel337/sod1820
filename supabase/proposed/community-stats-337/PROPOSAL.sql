-- 337 • PGlite fixture only. No migration, no independent writer, table, reward or public RPC.
-- The caller owns the test transaction and rolls it back.
do $fixture$ begin
  if current_setting('test.community_337', true) is distinct from 'isolated-fixture'
     or to_regclass('pg_temp.community_337_fixture') is null then
    raise exception 'isolated fixture required';
  end if;

  if exists (select 1 from public.contribution_events where metadata ? 'community_first_public_v1') then
    raise exception 'unexpected existing proof';
  end if;

-- The signed-in composer already emits contribution_posted for an approved reply
-- (including root messages). Imports via direct INSERT have no such receipt.
-- Keep proof on that event so a later moderation change / account erasure cannot
-- subtract from the total. Never infer a first approval time from created_at.
create index community_337_receipts on public.contribution_events(ref)
  where kind = 'contribution_posted' and source = 'community_2029'
    and metadata @> '{"auto":true,"intent":"תגובה"}';

create function public._community_337_mark(p_root uuid) returns void
language sql security definer set search_path = pg_catalog, public as $$
  with recursive affected(id) as (
    (select p_root where p_root is not null
     union all select id from public.research_contributions where p_root is null and origin = 'community_2029')
    union
    select r.id from public.research_contributions r join affected a on r.parent_id = a.id where p_root is not null
  ), eligible as (
    select r.id
    from affected f join public.research_contributions r on r.id = f.id
    where r.created_at > timestamptz '2026-10-31T07:40:40.267698+00:00'
      and r.origin = 'community_2029' and r.intent = 'תגובה'
      and r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null
      and exists (
        select 1 from public.contribution_events e
        where e.ref = r.id::text and e.kind = 'contribution_posted' and e.source = 'community_2029'
          and e.metadata @> '{"auto":true,"intent":"תגובה"}'
          and not e.metadata ? 'community_first_public_v1'
      )
      and (select bool_or(c.id = r.id) and bool_or(a.parent_id is null)
                  and bool_and(c.is_deleted is false and a.deleted_at is null
                    and a.thread_hidden_at is null and a.status is not distinct from 'approved'
                    and coalesce(a.origin in ('openweb','community_2029'),false))
           from public.community_message_context(r.id) c
           join public.research_contributions a on a.id = c.id)
  )
  update public.contribution_events e
     set metadata = e.metadata || '{"community_first_public_v1":true}'::jsonb
    from eligible r
   where e.ref = r.id::text and e.kind = 'contribution_posted' and e.source = 'community_2029'
     and e.metadata @> '{"auto":true,"intent":"תגובה"}'
     and not e.metadata ? 'community_first_public_v1';
$$;
revoke all on function public._community_337_mark(uuid) from public, anon, authenticated;

create function public._community_337_observe() returns trigger
language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if tg_table_name = 'contribution_events' then
    if new.ref ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' then
      perform public._community_337_mark(new.ref::uuid);
    end if;
  else
    perform public._community_337_mark(new.id);
  end if;
  return null;
end $$;
revoke all on function public._community_337_observe() from public, anon, authenticated;

create trigger community_337_publication after insert on public.contribution_events
  for each row when (new.kind = 'contribution_posted' and new.source = 'community_2029'
    and new.metadata @> '{"auto":true,"intent":"תגובה"}')
  execute function public._community_337_observe();
create trigger community_337_visible after update of status, deleted_at, thread_hidden_at, parent_id
  on public.research_contributions for each row
  when (new.status = 'approved' and new.deleted_at is null and new.thread_hidden_at is null)
  execute function public._community_337_observe();

-- Test reconciliation of provable, currently public native records only.
perform public._community_337_mark(null);

-- Simulate an additive key on the existing D1 JSON reader, preserving its other fields.
-- No user, ref, body, per-item breakdown, event metadata or exact timestamps of new posts.
declare
  original text := pg_get_functiondef('public.discovery_center_stats_v1()'::regprocedure);
  anchor text := $key$'generated_at', now(),$key$;
begin
  if cardinality(string_to_array(original,anchor)) <> 2 or original like '%community_publications%' then
    raise exception 'review D1 contract';
  end if;
  execute replace(original,anchor,anchor || $projection$
    'community_publications', jsonb_build_object(
      'version', 1, 'source', 'legacy_openweb_conversation',
      'after', '2026-10-31T07:40:40.267698+00:00',
      'first_publications', (select count(distinct ref) from public.contribution_events
        where kind = 'contribution_posted' and source = 'community_2029'
          and metadata @> '{"auto":true,"intent":"תגובה"}'
          and metadata @> '{"community_first_public_v1":true}')),
  $projection$);
end;
end $fixture$;
