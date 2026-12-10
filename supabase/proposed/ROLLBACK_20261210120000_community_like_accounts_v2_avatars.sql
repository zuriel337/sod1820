-- Rollback of the v2 avatars reader: restores the body installed on 10.12.2026 (md5 80b69007a2d3bc83969f607e5ec94608). NOT RUN.
begin;
drop function if exists public.community_like_summaries_v1(uuid[]);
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
drop function if exists public.community_like_label_v1(text), public.community_like_avatar_v1(text);
commit;
