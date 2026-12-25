-- 337 · package 14a · journeys infrastructure. PROPOSAL, NOT APPLIED. Production change: only after an exact approval by ZURIEL (CLAUDE.md §0.4).
-- EXTEND_EXISTING: research_paths + research_path_revisions stay the only journey store. The four live fn_research_path_* functions are not replaced:
--   append_v1 (new path / add stations), resume_v1 (latest revision), fork_v1 (branch of my own path), steps_valid (envelope check).
-- After this file nothing is public: the new flag lock_journeys is created closed. Only administrators can publish and read until ZURIEL opens it.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';

-- 1. Fail closed: exactly the definitions this packet was written against, and no half-applied earlier run.
do $guard$
declare
  f record;
  v_cols text;
begin
  for f in select * from (values
    ('public.fn_research_path_append_v1(uuid,jsonb,jsonb,jsonb,jsonb,integer,text)', '8267c36b59414f2dbb781c9bdb411602'),
    ('public.fn_research_path_resume_v1(uuid)',                                      '0745e9095050127f524377143877e296'),
    ('public.fn_research_path_fork_v1(uuid,uuid,integer,jsonb,jsonb,jsonb,jsonb,text)', '8b285af9df019b3c47a09fc99011c8bf'),
    ('public.fn_research_path_steps_valid(jsonb)',                                   '8e64d4eff58dfc92cc1aeae5282ddc4c'),
    ('public.rd_is_admin()',                                                         '6e872aa5c69afb22afd15f7ee49eed12'),
    ('public.suggest_add(text,text,text,text,jsonb,integer,integer,text,text)',      '2a22ac0aa3eab8af439adf8a94fba6ec')
  ) as t(sig, body) loop
    if (select md5(p.prosrc) from pg_proc p where p.oid = to_regprocedure(f.sig)) is distinct from f.body then
      raise exception 'journeys_14a: unexpected or missing %', f.sig;
    end if;
  end loop;

  select string_agg(attname, ',' order by attname) into v_cols from pg_attribute
   where attrelid = 'public.research_paths'::regclass and attnum > 0 and not attisdropped
     and attname not in ('public_slug', 'publication_withheld_at');
  if v_cols is distinct from 'branch_point_revision_id,branch_point_step_index,created_at,created_by_user_id,id,identity_metadata,parent_path_id' then
    raise exception 'journeys_14a: unexpected research_paths columns';
  end if;
  select string_agg(attname, ',' order by attname) into v_cols from pg_attribute
   where attrelid = 'public.research_path_revisions'::regclass and attnum > 0 and not attisdropped;
  if v_cols is distinct from 'access_scope,created_at,created_by_user_id,governance_status,id,parent_revision_id,path_id,provenance,published_at,representation,revision_no,steps' then
    raise exception 'journeys_14a: unexpected research_path_revisions columns';
  end if;
  if exists (select 1 from pg_class where oid in ('public.research_paths'::regclass, 'public.research_path_revisions'::regclass) and not relrowsecurity)
     or exists (select 1 from pg_policy where polrelid in ('public.research_paths'::regclass, 'public.research_path_revisions'::regclass)) then
    raise exception 'journeys_14a: the journey tables are expected to be closed (RLS on, no policy)';
  end if;
  if to_regclass('public.community_account_standing_v1') is null or to_regclass('public.site_flags') is null then
    raise exception 'journeys_14a: a required table is missing';
  end if;
  if exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
      'fn_research_path_save_revision_v1','fn_research_path_list_v1','fn_research_path_publish_v1','fn_research_path_public_v1')) then
    raise exception 'journeys_14a: already applied';
  end if;
  -- Nobody could publish before this packet, so a public row that has no address is something this packet does not know.
  if exists (select 1 from public.research_path_revisions r join public.research_paths p on p.id = r.path_id
              where r.access_scope = 'public' and to_jsonb(p)->>'public_slug' is null) then
    raise exception 'journeys_14a: a public revision already exists';
  end if;
end
$guard$;

-- 2. What the two tables lack: one fixed address per journey, and an administrator's hold.
-- Publication itself uses the columns that were waiting for it: published_at, access_scope, governance_status.
-- The public title and summary live inside the published revision (representation.publication), so export and account erasure already cover them.
alter table public.research_paths
  add column if not exists public_slug text,
  add column if not exists publication_withheld_at timestamptz;
comment on column public.research_paths.public_slug is
  'Address of the journey (/journeys/<slug>). Minted once, at the first publication; never changed by a rename, a new revision or hiding.';
comment on column public.research_paths.publication_withheld_at is
  'An administrator took the journey off the site. The owner keeps it privately and cannot publish it again until it is released.';

create unique index if not exists research_paths_public_slug_uq on public.research_paths(public_slug) where public_slug is not null;
create unique index if not exists research_path_revisions_one_public_uq on public.research_path_revisions(path_id) where access_scope = 'public';
create index if not exists research_path_revisions_public_date_idx on public.research_path_revisions(published_at desc, path_id) where access_scope = 'public';
create index if not exists research_path_revisions_public_steps_idx on public.research_path_revisions using gin (steps jsonb_path_ops) where access_scope = 'public';

-- 3. The rules, each in one place.

-- The life journey (מסע החיים) leaves a trace in the saved step: its address, its kind, its dimensions or its private references.
-- Superset of LIFE_JOURNEY in src/lib/research/researchPathAutosave2029.js. "/journeys", the public library, is not a trace.
create or replace function public.fn_research_path_life_trace_v1(p_value jsonb)
returns boolean language sql immutable parallel safe set search_path to 'pg_catalog', 'pg_temp' as $function$
  select coalesce(p_value::text ~* 'life[-_ ]?journey|person_?life|/journey(?![a-z0-9_-])|/journey-beta|"(/[a-z]{2})?(/2029)?/(מסע|%d7%9e%d7%a1%d7%a2)["/?#]', false)
$function$;

