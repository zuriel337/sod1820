-- RECORD of the LIVE definitions of public.community_admin_reports and public.community_resolve_report (read 25.12.2026;
-- md5 of pg_get_functiondef = e1cbcf7f26beb169236572f98de147f0 and 7627bdb038ffdf4454bf282b76addaa1).
-- Both were created on 19.10.2026 by the live migration community_restore_report_search_history, which is not in this repository. Both check the administrator inside,
-- and EXECUTE belongs to authenticated only; the grants are not touched here.
-- They are recorded now because the one centre of messages and approvals (src/lib/admin2029/decisionCentre2029.js) calls them: test/rpc-deploy-order-contract.test.mjs
-- requires every shipped RPC to be defined in a migration or a deploy-order manifest, and a live function belongs in the migrations (the live baseline is frozen).
-- This file changes NOTHING when it is run on the live database: they are the same definitions. It is not applied by any pull request; production DB changes need ZURIEL's approval.
CREATE OR REPLACE FUNCTION public.community_admin_reports(p_limit integer DEFAULT 50)
 RETURNS TABLE(report_id uuid, message_id uuid, parent_id uuid, reason text, note text, body text, author_name text, reporter_name text, created_at timestamp with time zone, report_count bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.community_is_admin() then raise exception 'not authorized'; end if;
  return query
  select distinct on (c.message_id) c.id, c.message_id, r.parent_id, c.reason, c.note, coalesce(r.body, d.body), r.author_name,
         coalesce(nullif(u.display_name, ''), nullif(u.username, ''), 'חבר הקהילה'), c.created_at,
         (select count(*) from public.community_reports x where x.message_id = c.message_id and x.status = 'open')
  from public.community_reports c
  join public.research_contributions r on r.id = c.message_id
  left join public.research_contribution_deletions d on d.contribution_id = r.id
  left join public.users u on u.id = c.reporter_id
  where c.status = 'open'
  order by c.message_id, c.created_at asc
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
end;
$function$;

CREATE OR REPLACE FUNCTION public.community_resolve_report(p_report uuid, p_action text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_msg uuid;
begin
  if not public.community_is_admin() then raise exception 'not authorized'; end if;
  if p_action not in ('dismiss','delete','hide_thread') then raise exception 'bad action'; end if;
  select message_id into v_msg from public.community_reports where id = p_report;
  if not found then raise exception 'not found'; end if;
  if p_action = 'delete' then perform public.community_delete_message(v_msg);
  elsif p_action = 'hide_thread' then perform public.community_hide_thread(v_msg); end if;
  update public.community_reports
     set status = case when p_action = 'dismiss' then 'dismissed' else 'resolved' end, resolved_by = v_uid, resolved_at = now()
   where message_id = v_msg and status = 'open';
  return p_action;
end;
$function$;
