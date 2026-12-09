-- PROPOSED — NOT APPLIED (337, 9.12.2026). DB change: requires explicit ZURIEL approval for the exact action and commit (CLAUDE.md §0.4).
-- D14/D15: community activity and research moves as COUNTS ONLY inside the existing admin_realtime_now payload (EXTEND_EXISTING; no new function, table or store).
--   community_visitors: distinct sod_id with a /community* path in the verified-human window `w` (same classifier as D13; a count, no identity returned).
--   community_messages_total / community_messages_last_hour: row counts of the canonical community message store, public.research_contributions
--     (origin in ('openweb','community_2029'), status='approved', not deleted, thread not hidden; the same predicate family as community_reply_counts).
--     No body, title, author, parent or per-user column is selected or returned (ZURIEL 8.12.2026: no message content, no writer, no per-user count).
--   D14, existing events only (no new instrumentation, no ingest change): number_link_opens / post_number_opens / panel_opens = event counts in window `w`,
--     number_link_visitors / post_number_visitors / panel_visitors = distinct sod_id. number_link_open (nav_2029) is any click on a /number/ link, post_number_open (entry_2029)
--     is the same from a post body, panel_open (nav_2029) is a navigation panel. None of them is a modal inside the number page: that event does not exist and is not created here.
-- Same admin gate and argument list. Cache key moves to v4 so a v3 payload is never served under the new payload shape. All v3 keys are kept.
-- Pins the live definition (md5 of pg_get_functiondef f39fa6b96c036cb03b99e21fbb056835, read 9.12.2026 after D13). Rollback: presence_community_d15.rollback.sql restores it.
begin;
do $guard$
begin
  if md5(pg_get_functiondef('public.admin_realtime_now(integer)'::regprocedure)) <> 'f39fa6b96c036cb03b99e21fbb056835' then
    raise exception 'admin_realtime_now is not the expected D13 definition (md5 %): stop, re-read the live definition', md5(pg_get_functiondef('public.admin_realtime_now(integer)'::regprocedure));
  end if;
end
$guard$;

create or replace function public.admin_realtime_now(p_minutes integer default 5)
returns jsonb language plpgsql security definer set search_path to 'public' as $function$
declare v_key text := 'admin_realtime_now_v4:'||p_minutes; v_payload jsonb; v_on boolean := public._analytics_cache_on();
begin
  if not exists (select 1 from public.users where id = auth.uid() and role = 'admin') then raise exception 'not authorized'; end if;
  if v_on then
    select public.analytics_cache_get_v1(v_key, 'admin_realtime_now') into v_payload;
    if v_payload is not null then return v_payload; end if;
  end if;
  with cls as materialized (
      select session_id, clean_classification from public.fn_ti_clean_classification((now() at time zone 'Asia/Jerusalem')::date - 1, (now() at time zone 'Asia/Jerusalem')::date)),
  recent as materialized (
      select e.sod_id, e.ts, e.surface, e.event_type, e.path, c.clean_classification
      from public.events e left join cls c on c.session_id = e.session_id
      where e.ts >= now() - (greatest(p_minutes, 30) || ' minutes')::interval and e.ts <= now()
        and e.sod_id is not null and not e.is_bot
        and coalesce(e.props->>'_measurement_verified','') = '2'
        and e.surface not in ('performance','arrival')
        and coalesce(c.clean_classification,'unknown') <> 'bot'),
  w as (select * from recent where ts >= now() - (p_minutes || ' minutes')::interval)
  select jsonb_build_object(
    'minutes', p_minutes,
    'source', 'events_canonical_v1',
    'now_visitors', (select count(distinct sod_id) from w),
    'now_views', (select count(*) from w where surface = 'page' and event_type = 'view'),
    'now_events', (select count(*) from w),
    'now_human', (select count(distinct sod_id) from w where clean_classification = 'human'),
    'last30_visitors', (select count(distinct sod_id) from recent where ts >= now() - interval '30 minutes'),
    'in_page_active', (select count(distinct sod_id) from w where surface in ('activity_2029','calculator_2029','calc_outcome_2029','els')),
    'community_visitors', (select count(distinct sod_id) from w where path like '/community%'),
    'community_messages_total', (select count(*) from public.research_contributions c where c.origin in ('openweb','community_2029') and c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null),
    'community_messages_last_hour', (select count(*) from public.research_contributions c where c.origin in ('openweb','community_2029') and c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null and c.created_at >= now() - interval '1 hour'),
    'number_link_opens', (select count(*) from w where event_type = 'number_link_open'),
    'number_link_visitors', (select count(distinct sod_id) from w where event_type = 'number_link_open'),
    'post_number_opens', (select count(*) from w where event_type = 'post_number_open'),
    'post_number_visitors', (select count(distinct sod_id) from w where event_type = 'post_number_open'),
    'panel_opens', (select count(*) from w where event_type = 'panel_open'),
    'panel_visitors', (select count(distinct sod_id) from w where event_type = 'panel_open'),
    'top_paths', coalesce((select jsonb_agg(jsonb_build_object('path', path, 'n', n) order by n desc)
        from (select path, count(distinct sod_id) n from w where path is not null group by path order by n desc limit 5) p), '[]'::jsonb)
  ) into v_payload;
  if v_on then
    insert into public.analytics_cache(cache_key,payload,computed_at) values (v_key,v_payload,now())
    on conflict (cache_key) do update set payload=excluded.payload, computed_at=now();
  end if;
  return v_payload;
end; $function$;

commit;