-- What the public may see of the stations: a closed list of fields, in the same step envelope the site already reads.
-- Everything else (context, reason, surface, private notes, any unknown field) is dropped by construction. The index in the list is kept.
create or replace function public.fn_research_path_public_steps_v1(p_steps jsonb)
returns jsonb language sql immutable parallel safe set search_path to 'pg_catalog', 'pg_temp' as $function$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
    'step_index', e.ord - 1,
    'station_key', e.s->>'station_key',
    'entity_type', e.s->>'entity_type',
    'entity_ref', e.s->>'entity_ref',
    'label_key', left(coalesce(nullif(btrim(e.s->>'label_key'), ''), e.s->>'entity_ref'), 240),
    'href', case
      -- One picture in the gallery: exactly the address gallerySourceHref2029 builds. Any other question mark is cut below.
      when e.s->>'href' ~ '^/world\?view=gallery&gallery=[1-9][0-9]{0,8}(&image=([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})(#gallery-source-\2)?)?$'
      then e.s->>'href'
      -- One passage of Ahavat Torah keeps its part and passage anchor (books session, main cc6b33b52); identical to the client (journeyModel2029 BOOK_PASSAGE_HREF).
      when e.s->>'href' ~ '^/book/ahavat-torah/[a-z0-9][a-z0-9-]{0,39}#p[0-9]{1,3}(-[A-Za-z0-9_-]{1,40})?$'
      then e.s->>'href'
      when split_part(split_part(e.s->>'href', '#', 1), '?', 1)
        ~ '^/((2029/)?number|post|topic|world|verse|books?|beit-midrash|gematria|or-geula|findings|timeline|languages|reality|gallery|video|tag|category)(/[^/\\[:space:][:cntrl:]]+)*$'
        and length(e.s->>'href') <= 1200 and e.s->>'href' !~* '\.\.|%2f|%5c'
      then split_part(split_part(e.s->>'href', '#', 1), '?', 1)
        || coalesce(substring(e.s->>'href' from '\?unit=[A-Za-z0-9][A-Za-z0-9_-]{0,120}(?:#[A-Za-z0-9_-]{1,121})?$'), '') end,
    'lens', case when e.s->>'lens' ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$' then e.s->>'lens' end,
    -- The one free text of a station that is meant for readers. The private reason and notes never take its place.
    'public_note', case when jsonb_typeof(e.s->'public_note') = 'string' then nullif(btrim(regexp_replace(regexp_replace(left(e.s->>'public_note', 600),
        '[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g'), '[[:space:][:cntrl:]]+', ' ', 'g')), '') end,
    'locator', case when jsonb_typeof(e.s->'locator') = 'string' then left(e.s->>'locator', 240) end,
    'selection', (select jsonb_object_agg(k.key, case when jsonb_typeof(k.value) = 'string' then to_jsonb(left(k.value #>> '{}', 240)) else k.value end)
        from jsonb_each(case when jsonb_typeof(e.s->'selection') = 'object' then e.s->'selection' else '{}'::jsonb end) k
       where k.key in ('expression','method','methodVersion','resultValue','focusKind','crossingPartner') and jsonb_typeof(k.value) in ('string','number')),
    'transition', case when e.s->>'transition' ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$' then e.s->>'transition' end,
    'tree_edge', case when e.s->>'tree_edge' ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$' then e.s->>'tree_edge' end,
    'representation', case jsonb_typeof(e.s->'representation')
      when 'string' then case when e.s->>'representation' ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$' then e.s->'representation' end
      when 'object' then (select jsonb_object_agg(k.key, k.value) from jsonb_each_text(e.s->'representation') k
        where k.key ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$' and k.value ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$') end
  )) order by e.ord), '[]'::jsonb)
  from jsonb_array_elements(case when jsonb_typeof(p_steps) = 'array' then p_steps else '[]'::jsonb end) with ordinality as e(s, ord)
$function$;

-- null = may be public. Otherwise "reason" or "reason:<station index>". Refuses instead of dropping a station: the member must see what stops the publication.
create or replace function public.fn_research_path_publishable_v1(p_steps jsonb, p_representation jsonb)
returns text language plpgsql immutable parallel safe set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
declare s jsonb; i integer := 0; v_keys text[] := '{}'; k text;
begin
  if jsonb_typeof(p_steps) is distinct from 'array' or jsonb_array_length(p_steps) < 2 then return 'too_few_stations'; end if;
  if jsonb_array_length(p_steps) > 300 then return 'too_many_stations'; end if;
  for s in select value from jsonb_array_elements(p_steps) loop
    if public.fn_research_path_life_trace_v1(s) then return 'life_journey_private:' || i; end if;
    -- A closed list. Person, name, private cipher and every unknown type stay private. Cipher and lab stations belong to package 14b.
    if coalesce(s->>'entity_type', '') not in ('number','phrase','word','letter','method','post','topic','node','verse','book','source','convergence','crossing','image','video','event','world','cipher','person') then
      return 'station_type_not_public:' || i;
    end if;
    if jsonb_typeof(s->'entity_ref') is distinct from 'string' or btrim(s->>'entity_ref') = '' or length(s->>'entity_ref') > 240 then
      return 'station_ref_invalid:' || i;
    end if;
    if coalesce(jsonb_typeof(s->'public_note'), 'null') not in ('null', 'string') or length(s->>'public_note') > 600 then return 'station_note_invalid:' || i; end if;
    k := s->>'station_key';
    if k is null then return 'station_key_missing:' || i; end if;
    if k !~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$' or k ~ '^[0-9]+$' then return 'station_key_invalid:' || i; end if;
    if k = any(v_keys) then return 'station_key_duplicate:' || i; end if;
    v_keys := v_keys || k;
    i := i + 1;
  end loop;
  if public.fn_research_path_life_trace_v1(p_representation) then return 'life_journey_private'; end if;
  return null;
end
$function$;

