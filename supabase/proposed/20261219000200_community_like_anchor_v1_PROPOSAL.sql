-- PROPOSAL ONLY — NOT APPLIED. CLAUDE.md §0.4: needs ZURIEL's explicit approval for exactly these statements.
-- Task 337, owner decision 19.12 (option א): an INVISIBLE technical like-anchor, so a message can be liked before its first comment.
--
-- Existing infrastructure only: the like is the existing toggle_contribution_reaction ('community-registered-like:on', row id) and the
-- existing community_named_likes table; the anchor is one research_contributions ROOT row (origin community_2029, which the toggle requires
-- for named likes) carrying the marker research_state = 'like_anchor', empty body, no author, no media. A technical anchor is told apart from
-- a deleted message by that marker, never by emptiness (deleted_at stays NULL while it is live).
--   • not in the stream: community_feed_page / community_stream_projection / community_replies_page / community_reply_counts /
--     community_thread_updates all skip empty bodies (verified by reading their definitions); the client discussion reader excludes the marker.
--   • not in a thread: the client never renders it as a message; it shows only the like control bound to the anchor id.
--   • not counted: the three counters that count rows without a body guard (admin_realtime_now, fn_ti_activity_pulse2029, fn_ti_domain_actions2029)
--     get one added predicate (research_state <> 'like_anchor'), asserted by exact replacement counts. community_standing_v1 counts by author
--     (the anchor has none). Any other consumer is covered by the post-apply checks below; a missed one is a one-line fix, never a data loss.
--   • no duplicate anchors, also on parallel clicks: advisory lock per target + a partial unique index (the database refuses a second live anchor).
--   • first comment: it is published by the normal composer (all existing gates) as a real root; community_anchor_merge_v1 then moves the anchor's
--     likes onto that existing root (named-like rows moved, counters added, emoji arrays unioned) and retires the anchor (deleted_at). If a real root
--     already exists, community_like_anchor_v1 returns THAT root and no anchor is created.
-- Dislikes are not offered on an anchor (per-message receipts cannot move); they are not merged.

-- (1) One live anchor per target.
create unique index if not exists research_contributions_like_anchor_uq
  on public.research_contributions (target_type, target_id)
  where research_state = 'like_anchor' and parent_id is null and deleted_at is null;

-- (2) Return, or create, the root that holds likes for a publicly admitted target (signed-in, non-anonymous accounts only).
create or replace function public.community_like_anchor_v1(p_target_type text, p_target_id text)
returns jsonb language plpgsql security definer set search_path to 'public','pg_temp' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_ok boolean := false; v_ts timestamptz; v_anchor boolean := false;
begin
  if v_uid is null or coalesce(auth.jwt()->>'is_anonymous','false') = 'true'
     or not exists (select 1 from public.users u where u.id = v_uid) then
    raise exception 'community_account_required';
  end if;
  if p_target_type = 'inbound_email' and p_target_id ~ '^\d{1,12}$' then
    -- Re-prove admission with the public reader itself (no second copy of the admission rules).
    select e.received_at into v_ts from public.inbound_emails e where e.id = p_target_id::bigint;
    v_ok := v_ts is not null and exists (select 1 from public.community_mail_arrivals_v1(40, v_ts + interval '1 microsecond') a where a.id = p_target_id::bigint);
  elsif p_target_type = 'channel_update' and p_target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    -- Re-prove admission with the same readers the page shows (no second copy of the admission rules): a group message through its public
    -- reader (which also covers its held/private/expired rules), a reality-code message as the page's own public read of that channel.
    select c.created_at into v_ts from public.channel_updates c where c.id = p_target_id::uuid;
    v_ok := v_ts is not null and (
      exists (select 1 from public.community_group_source_arrivals_v1(40, v_ts + interval '1 microsecond') a where a.id = p_target_id::uuid)
      or exists (select 1 from public.channel_updates c where c.id = p_target_id::uuid and c.status = 'live' and coalesce(c.page_only,false) = false
                 and (c.expires_at is null or c.expires_at > now()) and c.channel = 'reality-code' and c.group_source_intake_public is not true));
  end if;
  if not v_ok then raise exception 'not found'; end if;
  perform pg_advisory_xact_lock(hashtextextended('like_anchor:' || p_target_type || ':' || p_target_id, 0));
  -- The existing real root of the discussion wins: the like belongs to it.
  select r.id into v_id from public.research_contributions r
   where r.origin = 'community_2029' and r.target_type = p_target_type and r.target_id = p_target_id and r.parent_id is null
     and r.research_state <> 'like_anchor' and r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null
     and length(btrim(coalesce(r.body,''))) > 0
   order by r.created_at, r.id limit 1;
  if v_id is null then
    v_anchor := true;
    select r.id into v_id from public.research_contributions r
     where r.target_type = p_target_type and r.target_id = p_target_id and r.parent_id is null
       and r.research_state = 'like_anchor' and r.deleted_at is null limit 1;
    if v_id is null then
      insert into public.research_contributions (origin, intent, research_state, status, target_type, target_id, parent_id, body, media)
      values ('community_2029', 'תגובה', 'like_anchor', 'approved', p_target_type, p_target_id, null, '', '[]'::jsonb)
      on conflict (target_type, target_id) where research_state = 'like_anchor' and parent_id is null and deleted_at is null do nothing
      returning id into v_id;
      if v_id is null then
        select r.id into v_id from public.research_contributions r
         where r.target_type = p_target_type and r.target_id = p_target_id and r.parent_id is null
           and r.research_state = 'like_anchor' and r.deleted_at is null limit 1;
      end if;
    end if;
  end if;
  return jsonb_build_object('id', v_id, 'anchor', v_anchor);
