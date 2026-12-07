-- Proposal only. Requires separate approval for live application.
-- No backfill. The table starts empty. Existing anonymous and archive counts stay in reactions.
-- The new client must be ready before application. Guests keep liking exactly as today (no hard block, repeatable
-- from several browsers, no identity stored); the like list shows each such like as "אורח" (ZURIEL, 7.12.2026).
begin;

do $preimage$
begin
  if pg_catalog.md5(pg_catalog.pg_get_functiondef('public.toggle_contribution_reaction(uuid,text,text)'::regprocedure))
    <> 'a433f2fb6d01244ac148f1a0d4c8ae1d' then
    raise exception 'community_named_likes_preimage_changed';
  end if;
end;
$preimage$;

create table public.community_named_likes (
  contribution_id uuid not null references public.research_contributions(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (contribution_id, user_id)
);
create index community_named_likes_message_order_idx
  on public.community_named_likes (contribution_id, created_at desc, user_id);
create index community_named_likes_user_idx on public.community_named_likes (user_id);
alter table public.community_named_likes enable row level security;
revoke all on public.community_named_likes from public, anon, authenticated;

-- The existing context reader owns visibility, including hidden ancestors.
-- The only public identity field returned is the account's public display name.
create function public.community_like_accounts_v1(p_id uuid, p_page integer default 0)
returns jsonb
language plpgsql stable security definer
set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_named bigint;
  v_guests bigint;
begin
  if p_page is null or p_page not between 0 and 10000 then
    raise exception 'invalid_like_page';
  end if;
  if not exists (
    select 1 from public.community_message_context(p_id) c
    where c.id = p_id and not c.is_deleted and c.origin in ('openweb','community_2029')
  ) then
    raise exception 'not found';
  end if;
  select count(*) into v_named from public.community_named_likes l where l.contribution_id = p_id;
  select greatest(coalesce((c.reactions->>'community_likes')::bigint, 0) - v_named, 0) into v_guests
    from public.research_contributions c where c.id = p_id;
  return jsonb_build_object(
    'total', v_named + coalesce(v_guests, 0),
    'liked_by_me', coalesce(auth.jwt()->>'is_anonymous', 'false') <> 'true' and exists (
      select 1 from public.community_named_likes l where l.contribution_id = p_id and l.user_id = v_uid
    ),
    'names', (
      select coalesce(jsonb_agg(p.name order by p.ord, p.created_at desc nulls last, p.user_id), '[]'::jsonb)
      from (
        select * from (
          select 0 ord, l.created_at, l.user_id,
            case when nullif(btrim(u.display_name), '') is null or position('@' in u.display_name) > 0
              then 'חבר קהילה' else left(btrim(u.display_name), 200) end name
          from public.community_named_likes l join public.users u on u.id = l.user_id
          where l.contribution_id = p_id
          union all
          -- every like that has no account receipt (guests, today and historic) is shown as a guest, never with an identity
          select 1, null::timestamptz, null::uuid, 'אורח' from generate_series(1, least(coalesce(v_guests, 0), (p_page + 1) * 30))
        ) q
        order by ord, created_at desc nulls last, user_id
        limit 30 offset p_page * 30
      ) p
    )
  );
end;
$function$;
revoke all on function public.community_like_accounts_v1(uuid, integer) from public;
grant execute on function public.community_like_accounts_v1(uuid, integer) to anon, authenticated;

CREATE OR REPLACE FUNCTION public.toggle_contribution_reaction(p_id uuid, p_emoji text, p_visitor text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_key text;
  v_arr jsonb;
  v_reactions jsonb;
  v_added boolean;
  v_parent uuid;
  v_chain_ids uuid[];
  v_chain_parents uuid[];
  v_approved boolean;
  v_has_root boolean;
  v_row record;
  v_locked integer := 0;
  v_named_like boolean := coalesce(p_visitor in ('community-registered-like:on','community-registered-like:off'), false);
  v_repeat_like boolean := coalesce(p_visitor = 'community-repeatable-like', false);
  v_like_requested boolean := coalesce(p_visitor = 'community-registered-like:on', false);
  v_community_target boolean;
  v_dislike boolean := coalesce(p_emoji = '👎', false);
  v_uid uuid := auth.uid();
  v_receipt text;
  v_receipt_key bytea;
  v_receipts jsonb;
begin
  if v_repeat_like and v_uid is not null and coalesce(auth.jwt()->>'is_anonymous', 'false') <> 'true' then
    raise exception 'community_account_required';   -- a signed-in member likes by name, never as a guest
  end if;
  if (v_dislike or v_named_like) and (v_uid is null or coalesce(auth.jwt()->>'is_anonymous', 'false') = 'true') then
    raise exception 'community_account_required';
  end if;
  if p_emoji is null or p_emoji not in ('👍','👎','💡','🔥','🙏','✨')
    or (v_dislike and p_visitor is not null) or ((v_named_like or v_repeat_like) and p_emoji <> '👍')
    or p_visitor = 'community-repeatable-dislike' then
    raise exception 'bad emoji';
  end if;
  if v_named_like and not exists (select 1 from public.users u where u.id = v_uid) then
    raise exception 'community_account_required';
  end if;
  v_key := coalesce(v_uid::text, nullif('v:' || coalesce(nullif(btrim(p_visitor), ''), ''), 'v:'));
  if v_key is null then raise exception 'no identity'; end if;
  -- Community network protection (26.11.2026): guests only; a signed-in account is never blocked because of its network.
  if auth.uid() is null and exists (select 1 from public.research_contributions rc0 where rc0.id = p_id and rc0.origin in ('openweb','community_2029')) then
    if public.community_net_ref_v1(public.community_trusted_client_ip_v1()) is null then raise exception 'rate_limited'; end if;   -- no trusted address header: fail closed
    if public.community_net_blocked_v1(public.community_net_ref_v1(public.community_trusted_client_ip_v1())) then raise exception 'community_write_blocked'; end if;
  end if;

  -- A reply must reach an approved root through approved existing ancestors.
  -- Missing rows, nonpublic rows, cycles and chains over the 128-row safety
  -- bound use the same denial and never return reactions or change activity.
  with recursive ancestry as (
    select rc.id, rc.parent_id, rc.status, array[rc.id] as visited, 1 as depth
    from public.research_contributions rc where rc.id = p_id
    union all
    select rc.id, rc.parent_id, rc.status, a.visited || rc.id, a.depth + 1
    from ancestry a join public.research_contributions rc on rc.id = a.parent_id
    where a.depth < 128 and not (rc.id = any(a.visited))
  )
  select array_agg(id order by depth), array_agg(parent_id order by depth),
         bool_and(coalesce(status = 'approved', false)), bool_or(parent_id is null)
  into v_chain_ids, v_chain_parents, v_approved, v_has_root
  from ancestry;
  if v_approved is distinct from true or v_has_root is distinct from true then
    raise exception 'not found';
  end if;

  -- Lock the whole chain from target toward root, then validate its current status
  -- and links. A moderation/reparent/delete racing the initial read fails
  -- closed. This matches admin_boost_reaction's existing target -> parent order;
  -- UUID order would invert its locks for some replies and introduce deadlocks.
  for v_row in
    select rc.id, rc.parent_id, rc.status, rc.reactions, rc.origin, rc.deleted_at, rc.thread_hidden_at
    from public.research_contributions rc where rc.id = any(v_chain_ids)
    order by array_position(v_chain_ids, rc.id) for update
  loop
    if v_row.status is distinct from 'approved'
      or v_row.parent_id is distinct from v_chain_parents[array_position(v_chain_ids, v_row.id)] then
      raise exception 'not found';
    end if;
    if (v_named_like or v_repeat_like or v_dislike) and (coalesce(v_row.origin,'') not in ('openweb','community_2029')
      or v_row.thread_hidden_at is not null or (v_row.id = p_id and v_row.deleted_at is not null)) then
      raise exception 'not found';
    end if;
    v_locked := v_locked + 1;
    if v_row.id = p_id then
      v_reactions := v_row.reactions;
      v_parent := v_row.parent_id;
      v_community_target := coalesce(v_row.origin,'') in ('openweb','community_2029');
    end if;
  end loop;
  if v_locked <> cardinality(v_chain_ids) then raise exception 'not found'; end if;

  v_reactions := coalesce(v_reactions, '{}'::jsonb);
  if v_dislike then
    -- The target row is locked. Store an opaque receipt scoped to this message so
    -- the public reactions map cannot link votes to an account or across messages.
    select key into v_receipt_key from public.community_net_key where singleton;
    if v_receipt_key is null then raise exception 'community_vote_unavailable'; end if;
    v_receipt := encode(extensions.hmac(convert_to('community-dislike:v1:' || p_id::text || ':' || v_uid::text, 'UTF8'), v_receipt_key, 'sha256'), 'hex');
    v_receipts := coalesce(v_reactions->'community_dislike_receipts', '[]'::jsonb);
    if not (v_receipts ? v_receipt) then
      v_reactions := jsonb_set(v_reactions, '{community_dislike_receipts}', v_receipts || to_jsonb(v_receipt));
      v_reactions := jsonb_set(v_reactions, '{community_dislikes}',
        to_jsonb(greatest(coalesce((v_reactions->>'community_dislikes')::bigint,0),0) + 1));
      update public.research_contributions set reactions = v_reactions, last_activity_at = now() where id = p_id;
      if v_parent is not null then
        update public.research_contributions set last_activity_at = now() where id = v_parent;
      end if;
    end if;
    return (v_reactions - 'community_dislike_receipts') || '{"community_disliked_by_me":true}'::jsonb;
  end if;
  if p_emoji = '👍' and v_community_target and not v_named_like and not v_repeat_like then
    raise exception 'community_account_required';
  end if;
  if v_repeat_like then
    -- Guest like, unchanged from today: repeatable, no identity stored; the list shows it as a guest.
    v_reactions := jsonb_set(v_reactions, '{community_likes}',
      to_jsonb(greatest(coalesce((v_reactions->>'community_likes')::bigint,0),0) + 1));
    update public.research_contributions set reactions = v_reactions, last_activity_at = now() where id = p_id;
    if v_parent is not null then
      update public.research_contributions set last_activity_at = now() where id = v_parent;
    end if;
    return v_reactions - 'community_dislike_receipts';
  end if;
  if v_named_like then
    if v_like_requested then
      insert into public.community_named_likes(contribution_id, user_id) values (p_id, v_uid)
      on conflict (contribution_id, user_id) do nothing;
    else
      delete from public.community_named_likes where contribution_id = p_id and user_id = v_uid;
    end if;
    if found then
      v_reactions := jsonb_set(v_reactions, '{community_likes}',
        to_jsonb(greatest(coalesce((v_reactions->>'community_likes')::bigint, 0)
          + case when v_like_requested then 1 else -1 end, 0)));
      if v_like_requested then
        update public.research_contributions set reactions = v_reactions, last_activity_at = now() where id = p_id;
        if v_parent is not null then
          update public.research_contributions set last_activity_at = now() where id = v_parent;
        end if;
      else
        update public.research_contributions set reactions = v_reactions where id = p_id;
      end if;
    end if;
    return (v_reactions - 'community_dislike_receipts') || jsonb_build_object('community_liked_by_me', v_like_requested);
  end if;
  v_arr := coalesce(v_reactions -> p_emoji, '[]'::jsonb);
  if v_arr ? v_key then
    v_arr := (select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements_text(v_arr) e where e <> v_key);
    v_added := false;
  else
    v_arr := v_arr || to_jsonb(v_key);
    v_added := true;
  end if;

  v_reactions := jsonb_set(v_reactions, array[p_emoji], v_arr);
  if v_added then
    update public.research_contributions set reactions = v_reactions, last_activity_at = now() where id = p_id;
    if v_parent is not null then
      update public.research_contributions set last_activity_at = now() where id = v_parent;
    end if;
  else
    update public.research_contributions set reactions = v_reactions where id = p_id;
  end if;
  return v_reactions - 'community_dislike_receipts';
end;
$function$;

commit;
