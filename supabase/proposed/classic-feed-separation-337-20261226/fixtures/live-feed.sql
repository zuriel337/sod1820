-- live community_has_live_descendant (pg_get_functiondef, read 26.12.2026)
CREATE OR REPLACE FUNCTION public.community_has_live_descendant(p_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with recursive d(id, deleted, live, depth) as (
    select c.id,
           c.deleted_at is not null and c.thread_hidden_at is null,
           c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null
             and c.origin in ('openweb','community_2029') and nullif(btrim(c.body), '') is not null,
           1
    from public.research_contributions c
    where c.parent_id = p_id
    union all
    select c.id,
           c.deleted_at is not null and c.thread_hidden_at is null,
           c.status = 'approved' and c.deleted_at is null and c.thread_hidden_at is null
             and c.origin in ('openweb','community_2029') and nullif(btrim(c.body), '') is not null,
           d.depth + 1
    from public.research_contributions c
    join d on c.parent_id = d.id
    where d.deleted and d.depth < 64
  )
  select exists (select 1 from d where live);
$function$;

-- live community_reply_counts (pg_get_functiondef, read 26.12.2026)
CREATE OR REPLACE FUNCTION public.community_reply_counts(p_ids uuid[])
 RETURNS TABLE(parent_id uuid, reply_count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select c.parent_id, count(*)::bigint
  from public.research_contributions c
  where c.parent_id = any (p_ids[1:200])
    and c.origin in ('openweb','community_2029')
    and c.thread_hidden_at is null
    and (
      (c.status = 'approved' and c.deleted_at is null and nullif(btrim(c.body), '') is not null)
      or (c.deleted_at is not null and public.community_has_live_descendant(c.id))
    )
  group by c.parent_id;
$function$;

-- live community_feed_page (pg_get_functiondef, read 26.12.2026)
CREATE OR REPLACE FUNCTION public.community_feed_page(p_offset integer DEFAULT 0, p_limit integer DEFAULT 40, p_sort text DEFAULT 'newest'::text)
 RETURNS TABLE(id uuid, parent_id uuid, author_name text, author_user_id uuid, author_contributor_id uuid, title text, body text, reactions jsonb, origin text, created_at timestamp with time zone, edited_at timestamp with time zone, is_deleted boolean, contributor_id uuid, contributor_user_id uuid, contributor_display_name text, contributor_avatar_url text, total_count bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  declare
    v_offset integer := greatest(coalesce(p_offset, 0), 0);
      v_limit integer := least(greatest(coalesce(p_limit, 40), 1), 100);
        v_asc boolean := p_sort = 'oldest';
        begin
          return query
            with v as (
                select r.id, r.created_at, coalesce(r.thread_bumped_at, r.created_at) as bump, false as tomb
                    from public.research_contributions r
                        where r.parent_id is null and r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null
                              and r.origin in ('openweb','community_2029') and nullif(btrim(r.body), '') is not null
                                  union all
                                      select r.id, r.created_at, coalesce(r.thread_bumped_at, r.created_at), true
                                          from public.research_contributions r
                                              where r.parent_id is null and r.deleted_at is not null and r.thread_hidden_at is null
                                                    and r.origin in ('openweb','community_2029') and public.community_has_live_descendant(r.id)
                                                      ), page as (
                                                          select v.*, case when v_offset = 0 then count(*) over () else null end as total
                                                              from v
                                                                  order by case when v_asc then v.created_at end asc, case when v_asc then v.id end asc,
                                                                               case when not v_asc then v.bump end desc, case when not v_asc then v.id end desc
                                                                                   offset v_offset limit v_limit
                                                                                     )
                                                                                       select r.id, r.parent_id,
                                                                                                case when p.tomb then null else r.author_name end,
                                                                                                         case when p.tomb then null else r.author_user_id end,
                                                                                                                  case when p.tomb then null else r.author_contributor_id end,
                                                                                                                           case when p.tomb then null else r.title end,
                                                                                                                                    case when p.tomb then null else r.body end,
                                                                                                                                             case when p.tomb then '{}'::jsonb else r.reactions end,
                                                                                                                                                      r.origin, r.created_at,
                                                                                                                                                               case when p.tomb then null else r.edited_at end,
                                                                                                                                                                        p.tomb,
                                                                                                                                                                                 case when p.tomb then null else c.id end,
                                                                                                                                                                                          case when p.tomb then null else c.user_id end,
                                                                                                                                                                                                   case when p.tomb then null else c.display_name end,
                                                                                                                                                                                                            case when p.tomb then null else c.avatar_url end,
                                                                                                                                                                                                                     p.total
                                                                                                                                                                                                                       from page p
                                                                                                                                                                                                                         join public.research_contributions r on r.id = p.id
                                                                                                                                                                                                                           left join public.contributors c on c.id = r.author_contributor_id
                                                                                                                                                                                                                             order by case when v_asc then r.created_at end asc, case when v_asc then r.id end asc,
                                                                                                                                                                                                                                        case when not v_asc then p.bump end desc, case when not v_asc then r.id end desc;
                                                                                                                                                                                                                                        end;
                                                                                                                                                                                                                                        $function$;

-- live community_feed_page_v2 (pg_get_functiondef, read 26.12.2026)
CREATE OR REPLACE FUNCTION public.community_feed_page_v2(p_offset integer DEFAULT 0, p_limit integer DEFAULT 40, p_sort text DEFAULT 'newest'::text)
 RETURNS TABLE(id uuid, parent_id uuid, author_name text, author_user_id uuid, author_contributor_id uuid, title text, body text, reactions jsonb, origin text, created_at timestamp with time zone, edited_at timestamp with time zone, is_deleted boolean, contributor_id uuid, contributor_user_id uuid, contributor_display_name text, contributor_avatar_url text, total_count bigint, reply_count bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  with page as (
    select f.*, f.ordinality as page_order
    from public.community_feed_page(p_offset, p_limit, p_sort) with ordinality as f
  ), counts as (
    select c.parent_id, c.reply_count from public.community_reply_counts((select coalesce(array_agg(page.id), '{}'::uuid[]) from page)) c
  )
  select page.id, page.parent_id, page.author_name, page.author_user_id, page.author_contributor_id, page.title, page.body, page.reactions, page.origin,
         page.created_at, page.edited_at, page.is_deleted, page.contributor_id, page.contributor_user_id, page.contributor_display_name,
         page.contributor_avatar_url, page.total_count, coalesce(counts.reply_count, 0)::bigint
  from page left join counts on counts.parent_id = page.id
  order by page.page_order;
$function$;