end $$;
revoke all on function public.community_like_anchor_v1(text, text) from public, anon;
grant execute on function public.community_like_anchor_v1(text, text) to authenticated, service_role;

-- (3) After a real first root exists: move the anchor's likes onto it and retire the anchor. Idempotent; any signed-in account may call it.
create or replace function public.community_anchor_merge_v1(p_target_type text, p_target_id text)
returns boolean language plpgsql security definer set search_path to 'public','pg_temp' as $$
declare v_uid uuid := auth.uid(); v_anchor public.research_contributions; v_root public.research_contributions; v_moved int := 0; v_dups int := 0; v_keys jsonb := '{}'::jsonb; k text;
begin
  if v_uid is null or coalesce(auth.jwt()->>'is_anonymous','false') = 'true' then raise exception 'community_account_required'; end if;
  perform pg_advisory_xact_lock(hashtextextended('like_anchor:' || p_target_type || ':' || p_target_id, 0));
  select * into v_anchor from public.research_contributions r
   where r.target_type = p_target_type and r.target_id = p_target_id and r.parent_id is null and r.research_state = 'like_anchor' and r.deleted_at is null
   for update;
  if not found then return false; end if;
  select * into v_root from public.research_contributions r
   where r.origin = 'community_2029' and r.target_type = p_target_type and r.target_id = p_target_id and r.parent_id is null
     and r.research_state <> 'like_anchor' and r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null
     and length(btrim(coalesce(r.body,''))) > 0
   order by r.created_at, r.id limit 1 for update;
  if not found then return false; end if;
  with moved as (
    update public.community_named_likes l set contribution_id = v_root.id
     where l.contribution_id = v_anchor.id
       and not exists (select 1 from public.community_named_likes o where o.contribution_id = v_root.id and o.user_id = l.user_id)
    returning 1)
  select count(*) into v_moved from moved;
  with d as (delete from public.community_named_likes where contribution_id = v_anchor.id returning 1)   -- accounts already on the root
  select count(*) into v_dups from d;
  v_keys := coalesce(v_root.reactions, '{}'::jsonb);
  for k in select jsonb_object_keys(coalesce(v_anchor.reactions, '{}'::jsonb)) loop
    if k = 'community_likes' then
      v_keys := jsonb_set(v_keys, '{community_likes}', to_jsonb(greatest(coalesce((v_keys->>'community_likes')::bigint,0),0)
                + greatest(coalesce((v_anchor.reactions->>'community_likes')::bigint,0) - v_dups,0)));
    elsif k not in ('community_dislikes','community_dislike_receipts','community_disliked_by_me','community_liked_by_me') and jsonb_typeof(v_anchor.reactions->k) = 'array' then
      v_keys := jsonb_set(v_keys, array[k], (select coalesce(jsonb_agg(distinct e), '[]'::jsonb)
                from jsonb_array_elements_text(coalesce(v_keys->k,'[]'::jsonb) || (v_anchor.reactions->k)) e));
    end if;
  end loop;
  update public.research_contributions set reactions = v_keys, last_activity_at = now() where id = v_root.id;
  update public.research_contributions set deleted_at = now(), reactions = '{}'::jsonb where id = v_anchor.id;
  return true;