-- The table itself refuses such a public row, whoever writes it. ("or replace" / "if exists": a rollback after a publication keeps these few pieces.)
alter table public.research_path_revisions
  drop constraint if exists research_path_revisions_public_ck,
  add constraint research_path_revisions_public_ck
  check (access_scope <> 'public' or (published_at is not null and public.fn_research_path_publishable_v1(steps, representation) is null));

-- A key belongs to the station that carried it first in this journey. Returns a key that is now used for another entity.
create function public.fn_research_path_reused_key_v1(p_path_id uuid, p_steps jsonb)
returns text language sql stable set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
  with first_use as (
    select distinct on (s->>'station_key') s->>'station_key' as k, s->>'entity_type' as t, s->>'entity_ref' as ref
      from public.research_path_revisions r cross join lateral jsonb_array_elements(r.steps) s
     where r.path_id = p_path_id and s ? 'station_key'
     order by s->>'station_key', r.revision_no
  )
  select n->>'station_key' from jsonb_array_elements(p_steps) n join first_use f on f.k = n->>'station_key'
   where (f.t, f.ref) is distinct from (n->>'entity_type', n->>'entity_ref') limit 1
$function$;

-- Availability: the existing site_flags lock. A missing row counts as closed.
create function public.fn_research_path_public_open_v1()
returns boolean language sql stable set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
  select coalesce((select not enabled from public.site_flags where key = 'lock_journeys'), false) or coalesce(public.rd_is_admin(), false)
$function$;

