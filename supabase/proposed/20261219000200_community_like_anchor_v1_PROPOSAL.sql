-- PROPOSAL ONLY — NOT APPLIED. CLAUDE.md §0.4: needs ZURIEL's explicit approval for exactly this function.
-- Task 337: a like on a source message (group message, channel update, approved-writer mail) that has no comment yet.
-- Why DB: likes live ONLY on research_contributions rows (toggle_contribution_reaction(p_id,…) raises 'not found' when no approved root exists,
-- add_contribution refuses an empty body). So the existing mechanism needs a root row to hold the reaction. This function creates (or returns) that
-- single approved ROOT for the target, for a signed-in non-anonymous account only, after re-proving the target is publicly admitted. The like itself
-- then goes through the EXISTING toggle_contribution_reaction ('community-registered-like:on'), and comments become replies to that same root
-- through the EXISTING add_contribution. No second store, no new reaction mechanism.
-- Anchor shape: origin community_2029, intent 'תגובה', status approved, parent null, body '' (empty), no author (author_user_id null), media '[]'.
-- FINDING (read-only, 19.12): community_message_context marks a root with an empty body and no media as is_deleted=true, so the existing thread
-- viewer would show this anchor as a deleted message (replies stay reachable, but the root looks deleted and replying to a deleted parent is refused
-- by submitDiscussion). community_stream_projection skips empty bodies, so the anchor does NOT leak into the main chat feed (good).
-- THEREFORE DO NOT APPLY AS IS. Needs one owner decision: (a) view rule: the discussion renders an empty-body, author-less root as a pure reaction
-- holder (like button + count, replies listed under it; one small change in the view layer, no second store), or (b) a visible marker body.
-- Recommended: (a). The client already asks for the anchor (ensureLikeAnchor) and shows "not enabled yet" while the function does not exist.

create or replace function public.community_like_anchor_v1(p_target_type text, p_target_id text)
returns uuid language plpgsql security definer set search_path to 'public','pg_temp' as $$
declare v_uid uuid := auth.uid(); v_id uuid; v_ok boolean := false; v_ts timestamptz;
begin
  if v_uid is null or coalesce(auth.jwt()->>'is_anonymous','false') = 'true'
     or not exists (select 1 from public.users u where u.id = v_uid) then
    raise exception 'community_account_required';
  end if;
  if p_target_type = 'inbound_email' and p_target_id ~ '^\d{1,12}$' then
    -- Re-prove admission with the public reader itself: the mail must be in its output (no second copy of the admission rules).
    select e.received_at into v_ts from public.inbound_emails e where e.id = p_target_id::bigint;
    v_ok := v_ts is not null and exists (select 1 from public.community_mail_arrivals_v1(40, v_ts + interval '1 microsecond') a where a.id = p_target_id::bigint);
  elsif p_target_type = 'channel_update' and p_target_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    v_ok := exists (select 1 from public.channel_updates c where c.id = p_target_id::uuid and c.status = 'live' and coalesce(c.page_only,false) = false
                    and ((c.group_source_intake_public is true and c.held_at is null)
                         or (c.channel = 'reality-code' and c.group_source_intake_public is false)));
  end if;
  if not v_ok then raise exception 'not found'; end if;
  perform pg_advisory_xact_lock(hashtextextended('like_anchor:' || p_target_type || ':' || p_target_id, 0));
  select r.id into v_id from public.research_contributions r
   where r.origin = 'community_2029' and r.target_type = p_target_type and r.target_id = p_target_id and r.parent_id is null
     and r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null
   order by r.created_at, r.id limit 1;
  if v_id is null then
    insert into public.research_contributions (origin, intent, research_state, status, target_type, target_id, parent_id, body, media)
    values ('community_2029', 'תגובה', 'discussion', 'approved', p_target_type, p_target_id, null, '', '[]'::jsonb)
    returning id into v_id;
  end if;
  return v_id;
end $$;
revoke all on function public.community_like_anchor_v1(text, text) from public, anon;
grant execute on function public.community_like_anchor_v1(text, text) to authenticated, service_role;
-- ROLLBACK: drop function public.community_like_anchor_v1(text, text);
--   anchors created by it (only after the owner decides): delete from public.research_contributions where origin='community_2029' and body='' and author_user_id is null and parent_id is null and target_type in ('inbound_email','channel_update') and created_at >= '<apply time>';