end $$;
revoke all on function public.community_anchor_merge_v1(text, text) from public, anon;
grant execute on function public.community_anchor_merge_v1(text, text) to authenticated, service_role;

-- (4) The three counters without a body guard skip technical anchors. Exact replacement counts are asserted; a mismatch aborts the whole migration.
do $do$
declare d text; n int; spec record;
begin
  for spec in select * from (values
    ('admin_realtime_now',        $a$c.origin in ('openweb','community_2029') and c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null$a$,
                                  $b$c.origin in ('openweb','community_2029') and c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null and c.research_state <> 'like_anchor'$b$, 2),
    ('fn_ti_activity_pulse2029',  $a$where origin='community_2029' and status='approved' and created_at>=now()-make_interval(hours=>h)$a$,
                                  $b$where origin='community_2029' and research_state<>'like_anchor' and status='approved' and created_at>=now()-make_interval(hours=>h)$b$, 1),
    ('fn_ti_domain_actions2029',  $a$where origin='community_2029' and created_at >= t0 and created_at < t1$a$,
                                  $b$where origin='community_2029' and research_state<>'like_anchor' and created_at >= t0 and created_at < t1$b$, 2)
  ) as t(fname, old_text, new_text, expected)
  loop
    select pg_get_functiondef(p.oid) into d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = spec.fname;
    n := (length(d) - length(replace(d, spec.old_text, ''))) / nullif(length(spec.old_text), 0);
    if n is distinct from spec.expected then raise exception 'anchor counter patch: % expected % occurrences, found %', spec.fname, spec.expected, n; end if;
    execute replace(d, spec.old_text, spec.new_text);
  end loop;
end $do$;

-- ROLLBACK (only the records and objects of this package):
--   drop function public.community_anchor_merge_v1(text, text);  drop function public.community_like_anchor_v1(text, text);
--   drop index public.research_contributions_like_anchor_uq;
--   the three counters: re-create them from the definitions saved before apply (pre-apply pg_get_functiondef copies) — or replace
--   " and c.research_state <> 'like_anchor'" / "research_state<>'like_anchor' and " back out with the same exact-count method.
--   anchors created meanwhile (owner decides): update public.research_contributions set deleted_at = now() where research_state = 'like_anchor' and deleted_at is null;
--
-- POST-APPLY READ-ONLY CHECKS:
--   A1 grants: select grantee, privilege_type from information_schema.routine_privileges where routine_name in ('community_like_anchor_v1','community_anchor_merge_v1');  -- authenticated, service_role, postgres only
--   A2 index: select indexdef from pg_indexes where indexname = 'research_contributions_like_anchor_uq';
--   A3 no anchor yet before first use: select count(*) from public.research_contributions where research_state = 'like_anchor';  -- 0
--   A4 counters patched: select proname, prosrc like '%like_anchor%' from pg_proc where proname in ('admin_realtime_now','fn_ti_activity_pulse2029','fn_ti_domain_actions2029');  -- all true
--   A5 after a controlled acceptance (one anchor created from the UI): feed/replies/counts exclude it:
--      select count(*) from public.community_feed_page(...) ...  and  select community_messages_total from admin_realtime_now() equals its value before the anchor.
--   A6 no duplicate live anchors: select target_type, target_id, count(*) from public.research_contributions where research_state='like_anchor' and deleted_at is null group by 1,2 having count(*) > 1;  -- 0 rows