-- What the owner said about the journey as a whole, up to one revision: {"kind": "personal"|"research", "house": <style token>}.
-- Read from the last revision that said it: a station added from another page of the site saves its own place and says nothing about the journey.
create function public.fn_research_path_look_v1(p_path_id uuid, p_revision_no integer)
returns jsonb language sql stable set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
  select jsonb_build_object(
    'kind', (select r.representation #> '{journey,kind}' from public.research_path_revisions r where r.path_id = p_path_id and r.revision_no <= p_revision_no
        and r.representation #>> '{journey,kind}' in ('personal', 'research') order by r.revision_no desc limit 1),
    'house', (select r.representation #> '{journey,house}' from public.research_path_revisions r where r.path_id = p_path_id and r.revision_no <= p_revision_no
        and r.representation #>> '{journey,house}' ~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$' order by r.revision_no desc limit 1))
$function$;

-- The place a path opens at (research-context-v1), when the caller did not send one.
create function public.fn_research_path_place_v1(p_steps jsonb)
returns jsonb language sql immutable parallel safe set search_path to 'pg_catalog', 'pg_temp' as $function$
  select jsonb_build_object('schema', 'research-context-v1', 'href', l->'href', 'label', l->'label_key', 'surface', null,
    'context', jsonb_build_object('version', 1,
      'subject', jsonb_build_object('id', l->>'entity_ref', 'type', l->>'entity_type', 'label', l->'label_key', 'href', l->'href'),
      'selection', l->'selection', 'lens', l->'lens', 'dimensions', '{}'::jsonb,
      'journey', jsonb_build_object('kind', 'research_path', 'root', jsonb_build_object('id', r->>'entity_ref', 'type', r->>'entity_type', 'label', r->'label_key'))))
  from (select p_steps->0 as r, p_steps->-1 as l) x
$function$;

-- 4. Private work: a new revision of my own journey. Nothing is overwritten; one writer serves both the edit and the restore.
create function public.fn_research_path_write_v1(
  p_path_id uuid, p_steps jsonb, p_expected_revision_no integer, p_save_key text, p_representation jsonb, p_provenance jsonb)
returns jsonb language plpgsql set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
declare
  v_uid uuid := auth.uid();
  v_key text := nullif(btrim(coalesce(p_save_key, '')), '');
  v_latest public.research_path_revisions;
  v_row public.research_path_revisions;
  v_steps jsonb := '[]'::jsonb;
  v_step jsonb; k text; v_keys text[] := '{}'; i integer := 0;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if p_path_id is null or p_expected_revision_no is null then raise exception 'path and expected revision are required' using errcode = '22023'; end if;
  if length(v_key) > 160 then raise exception 'p_save_key too long' using errcode = '22023'; end if;
  if jsonb_typeof(p_steps) is distinct from 'array' or jsonb_array_length(p_steps) < 1 then
    raise exception 'p_steps must be a non-empty json array' using errcode = '22023';
  end if;

  -- The same lock and order as fn_research_path_append_v1: first the save key, then the path.
  if v_key is not null then perform pg_advisory_xact_lock(hashtextextended('research-path-save:' || v_uid::text || ':' || v_key, 0)); end if;
  perform 1 from public.research_paths where id = p_path_id and created_by_user_id = v_uid for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;

  if v_key is not null then
    select * into v_row from public.research_path_revisions where path_id = p_path_id and provenance->>'save_key' = v_key;
    if found then
      return jsonb_build_object('ok', true, 'idempotent_replay', true, 'path_id', p_path_id, 'revision_id', v_row.id, 'revision_no', v_row.revision_no,
        'created_at', v_row.created_at, 'steps', v_row.steps, 'representation', v_row.representation);
    end if;
  end if;

  select * into v_latest from public.research_path_revisions where path_id = p_path_id order by revision_no desc limit 1;
  if v_latest.revision_no is distinct from p_expected_revision_no then
    return jsonb_build_object('ok', false, 'error', 'revision_conflict', 'path_id', p_path_id,
      'current_revision_no', v_latest.revision_no, 'current_revision_id', v_latest.id);
  end if;

  for v_step in select value from jsonb_array_elements(p_steps) loop
    if jsonb_typeof(v_step) <> 'object' then raise exception 'every path step must be an object' using errcode = '22023'; end if;
    k := v_step->>'station_key';
    if k is null then
      k := 'st-' || replace(gen_random_uuid()::text, '-', '');   -- only a station that never had a key gets one, here and nowhere else
    elsif k !~ '^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$' or k ~ '^[0-9]+$' then
      return jsonb_build_object('ok', false, 'error', 'station_key_invalid', 'station_index', i);
    end if;
    if k = any(v_keys) then return jsonb_build_object('ok', false, 'error', 'station_key_duplicate', 'station_index', i); end if;
    v_keys := v_keys || k;
    v_steps := v_steps || jsonb_build_array(v_step || jsonb_build_object('step_index', i, 'station_key', k));
    i := i + 1;
  end loop;
  if not public.fn_research_path_steps_valid(v_steps) then raise exception 'invalid research path step envelope' using errcode = '22023'; end if;
  k := public.fn_research_path_reused_key_v1(p_path_id, v_steps);
  if k is not null then return jsonb_build_object('ok', false, 'error', 'station_key_reused', 'station_key', k); end if;

  insert into public.research_path_revisions(path_id, revision_no, parent_revision_id, created_by_user_id, steps, provenance, representation)
  values (p_path_id, v_latest.revision_no + 1, v_latest.id, v_uid, v_steps,
    (coalesce(p_provenance, '{}'::jsonb) - 'governance_status' - 'access_scope' - 'published_at') || jsonb_build_object('save_key', v_key, 'saved_by_user', true),
    coalesce(p_representation - 'publication', public.fn_research_path_place_v1(v_steps)))
  returning * into v_row;
  return jsonb_build_object('ok', true, 'idempotent_replay', false, 'path_id', p_path_id, 'revision_id', v_row.id, 'revision_no', v_row.revision_no,
    'created_at', v_row.created_at, 'steps', v_row.steps, 'representation', v_row.representation);
end
$function$;

create function public.fn_research_path_save_revision_v1(
  p_path_id uuid, p_steps jsonb, p_expected_revision_no integer, p_save_key text default null, p_representation jsonb default null, p_provenance jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
begin
  if jsonb_typeof(p_steps) = 'array' and jsonb_array_length(p_steps) > 500 or octet_length(p_steps::text) > 491520 then
    raise exception 'p_steps payload too large' using errcode = '22023';
  end if;
  if p_representation is not null and (jsonb_typeof(p_representation) <> 'object' or octet_length(p_representation::text) > 131072)
     or p_provenance is null or jsonb_typeof(p_provenance) <> 'object' or octet_length(p_provenance::text) > 65536 then
    raise exception 'representation/provenance must be bounded json objects' using errcode = '22023';
  end if;
  return public.fn_research_path_write_v1(p_path_id, p_steps, p_expected_revision_no, p_save_key, p_representation,
    p_provenance || jsonb_build_object('writer', 'fn_research_path_save_revision_v1'));
end
$function$;

create function public.fn_research_path_restore_v1(p_path_id uuid, p_revision_no integer, p_expected_revision_no integer, p_save_key text default null)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
declare v_old public.research_path_revisions;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '42501'; end if;
  select r.* into v_old from public.research_path_revisions r join public.research_paths p on p.id = r.path_id
   where p.id = p_path_id and p.created_by_user_id = auth.uid() and r.revision_no = p_revision_no;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  return public.fn_research_path_write_v1(p_path_id, v_old.steps, p_expected_revision_no, p_save_key, v_old.representation,
    jsonb_build_object('writer', 'fn_research_path_restore_v1', 'restored_from_revision_no', p_revision_no));
end
$function$;

create function public.fn_research_path_list_v1(p_limit integer default 24, p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
declare v_uid uuid := auth.uid(); v_limit integer := least(greatest(coalesce(p_limit, 24), 1), 50); v_offset integer := least(greatest(coalesce(p_offset, 0), 0), 10000);
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  return jsonb_build_object('ok', true, 'limit', v_limit, 'offset', v_offset,
    'total', (select count(*) from public.research_paths where created_by_user_id = v_uid),
    'items', coalesce((select jsonb_agg(x.item order by x.updated_at desc, x.id) from (
      select p.id, l.created_at as updated_at, jsonb_build_object(
        'path_id', p.id, 'created_at', p.created_at, 'updated_at', l.created_at, 'revision_id', l.id, 'revision_no', l.revision_no,
        'station_count', jsonb_array_length(l.steps),
        'title', coalesce(o.representation #>> '{publication,title}', p.identity_metadata->>'root_label', l.representation->>'label'),
        'life_journey', public.fn_research_path_life_trace_v1(l.steps) or public.fn_research_path_life_trace_v1(p.identity_metadata),
        'forked_from', p.identity_metadata->'forked_from_slug',
        'kind', k.look->'kind', 'house', k.look->'house',
        'slug', p.public_slug,
        'published_revision_no', o.revision_no, 'published_at', o.published_at,
        'state', case when p.publication_withheld_at is not null then 'withheld' when o.id is null then 'private'
                      when o.governance_status in ('approved', 'canonical') then 'library'
                      when o.representation #>> '{publication,library}' = 'requested' then 'library_requested' else 'address' end) as item
        from public.research_paths p
        join lateral (select * from public.research_path_revisions r where r.path_id = p.id order by r.revision_no desc limit 1) l on true
        cross join lateral (select public.fn_research_path_look_v1(p.id, l.revision_no) as look) k
        left join public.research_path_revisions o on o.path_id = p.id and o.access_scope = 'public'
       where p.created_by_user_id = v_uid
       order by l.created_at desc, p.id limit v_limit offset v_offset) x), '[]'::jsonb));
end
$function$;

-- The revisions of one journey, newest first. With p_revision_no: that one revision with its stations, to look before restoring.
create function public.fn_research_path_revisions_v1(p_path_id uuid, p_revision_no integer default null, p_before_revision_no integer default null, p_limit integer default 50)
returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
declare v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 100);
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if not exists (select 1 from public.research_paths where id = p_path_id and created_by_user_id = auth.uid()) then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  return jsonb_build_object('ok', true, 'path_id', p_path_id, 'items', coalesce((select jsonb_agg(x.item order by x.revision_no desc) from (
    select r.revision_no, jsonb_build_object('revision_id', r.id, 'revision_no', r.revision_no, 'created_at', r.created_at,
        'station_count', jsonb_array_length(r.steps), 'public', r.access_scope = 'public',
        'restored_from_revision_no', r.provenance->'restored_from_revision_no')
      || case when p_revision_no is null then '{}'::jsonb else jsonb_build_object('steps', r.steps, 'representation', r.representation) end as item
      from public.research_path_revisions r
     where r.path_id = p_path_id and (p_revision_no is null or r.revision_no = p_revision_no)
       and (p_before_revision_no is null or r.revision_no < p_before_revision_no)
     order by r.revision_no desc limit v_limit) x), '[]'::jsonb));
end
$function$;

-- 5. Publication: always an explicit act on one named revision.

-- Close the open library request of a journey in the EXISTING suggestions queue (same pattern as els_resolve_suggestions).
create or replace function public.fn_research_path_resolve_request_v1(p_path_id uuid, p_status text)
returns void language sql set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
  update public.system_suggestions set status = p_status, decided_at = now()
   where detector = 'journey_library_request' and observed->>'path_id' = p_path_id::text and status in ('pending', 'later')
$function$;

-- Take the public revision back to private. The revision, the address and every other revision stay.
-- The closed row remembers what was public and when (was_public): a citation of an earlier published revision can be opened later without guessing. No reader returns it.
create function public.fn_research_path_unpublish_v1(p_path_id uuid, p_mark jsonb)
returns void language sql set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
  update public.research_path_revisions
     set access_scope = 'private', published_at = null, governance_status = 'candidate', representation = representation - 'publication',
         provenance = provenance || p_mark || jsonb_build_object('was_public', jsonb_build_object('published_at', published_at, 'publication', representation->'publication'))
   where path_id = p_path_id and access_scope = 'public'
$function$;

create function public.fn_research_path_publish_v1(
  p_path_id uuid, p_revision_no integer, p_title text, p_summary text default null, p_show_name boolean default false,
  p_library boolean default false, p_preview boolean default false)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
declare
  v_uid uuid := auth.uid();
  v_admin boolean := coalesce(public.rd_is_admin(), false);
  v_path public.research_paths;
  v_rev public.research_path_revisions;
  v_title text; v_summary text; v_look jsonb; v_card jsonb; v_reason text; v_base text; v_slug text; n integer := 1;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if not public.fn_research_path_public_open_v1() then return jsonb_build_object('ok', false, 'error', 'publishing_locked'); end if;
  if not v_admin and exists (select 1 from public.community_account_standing_v1 where user_id = v_uid and state = 'suspended' and suspended_until > now()) then
    return jsonb_build_object('ok', false, 'error', 'account_suspended');
  end if;
  select * into v_path from public.research_paths where id = p_path_id and created_by_user_id = v_uid for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if v_path.publication_withheld_at is not null then return jsonb_build_object('ok', false, 'error', 'withheld'); end if;
  select * into v_rev from public.research_path_revisions where path_id = p_path_id and revision_no = p_revision_no;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;

  v_title := btrim(regexp_replace(regexp_replace(coalesce(p_title, ''), '[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g'), '[[:space:][:cntrl:]]+', ' ', 'g'));
  v_summary := nullif(btrim(regexp_replace(regexp_replace(coalesce(p_summary, ''), '[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g'), '[[:space:][:cntrl:]]+', ' ', 'g')), '');
  if length(v_title) not between 2 and 120 then return jsonb_build_object('ok', false, 'error', 'title_invalid'); end if;
  if length(v_summary) > 600 then return jsonb_build_object('ok', false, 'error', 'summary_too_long'); end if;

  -- One trace of the life journey anywhere in the history of this journey keeps all of it private, also when a later edit dropped the trace.
  if public.fn_research_path_life_trace_v1(v_path.identity_metadata)
     or exists (select 1 from public.research_path_revisions r where r.path_id = p_path_id
                 and (public.fn_research_path_life_trace_v1(r.steps) or public.fn_research_path_life_trace_v1(r.representation - 'publication'))) then
    return jsonb_build_object('ok', false, 'error', 'life_journey_private');
  end if;
  -- A journey its owner marked personal is not published by mistake: first a revision that says it is a research journey.
  v_look := public.fn_research_path_look_v1(p_path_id, p_revision_no);
  if v_look->>'kind' = 'personal' then return jsonb_build_object('ok', false, 'error', 'personal_journey'); end if;
  v_reason := public.fn_research_path_publishable_v1(v_rev.steps, v_rev.representation - 'publication');
  if v_reason is null and public.fn_research_path_reused_key_v1(p_path_id, v_rev.steps) is not null then v_reason := 'station_key_reused'; end if;
  if v_reason is null then v_reason := public.fn_research_path_station_gate_v1(v_rev.steps); end if;
  if v_reason is not null then
    return jsonb_strip_nulls(jsonb_build_object('ok', false, 'error', split_part(v_reason, ':', 1), 'station_index', nullif(split_part(v_reason, ':', 2), '')::integer));
  end if;

  v_card := jsonb_build_object('title', v_title, 'summary', v_summary, 'house', v_look->'house', 'show_name', coalesce(p_show_name, false),
    'library', case when not coalesce(p_library, false) then 'none' when v_admin then 'approved' else 'requested' end);
  if coalesce(p_preview, false) then   -- exactly what a guest would receive; nothing is written
    return jsonb_build_object('ok', true, 'preview', true, 'slug', v_path.public_slug, 'title', v_title, 'summary', v_summary, 'house', v_look->'house',
      'stations', public.fn_research_path_public_gate_steps_v1(public.fn_research_path_public_steps_v1(v_rev.steps)));
  end if;
  -- The same act again changes nothing (an administrator's later decision about the library is kept).
  if v_rev.access_scope = 'public' and (v_rev.representation->'publication') - 'library' = v_card - 'library'
     and (v_card->>'library' = 'none' or v_rev.representation #>> '{publication,library}' in ('requested', 'approved')) then
    return jsonb_build_object('ok', true, 'unchanged', true, 'path_id', p_path_id, 'slug', v_path.public_slug, 'revision_no', p_revision_no,
      'published_at', v_rev.published_at, 'library', v_rev.representation #> '{publication,library}');
  end if;

  if v_path.public_slug is null then
    perform pg_advisory_xact_lock(hashtextextended('research-path-slug', 0));
    v_base := btrim(left(btrim(regexp_replace(regexp_replace(lower(v_title), '[\u0591-\u05C7]', '', 'g'), '[^a-z0-9א-ת]+', '-', 'g'), '-'), 60), '-');
    if v_base = '' then v_base := 'journey'; end if;
    if v_base in ('new', 'edit', 'me', 'all', 'library', 'search', 'page') then v_base := 'journey-' || v_base; end if;
    v_slug := v_base;
    while exists (select 1 from public.research_paths where public_slug = v_slug) loop n := n + 1; v_slug := v_base || '-' || n; end loop;
    update public.research_paths set public_slug = v_slug where id = p_path_id;
  else
    v_slug := v_path.public_slug;
  end if;

  perform public.fn_research_path_unpublish_v1(p_path_id, jsonb_build_object('replaced_at', now()));
  perform public.fn_research_path_resolve_request_v1(p_path_id, 'rejected');
  update public.research_path_revisions
     set access_scope = 'public', published_at = now(), governance_status = case when v_card->>'library' = 'approved' then 'approved' else 'candidate' end,
         representation = representation || jsonb_build_object('publication', v_card)
   where id = v_rev.id returning * into v_rev;
  if v_card->>'library' = 'requested' then
    perform public.suggest_add('research', 'journey_library_request', format('בקשה להוסיף מסע לספרייה: «%s»', v_title),
      'בעל המסע ביקש להופיע בספריית המסעות. זו בקשה ואינה אישור. ההחלטה למנהל (fn_research_path_moderate_v1).',
      jsonb_build_object('path_id', p_path_id, 'revision_id', v_rev.id, 'slug', v_slug, 'source', 'owner_request'),
      100, 1, 'הופעה בספריית המסעות, רק באישור מנהל',
      'journey_library_request:' || p_path_id::text || ':' ||
        (select count(*) from public.system_suggestions where detector = 'journey_library_request' and observed->>'path_id' = p_path_id::text)::text);
  end if;
  return jsonb_build_object('ok', true, 'path_id', p_path_id, 'slug', v_slug, 'revision_no', p_revision_no, 'published_at', v_rev.published_at, 'library', v_card->'library');
end
$function$;

-- Hiding works always, also while publishing is locked or the account is suspended.
create function public.fn_research_path_hide_v1(p_path_id uuid)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
declare v_slug text;
begin
  if auth.uid() is null then raise exception 'authentication required' using errcode = '42501'; end if;
  select public_slug into v_slug from public.research_paths where id = p_path_id and created_by_user_id = auth.uid() for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  perform public.fn_research_path_unpublish_v1(p_path_id, jsonb_build_object('hidden_at', now()));
  perform public.fn_research_path_resolve_request_v1(p_path_id, 'rejected');
  return jsonb_build_object('ok', true, 'path_id', p_path_id, 'slug', v_slug, 'state', 'private');
end
$function$;

-- Administrator only, on a journey that is or was public. approve/decline name the exact revision that was read.
create function public.fn_research_path_moderate_v1(p_slug text, p_action text, p_revision_id uuid default null)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
declare v_path public.research_paths; v_mark jsonb := jsonb_build_object('moderation', jsonb_build_object('action', p_action, 'at', now()));
begin
  if not coalesce(public.rd_is_admin(), false) then raise exception 'not authorized' using errcode = '42501'; end if;
  if p_action is null or p_action not in ('approve', 'decline', 'withhold', 'release') then raise exception 'bad action' using errcode = '22023'; end if;
  select * into v_path from public.research_paths where public_slug = p_slug for update;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  if p_action in ('approve', 'decline') then
    update public.research_path_revisions
       set governance_status = case p_action when 'approve' then 'approved' else 'candidate' end, provenance = provenance || v_mark,
           representation = jsonb_set(representation, '{publication,library}', to_jsonb(case p_action when 'approve' then 'approved' else 'declined' end))
     where path_id = v_path.id and access_scope = 'public' and id = p_revision_id;
    if not found then return jsonb_build_object('ok', false, 'error', 'revision_changed'); end if;
    perform public.fn_research_path_resolve_request_v1(v_path.id, case p_action when 'approve' then 'accepted' else 'rejected' end);
  elsif p_action = 'withhold' then
    update public.research_paths set publication_withheld_at = coalesce(publication_withheld_at, now()) where id = v_path.id;
    perform public.fn_research_path_unpublish_v1(v_path.id, v_mark);
    perform public.fn_research_path_resolve_request_v1(v_path.id, 'rejected');
  else
    update public.research_paths set publication_withheld_at = null where id = v_path.id;   -- stays private until its owner publishes again
  end if;
  return jsonb_build_object('ok', true, 'slug', p_slug, 'action', p_action);
end
$function$;

-- 6. Public readers. No path id, revision id, revision number or user id ever leaves here; hidden, withheld and never-existing all answer not_found.
create function public.fn_research_path_public_v1(p_slug text)
returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
declare v jsonb;
begin
  if public.fn_research_path_public_open_v1() then
    select jsonb_build_object('ok', true, 'slug', p.public_slug, 'title', r.representation #> '{publication,title}', 'summary', r.representation #> '{publication,summary}',
        'house', r.representation #> '{publication,house}',
        'author_name', case when (r.representation #>> '{publication,show_name}')::boolean then (select nullif(btrim(u.display_name), '') from public.users u where u.id = p.created_by_user_id) end,
        'published_at', r.published_at, 'in_library', r.governance_status in ('approved', 'canonical'),
        'forked_from', (select jsonb_build_object('slug', pp.public_slug, 'title', pr.representation #> '{publication,title}')
            from public.research_paths pp join public.research_path_revisions pr on pr.path_id = pp.id and pr.access_scope = 'public' where pp.id = p.parent_path_id),
        'stations', public.fn_research_path_public_gate_steps_v1(public.fn_research_path_public_steps_v1(r.steps)))
      into v
      from public.research_paths p join public.research_path_revisions r on r.path_id = p.id and r.access_scope = 'public'
     where p.public_slug = p_slug and p.publication_withheld_at is null
       and public.fn_research_path_publishable_v1(r.steps, r.representation - 'publication') is null;   -- checked again on every read
  end if;
  return coalesce(v, jsonb_build_object('ok', false, 'error', 'not_found'));
end
$function$;

-- The library, and "journeys that pass here": only what an administrator approved. With an entity, each item names the station to open.
create function public.fn_research_path_library_v1(
  p_sort text default 'new', p_limit integer default 24, p_offset integer default 0, p_query text default null, p_entity_type text default null, p_entity_ref text default null)
returns jsonb language plpgsql stable security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
declare
  v_limit integer := least(greatest(coalesce(p_limit, 24), 1), 50); v_offset integer := least(greatest(coalesce(p_offset, 0), 0), 10000);
  v_query text := nullif(btrim(left(p_query, 120)), ''); v_total bigint := 0; v_items jsonb;
  v_entity jsonb := case when p_entity_type is not null or p_entity_ref is not null
    then jsonb_build_array(jsonb_build_object('entity_type', p_entity_type, 'entity_ref', p_entity_ref)) end;
begin
  if p_sort is null or p_sort not in ('new', 'old', 'title') then raise exception 'bad sort' using errcode = '22023'; end if;
  if v_entity is not null and (p_entity_type is null or p_entity_ref is null) then raise exception 'entity type and ref go together' using errcode = '22023'; end if;
  if public.fn_research_path_public_open_v1() then
    with m as (
      select p.public_slug, p.created_by_user_id, r.published_at, r.steps, r.representation->'publication' as card
        from public.research_path_revisions r join public.research_paths p on p.id = r.path_id
       where r.access_scope = 'public' and r.governance_status in ('approved', 'canonical') and p.publication_withheld_at is null and p.public_slug is not null
         and (v_entity is null or r.steps @> v_entity)
         and (v_query is null or strpos(lower(concat_ws(' ', r.representation #>> '{publication,title}', r.representation #>> '{publication,summary}')), lower(v_query)) > 0)
    ), pg as (
      select m.*, row_number() over (order by case when p_sort = 'new' then published_at end desc, case when p_sort = 'old' then published_at end,
          case when p_sort = 'title' then card->>'title' end, public_slug) as n from m
       order by n limit v_limit offset v_offset
    )
    select (select count(*) from m), (select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'slug', pg.public_slug, 'title', pg.card->'title', 'summary', pg.card->'summary', 'house', pg.card->'house', 'published_at', pg.published_at, 'station_count', jsonb_array_length(pg.steps),
        'author_name', case when (pg.card->>'show_name')::boolean then (select nullif(btrim(u.display_name), '') from public.users u where u.id = pg.created_by_user_id) end,
        'first', (public.fn_research_path_public_gate_steps_v1(public.fn_research_path_public_steps_v1(jsonb_build_array(pg.steps->0)))->0) - 'step_index',
        'station_key', case when v_entity is not null then (select s->>'station_key' from jsonb_array_elements(pg.steps) with ordinality as e(s, o)
            where s @> (v_entity->0) order by o limit 1) end)) order by pg.n) from pg)
      into v_total, v_items;
  end if;
  return jsonb_build_object('ok', true, 'sort', p_sort, 'limit', v_limit, 'offset', v_offset, 'total', v_total, 'items', coalesce(v_items, '[]'::jsonb));
end
$function$;

-- 7. A private copy of a published journey, from its start up to one station (default: all of it). It carries only what the public already sees,
-- without the notes: those are the words of the first writer, and stay with the first journey.
-- fn_research_path_fork_v1 stays the branch of my own private path.
create function public.fn_research_path_fork_public_v1(p_slug text, p_station_key text default null, p_fork_key text default null)
returns jsonb language plpgsql security definer set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
declare
  v_uid uuid := auth.uid(); v_key text := nullif(btrim(coalesce(p_fork_key, '')), '');
  v_src record; v_page jsonb; v_steps jsonb; v_last integer; v_id uuid;
begin
  if v_uid is null then raise exception 'authentication required' using errcode = '42501'; end if;
  if length(v_key) > 160 then raise exception 'p_fork_key too long' using errcode = '22023'; end if;
  if v_key is not null then
    perform pg_advisory_xact_lock(hashtextextended('research-path-fork:' || v_uid::text || ':' || v_key, 0));
    select id into v_id from public.research_paths where created_by_user_id = v_uid and identity_metadata->>'fork_key' = v_key and identity_metadata->>'forked_from_slug' = p_slug limit 1;
    if found then return public.fn_research_path_resume_v1(v_id) || jsonb_build_object('idempotent_replay', true); end if;
  end if;
  perform 1 from public.research_paths where public_slug = p_slug for share;   -- its owner cannot replace the revision between the two reads
  v_page := public.fn_research_path_public_v1(p_slug);   -- the same door as every guest: lock, hold and safety rules included
  v_steps := v_page->'stations';
  if v_steps is null then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  select p.id, r.id as revision_id into v_src from public.research_paths p join public.research_path_revisions r on r.path_id = p.id and r.access_scope = 'public' where p.public_slug = p_slug;
  if not found then return jsonb_build_object('ok', false, 'error', 'not_found'); end if;
  v_last := case when p_station_key is null then jsonb_array_length(v_steps) - 1
    else (select o - 1 from jsonb_array_elements(v_steps) with ordinality as e(s, o) where s->>'station_key' = p_station_key) end;
  if v_last is null then return jsonb_build_object('ok', false, 'error', 'station_not_found'); end if;
  select jsonb_agg(s - 'public_note' order by o) into v_steps from jsonb_array_elements(v_steps) with ordinality as e(s, o) where o - 1 <= v_last;

  insert into public.research_paths(created_by_user_id, parent_path_id, branch_point_revision_id, branch_point_step_index, identity_metadata)
  values (v_uid, v_src.id, v_src.revision_id, v_last, jsonb_build_object('root_type', v_steps #> '{0,entity_type}', 'root_ref', v_steps #> '{0,entity_ref}',
    'root_label', v_steps #> '{0,label_key}', 'forked_from_slug', p_slug, 'fork_key', v_key)) returning id into v_id;
  insert into public.research_path_revisions(path_id, revision_no, created_by_user_id, steps, provenance, representation)
  values (v_id, 1, v_uid, v_steps, jsonb_build_object('writer', 'fn_research_path_fork_public_v1', 'forked_from_slug', p_slug, 'fork_key', v_key, 'saved_by_user', true),
    public.fn_research_path_place_v1(v_steps) || jsonb_build_object('journey', jsonb_build_object('kind', 'research', 'house', v_page->'house')));
  return public.fn_research_path_resume_v1(v_id) || jsonb_build_object('idempotent_replay', false);
end
$function$;

-- 8. Account erasure (erasure_my_account_prepare_v2) keeps running unchanged: it redacts private revisions and detaches the owner.
-- It keeps every public revision, a rule written for approved material. A journey nobody approved must go with its owner, and an approved one keeps only its public part.
create or replace function public.fn_research_path_owner_detached_v1()
returns trigger language plpgsql set search_path to 'pg_catalog', 'public', 'pg_temp' as $function$
begin
  update public.research_path_revisions set access_scope = 'private', published_at = null, steps = '[]'::jsonb, representation = '{}'::jsonb,
      provenance = jsonb_build_object('erasure_state', 'private_redacted', 'erased_at', now())
   where path_id = old.id and access_scope = 'public' and governance_status = 'candidate';
  update public.research_path_revisions set steps = public.fn_research_path_public_steps_v1(steps),
      representation = jsonb_build_object('publication', representation->'publication')
   where path_id = old.id and access_scope = 'public';
  if not found then new.public_slug := null; end if;   -- the address was made of the owner's title
  perform public.fn_research_path_resolve_request_v1(old.id, 'rejected');
  return new;
end
$function$;
create or replace trigger trg_research_paths_owner_detached before update of created_by_user_id on public.research_paths
  for each row when (old.created_by_user_id is not null and new.created_by_user_id is null) execute function public.fn_research_path_owner_detached_v1();

-- 9. Closed at birth.
insert into public.site_flags(key, enabled, mode, message)
select 'lock_journeys', true, 'all', 'ספריית המסעות בהכנה ופתוחה כרגע למנהל בלבד.'
 where not exists (select 1 from public.site_flags where key = 'lock_journeys');

-- 10. Permissions. The tables stay closed (RLS on, no policy, no client grant); the functions below are the only doors.
do $grants$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname in (
      'fn_research_path_life_trace_v1','fn_research_path_public_steps_v1','fn_research_path_publishable_v1','fn_research_path_reused_key_v1','fn_research_path_public_open_v1',
      'fn_research_path_look_v1','fn_research_path_place_v1','fn_research_path_write_v1','fn_research_path_resolve_request_v1','fn_research_path_unpublish_v1','fn_research_path_owner_detached_v1',
      'fn_research_path_save_revision_v1','fn_research_path_restore_v1','fn_research_path_list_v1','fn_research_path_revisions_v1','fn_research_path_publish_v1',
      'fn_research_path_hide_v1','fn_research_path_moderate_v1','fn_research_path_fork_public_v1','fn_research_path_public_v1','fn_research_path_library_v1') loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f.sig);
  end loop;
end
$grants$;
grant execute on function
  public.fn_research_path_save_revision_v1(uuid,jsonb,integer,text,jsonb,jsonb),
  public.fn_research_path_restore_v1(uuid,integer,integer,text),
  public.fn_research_path_list_v1(integer,integer),
  public.fn_research_path_revisions_v1(uuid,integer,integer,integer),
  public.fn_research_path_publish_v1(uuid,integer,text,text,boolean,boolean,boolean),
  public.fn_research_path_hide_v1(uuid),
  public.fn_research_path_moderate_v1(text,text,uuid),
  public.fn_research_path_fork_public_v1(text,text,text)
  to authenticated;
grant execute on function public.fn_research_path_public_v1(text), public.fn_research_path_library_v1(text,integer,integer,text,text,text) to anon, authenticated, service_role;
-- The table check runs with the writer's rights, so the server role needs the two pure checks (as it already has fn_research_path_steps_valid).
grant execute on function public.fn_research_path_publishable_v1(jsonb,jsonb), public.fn_research_path_life_trace_v1(jsonb) to service_role;

comment on function public.fn_research_path_save_revision_v1(uuid,jsonb,integer,text,jsonb,jsonb) is
'My journey, edited (order, content, removal) as a NEW private revision. Needs the revision the editor started from; answers revision_conflict otherwise. Keeps every station_key it receives, gives one only to a station without a key, and never moves a key to another entity.';
comment on function public.fn_research_path_publish_v1(uuid,integer,text,text,boolean,boolean,boolean) is
'Explicit publication of one named revision by its owner. p_preview returns the exact public payload without writing. p_library only asks: the library needs an administrator. Refuses any trace of the life journey, and a journey marked personal.';
comment on function public.fn_research_path_public_v1(text) is
'One published journey by address, for everyone: its style, and a closed list of station fields with the writer''s public note. No user, path or revision ids, no private reason or context.';
comment on function public.fn_research_path_library_v1(text,integer,integer,text,text,text) is
'Approved journeys, paged and sorted. With an entity (type + ref): the journeys that pass through it, each with the station to open.';
notify pgrst, 'reload schema';
commit;
