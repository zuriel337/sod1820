-- PROPOSAL ONLY — NOT APPLIED. Needs ZURIEL's exact approval for the exact file hash (SQL gate, CLAUDE.md 0.4).
-- Task COMMUNITY_337_NAMED_LIKES_EVIDENCE_20261204; owner direction 01a7558a-b164-468a-aabb-3f52cc9ab521 + ZURIEL 10.12.2026
-- (profile pictures on likes; members who liked are shown first, anonymous likers last).
--
-- Replaces public.community_like_accounts_v1 (same signature, same grants). Guard: the live definition must be
-- md5 80b69007a2d3bc83969f607e5ec94608 (read 10.12.2026) or the whole transaction stops.
-- Change: the result gets `accounts` = [{name, avatar_url}] aligned one-to-one with `names`.
--   * order: members with a profile picture, then members without, then anonymous/historic likes (always «אורח», no identity, no picture);
--     inside each group newest first.
--   * avatar_url is returned only when users.avatar_url is an https address (else null). Nothing else about the member is exposed:
--     no id, no email, no role. `names` (and total / liked_by_me / paging / name masking of e-mail-like names) are unchanged.
-- Rollback: supabase/proposed/ROLLBACK_20261210120000_community_like_accounts_v2_avatars.sql (restores the installed body).
begin;
do $$
begin
  if md5(pg_get_functiondef('public.community_like_accounts_v1(uuid,integer)'::regprocedure)) <> '80b69007a2d3bc83969f607e5ec94608' then
    raise exception 'community_like_accounts_v1 changed since it was read: stop and re-read';
  end if;
end $$;

CREATE OR REPLACE FUNCTION public.community_like_accounts_v1(p_id uuid, p_page integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_uid uuid := auth.uid();
  v_named bigint;
  v_guests bigint;
  v_rows jsonb;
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
  select coalesce(jsonb_agg(jsonb_build_object('name', p.name, 'avatar_url', p.avatar_url) order by p.ord, p.created_at desc nulls last, p.user_id), '[]'::jsonb)
    into v_rows
  from (
    select * from (
      select case when m.avatar_url is not null then 0 else 1 end ord, m.created_at, m.user_id, m.name, m.avatar_url
      from (
        select l.created_at, l.user_id,
          case when nullif(btrim(u.display_name), '') is null or position('@' in u.display_name) > 0
            then 'חבר קהילה' else left(btrim(u.display_name), 200) end name,
          case when u.avatar_url ~ '^https://' and length(u.avatar_url) <= 600 then u.avatar_url end avatar_url
        from public.community_named_likes l join public.users u on u.id = l.user_id
        where l.contribution_id = p_id
      ) m
      union all
      -- every like that has no account receipt (guests, today and historic) is shown as a guest, never with an identity or a picture
      select 2, null::timestamptz, null::uuid, 'אורח', null::text from generate_series(1, least(coalesce(v_guests, 0), (p_page + 1) * 30))
    ) q
    order by ord, created_at desc nulls last, user_id
    limit 30 offset p_page * 30
  ) p;
  return jsonb_build_object(
    'total', v_named + coalesce(v_guests, 0),
    'liked_by_me', coalesce(auth.jwt()->>'is_anonymous', 'false') <> 'true' and exists (
      select 1 from public.community_named_likes l where l.contribution_id = p_id and l.user_id = v_uid
    ),
    'names', (select coalesce(jsonb_agg(r->'name'), '[]'::jsonb) from jsonb_array_elements(v_rows) r),
    'accounts', v_rows
  );
end;
$function$;

revoke all on function public.community_like_accounts_v1(uuid, integer) from public;
grant execute on function public.community_like_accounts_v1(uuid, integer) to anon, authenticated;
commit;
