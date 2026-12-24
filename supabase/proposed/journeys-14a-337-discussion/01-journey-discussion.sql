-- PROPOSAL, NOT APPLIED. Journeys 337: the discussion of a journey leaves public view when the journey does.
-- Owner of the decision: ZURIEL. Goes together with the community session's server verification of the one palace
-- comment room (COMMUNITY_ONE_COMMENTS_337_20261224); applied after 14a (supabase/proposed/journeys-14a-337/01-journeys.sql).
--
-- A journey comment is a community message: research_contributions, target_type 'journey', target_id '<slug>' or
-- '<slug>#<station_key>' (src/lib/journeys2029/journeyComments2029.js). Nothing is deleted or rewritten: a hidden,
-- withheld, locked or no longer publishable journey only takes its discussion out of what guests and other members
-- read; its author still reads their own words and admins read all. Publish it again and the discussion is back.
-- A removed station keeps its discussion; the reader shows it without a link (client).

-- 1. One answer to "is this journey's discussion open to the public?", the same door as the public page
--    (fn_research_path_public_v1): journeys open, a public revision, not withheld, still publishable.
create or replace function public.fn_journey_discussion_open_v1(p_target_id text)
returns boolean language sql stable security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
  select public.fn_research_path_public_open_v1() and exists (
    select 1
      from public.research_paths p join public.research_path_revisions r on r.path_id = p.id and r.access_scope = 'public'
     where p.public_slug = split_part(coalesce(p_target_id, ''), '#', 1) and p.public_slug <> ''
       and p.publication_withheld_at is null
       and public.fn_research_path_publishable_v1(r.steps, r.representation - 'publication') is null)
$function$;
revoke all on function public.fn_journey_discussion_open_v1(text) from public;
grant execute on function public.fn_journey_discussion_open_v1(text) to anon, authenticated;
comment on function public.fn_journey_discussion_open_v1(text) is
  'Journeys 337: true while the journey named by a journey comment target (<slug> or <slug>#<station_key>) is public. Reveals only what the public page already does.';

-- 2. Direct reads of the table: the live public policy, unchanged for every other target, plus the journey rule.
--    Live text before this change (read 24.12.2026): ((status = 'approved'::text) OR (author_user_id = auth.uid()))
alter policy rc_public_read on public.research_contributions
  using (((status = 'approved'::text) or (author_user_id = auth.uid()))
         and (target_type is distinct from 'journey' or author_user_id = auth.uid() or public.fn_journey_discussion_open_v1(target_id)));

-- 3. Readers that run as their owner do not pass through the policy. Each public one that can return a journey
--    comment applies the same predicate, in the community session's own change to it (not here):
--      and (c.target_type is distinct from 'journey' or public.fn_journey_discussion_open_v1(c.target_id))
--    The list read on 24.12.2026 is in README.md.
