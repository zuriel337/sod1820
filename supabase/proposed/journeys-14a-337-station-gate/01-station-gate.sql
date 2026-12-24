-- 337 · Journeys 14a · ADDENDUM: the station gate. PROPOSAL ONLY — NOT APPLIED. Needs ZURIEL's exact approval (CLAUDE.md §0.4).
-- Runs after supabase/proposed/journeys-14a-337/01-journeys.sql (owned by the release manager, #1803) together with the three
-- small edits that README.md lists. It adds nothing to the IMMUTABLE check used by the table constraint: a table lookup cannot
-- live there. The gate is STABLE and is called (1) by the publish request and (2) by every public read, so a cipher that turns
-- private, a researcher who withdraws consent or a method whose definition changes leaves the public journey at once.
--
-- Decisions (ZURIEL, 24.12.2026):
--   cipher  — public only when its own public address is open: visibility = 'public' and (status = 'published' or self_published).
--   person  — public only for an open public page (active, not locked or building, not merged, dossier visibility exactly 'public')
--             AND explicit consent (opt-in): dossier_settings->>'journey_mentions' = 'on'. A public page alone is not consent.
--   method  — any station with selection.method, or of type 'method': the key is an active, deterministic row of the authoritative
--             registry (public.gematria_methods); its version equals selection.methodVersion when given; and when the station
--             claims a result, fn_method_value(key, expression) equals selection.resultValue. An unknown key is refused, never
--             accepted as text.
-- The gate uses the existing site_flags lock convention, like lock_journeys: the row 'lock_journeys_station_gate' with
-- enabled = false opens it; a missing row, or enabled = true, keeps it closed. Applying this file changes nothing by itself.
-- Order: this file depends only on the source tables, so it is applied BEFORE the three edits in 01-journeys.sql that call it.

create or replace function public.fn_research_path_station_gate_open_v1()
returns boolean language sql stable set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
  select coalesce((select not enabled from public.site_flags where key = 'lock_journeys_station_gate'), false)
$function$;

-- One station. null = may stand in a public journey; otherwise a reason the studio already knows (journeyGate2029.GATE_REASONS).
create or replace function public.fn_research_path_station_gate_one_v1(s jsonb)
returns text language plpgsql stable security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
declare
  t text := s->>'entity_type';
  ref text := btrim(coalesce(s->>'entity_ref', ''));
  k text := coalesce(nullif(btrim(s#>>'{selection,method}'), ''), case when t = 'method' then ref end);
  expr text := nullif(btrim(s#>>'{selection,expression}'), '');
  v_result text := s#>>'{selection,resultValue}';
  v_version text := s#>>'{selection,methodVersion}';
  m record;
begin
  if t in ('cipher', 'person') and not public.fn_research_path_station_gate_open_v1() then return 'pending_gate'; end if;
  if t = 'cipher' and not exists (select 1 from public.els_records e where e.slug = ref and e.visibility = 'public'
       and (e.status = 'published' or e.self_published is true)) then
    return 'cipher_not_public';
  end if;
  if t = 'person' then
    if not exists (select 1 from public.contributors c where c.slug = ref and c.active is true and c.locked is not true
         and c.building is not true and c.merged_into is null and c.dossier_settings->>'visibility' = 'public') then
      return 'person_not_public';
    end if;
    if not exists (select 1 from public.contributors c where c.slug = ref and c.dossier_settings->>'journey_mentions' = 'on') then
      return 'person_no_consent';
    end if;
  end if;
  -- Every method id resolves against the registry; a claimed result is recomputed. A station that only names the method it was
  -- read in (no result) is checked for its key alone.
  if k is not null then
    if v_result is not null and (expr is null or v_result !~ '^[0-9]{1,18}$') then return 'method_input_missing'; end if;
    select gm.version, gm.active, gm.deterministic into m from public.gematria_methods gm where gm.method_key = k;
    if not found then return 'method_unknown'; end if;
    if m.active is not true or m.deterministic is not true then return 'method_inactive'; end if;
    if v_version is not null and v_version is distinct from m.version::text then return 'method_version'; end if;
    if v_result is not null and public.fn_method_value(k, expr) is distinct from v_result::bigint then return 'method_mismatch'; end if;
  end if;
  return null;
end
$function$;

-- The whole journey: null, or "reason:<station index>" (the same form as fn_research_path_publishable_v1).
create or replace function public.fn_research_path_station_gate_v1(p_steps jsonb)
returns text language sql stable security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
  select r || ':' || (e.ord - 1)
    from jsonb_array_elements(case when jsonb_typeof(p_steps) = 'array' then p_steps else '[]'::jsonb end) with ordinality e(s, ord)
    cross join lateral (select public.fn_research_path_station_gate_one_v1(e.s) as r) g
   where g.r is not null order by e.ord limit 1
$function$;

-- Public read, over fn_research_path_public_steps_v1's output: a station whose source closed after publication is shown as
-- withdrawn, in its place, with nothing of its content. A cipher or researcher is named by its source as it is now (the cipher's
-- title, the researcher's public name), never by the label stored in the journey.
create or replace function public.fn_research_path_public_gate_steps_v1(p_steps jsonb)
returns jsonb language sql stable security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
  select coalesce(jsonb_agg(case
           when public.fn_research_path_station_gate_one_v1(e.s) is not null
             then jsonb_build_object('step_index', e.s->'step_index', 'station_key', e.s->'station_key', 'entity_type', 'withdrawn')
           when e.s->>'entity_type' = 'cipher'
             then e.s || jsonb_build_object('label_key', (select left(x.title, 240) from public.els_records x where x.slug = e.s->>'entity_ref' limit 1))
           when e.s->>'entity_type' = 'person'
             then e.s || jsonb_build_object('label_key', (select left(x.display_name, 240) from public.contributors x where x.slug = e.s->>'entity_ref' limit 1))
           else e.s end
         order by e.ord), '[]'::jsonb)
    from jsonb_array_elements(case when jsonb_typeof(p_steps) = 'array' then p_steps else '[]'::jsonb end) with ordinality e(s, ord)
$function$;

revoke all on function public.fn_research_path_station_gate_one_v1(jsonb), public.fn_research_path_station_gate_v1(jsonb),
  public.fn_research_path_public_gate_steps_v1(jsonb), public.fn_research_path_station_gate_open_v1() from public, anon, authenticated;
grant execute on function public.fn_research_path_station_gate_one_v1(jsonb), public.fn_research_path_station_gate_v1(jsonb),
  public.fn_research_path_public_gate_steps_v1(jsonb), public.fn_research_path_station_gate_open_v1() to service_role;
