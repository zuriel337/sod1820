-- Fixture for the isolated test: the live tables, triggers and READERS of the surfaces (home, statistics, researcher page, number page, community, tree), 24.12.2026.
-- Function bodies are letter for letter. No rows of content. Load after live-schema-and-engine.sql.
set check_function_bodies = off;
create schema if not exists storage; create schema if not exists extensions;
create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, metadata jsonb);
create table public.analytics_cache(
  cache_key text not null,
  payload jsonb not null,
  computed_at timestamp with time zone default now() not null,
  cache_kind text,
  producer text,
  producer_version text,
  input_identity text,
  expires_at timestamp with time zone,
  invalidated_at timestamp with time zone,
  invalidation_reason text,
  billable_state text,
  hit_count bigint default 0 not null,
  last_hit_at timestamp with time zone,
  PRIMARY KEY (cache_key)
);
create table public.anchor_families(
  id uuid default gen_random_uuid() not null,
  root integer not null,
  primary_value integer,
  mirror_values integer[] default '{}'::integer[],
  zero_shift_values integer[] default '{}'::integer[],
  hebrew_terms text[] default '{}'::text[],
  bridges jsonb default '[]'::jsonb,
  evidence_count integer default 0,
  methods text[] default '{}'::text[],
  status text default 'discovered'::text not null,
  note text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  review_notes text,
  PRIMARY KEY (id)
);
create table public.bidim(
  word_id uuid,
  phrase text,
  method text,
  value bigint,
  priority integer,
  category text,
  is_verified boolean,
  bid_id text,
  method_version integer,
  operator text,
  dependency_version_snapshot jsonb,
  computed_at timestamp with time zone,
  engine_run_id uuid,
  provenance_state text default 'governed'::text not null,
  verified_at timestamp with time zone,
  verified_run_id uuid,
  verified_method_version integer,
  verified_mismatch_value bigint
);
create table public.contributor_content(
  id uuid default gen_random_uuid() not null,
  contributor_id uuid not null,
  kind text default 'note'::text not null,
  title text,
  body text,
  value integer,
  image_url text,
  link_url text,
  is_public boolean default false not null,
  is_personal boolean default false not null,
  sort integer default 0 not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  media jsonb default '[]'::jsonb,
  ref text,
  ref_type text,
  PRIMARY KEY (id)
);
create table public.edges(
  id uuid default gen_random_uuid() not null,
  from_node uuid,
  to_node uuid,
  relation_type text not null,
  weight double precision default 1.0,
  metadata jsonb default '{}'::jsonb,
  created_at timestamp with time zone default now(),
  PRIMARY KEY (id)
);
create table public.els_records(
  id uuid default gen_random_uuid() not null,
  title text not null,
  search_term text,
  torah_book text,
  torah_section text,
  skip_distance integer,
  image_url text,
  description text,
  primary_number integer,
  anchor_numbers integer[],
  importance integer default 3,
  visibility text default 'public'::text,
  status text default 'draft'::text,
  created_at timestamp with time zone default now(),
  owner_user_id uuid,
  author_name text,
  visitor_id text,
  positions jsonb,
  source text default 'admin'::text,
  scope text default 'torah'::text,
  direction text,
  slug text,
  self_published boolean default false not null,
  home_hidden boolean default false not null,
  corpus_id text,
  term_norm text,
  start_index integer,
  engine_detail jsonb,
  library_published_at timestamp with time zone,
  auto_published boolean default false not null,
  PRIMARY KEY (id)
);
create table public.gallery_images(
  id uuid default gen_random_uuid() not null,
  wp_image_id integer not null,
  gallery_id uuid not null,
  wp_gallery_id integer not null,
  name text,
  description text,
  image_url text,
  ordering integer,
  published smallint,
  created_at timestamp with time zone default now(),
  space text default 'core'::text not null,
  image_url_old text,
  ocr_text text,
  ocr_numbers integer[],
  ocr_status text default 'pending'::text,
  ocr_at timestamp with time zone,
  ocr_highlight integer[],
  occurred_at date,
  all_values integer[],
  primary_value integer,
  related_values integer[],
  source text default 'update'::text,
  importance smallint default 20,
  curation_status text default 'raw'::text,
  is_revelation_anchor boolean default false,
  image_type text,
  related_post_id uuid,
  ocr_meta jsonb,
  curator_hidden boolean default false not null,
  tags text[] default '{}'::text[],
  min_tier smallint default 0 not null,
  stream_at timestamp with time zone default now(),
  treasure boolean default false not null,
  thumb_url text,
  retention text default 'image_and_text'::text not null,
  primary_value_source text,
  PRIMARY KEY (id)
);
create table public.group_source_public_media(
  update_id uuid not null,
  media_kind text not null,
  object_path text not null,
  content_type text not null,
  byte_size bigint not null,
  published_at timestamp with time zone default now() not null,
  PRIMARY KEY (update_id)
);
create table public.nodes(
  id uuid default gen_random_uuid() not null,
  type text not null,
  label text not null,
  description text,
  metadata jsonb default '{}'::jsonb,
  is_active boolean default true,
  created_at timestamp with time zone default now(),
  rule_id text,
  rule_version integer default 1,
  depends_on text[],
  supersedes_version integer,
  weight smallint default 1,
  hebrew_date text,
  axis_theme text,
  gallery_id uuid,
  identity_key text,
  PRIMARY KEY (id)
);
create table public.number_anchors(
  value integer not null,
  category text,
  fact text not null,
  hint text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  PRIMARY KEY (value)
);
create table public.posts(
  id bigint not null,
  title text,
  content text,
  date timestamp with time zone,
  slug text,
  link text,
  images text[],
  categories text[],
  created_at timestamp with time zone default now(),
  wp_id bigint,
  image_url text,
  excerpt text,
  author text,
  tags text[] default '{}'::text[],
  modified timestamp with time zone,
  source text default 'wordpress'::text not null,
  tree_priority smallint,
  space text default 'core'::text not null,
  content_old text,
  verified boolean default false not null,
  verified_at timestamp with time zone,
  verified_by text,
  ai_addition text,
  ai_touched boolean default false not null,
  ai_touched_note text,
  verify_level text default 'none'::text not null,
  convergence_score smallint default 0 not null,
  convergence_axes text[] default '{}'::text[],
  has_1820 boolean default false not null,
  verify_signature text,
  has_1820_seal boolean default false not null,
  ai_number integer,
  share_to_fb boolean default false not null,
  fb_posted_at timestamp with time zone,
  fb_post_id text,
  fb_error text,
  theme text default 'auto'::text not null,
  authors text[],
  axis_pin smallint,
  thumb_url text,
  home_hidden boolean default false not null,
  cipher_slug text,
  PRIMARY KEY (id)
);
create table public.relation_evidence(
  id uuid default gen_random_uuid() not null,
  relation_type text not null,
  method text not null,
  a_phrase text not null,
  b_phrase text not null,
  value integer,
  note text,
  source text default 'engine_scan'::text not null,
  engine_verified boolean default false not null,
  status text default 'candidate'::text not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  rejection_reason text,
  PRIMARY KEY (id)
);
create table public.research_object_revisions(
  id bigint generated by default as identity not null,
  research_object_id uuid not null,
  research_object_source_uid text,
  research_object_claim_uid text,
  change_kind text not null,
  changed_fields text[] default '{}'::text[] not null,
  before_snapshot jsonb not null,
  statement_before text,
  successor_id uuid,
  actor uuid,
  actor_fallback text not null,
  occurred_at timestamp with time zone default now() not null,
  PRIMARY KEY (id)
);
create table public.site_flags(
  key text not null,
  enabled boolean default false not null,
  message text,
  updated_at timestamp with time zone default now() not null,
  mode text default 'all'::text not null,
  PRIMARY KEY (key)
);
create table public.topic_cards(
  id uuid default gen_random_uuid() not null,
  slug text not null,
  title text not null,
  subtitle text,
  search_terms text[] default '{}'::text[],
  image_ids uuid[] default '{}'::uuid[],
  numbers integer[] default '{}'::integer[],
  highlight_numbers integer[] default '{}'::integer[],
  findings jsonb default '{}'::jsonb,
  status text default 'draft'::text,
  quality smallint default 0,
  created_by text default 'ai'::text,
  created_at timestamp with time zone default now(),
  approved_at timestamp with time zone,
  node_id uuid,
  occurred_at date,
  meter_score integer,
  PRIMARY KEY (id)
);
create table public.wa_account_links(
  id bigint generated by default as identity not null,
  user_id uuid not null,
  phone text not null,
  verified_at timestamp with time zone default now() not null,
  created_at timestamp with time zone default now() not null,
  credited_msgs integer default 0 not null,
  welcomed_at timestamp with time zone,
  PRIMARY KEY (id)
);
create unique index bidim_bid_id_uidx on public.bidim (bid_id);
CREATE OR REPLACE FUNCTION public.topic_cards_public_findings(f jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE PARALLEL SAFE STRICT
 SET search_path TO 'public'
AS $function$
begin
  if jsonb_typeof(f) = 'object' then
    return coalesce(
      (select jsonb_object_agg(e.k, public.topic_cards_public_findings(e.v))
         from jsonb_each(f) as e(k, v)
        where e.k not like '\_%'),
      '{}'::jsonb);
  elsif jsonb_typeof(f) = 'array' then
    return coalesce(
      (select jsonb_agg(public.topic_cards_public_findings(x.e) order by x.ord)
         from jsonb_array_elements(f) with ordinality as x(e, ord)),
      '[]'::jsonb);
  else
    return f;
  end if;
end
$function$;
CREATE OR REPLACE FUNCTION public.analytics_cache_get_v1(p_key text, p_producer text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_payload jsonb;
  v_version text;
begin
  v_version := public.analytics_cache_producer_version_v1(p_producer);
  if v_version is null then return null; end if;

  select c.payload into v_payload
  from public.analytics_cache c
  where c.cache_key=p_key
    and c.cache_kind='memoized_result'
    and c.producer=p_producer
    and c.producer_version=v_version
    and c.input_identity=p_key
    and c.invalidated_at is null
    and c.expires_at > now();

  if v_payload is not null then
    update public.analytics_cache
       set hit_count=hit_count+1,last_hit_at=now()
     where cache_key=p_key
       and producer_version=v_version
       and invalidated_at is null;
  end if;
  return v_payload;
end
$function$;
CREATE OR REPLACE FUNCTION public.analytics_cache_producer_version_v1(p_producer text)
 RETURNS text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare
  v_n int;
  v_hash text;
begin
  select count(*), min(md5(pg_catalog.pg_get_functiondef(p.oid)))
    into v_n,v_hash
  from pg_catalog.pg_proc p
  join pg_catalog.pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname=p_producer and p.prokind='f';
  if v_n <> 1 then return null; end if;
  return v_hash;
end
$function$;
CREATE OR REPLACE FUNCTION public.bidim_sync()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  m record; v bigint; pr int;
  v_run uuid := gen_random_uuid();
  v_bid text;
begin
  -- INVALIDATION: historical rows are PRESERVED while they still describe the same
  -- phrase. A changed phrase invalidates all derived rows for that word (invalidation
  -- of a changed source, not cleanup) — unchanged from the original contract.
  if TG_OP = 'DELETE' then
    delete from public.bidim where word_id = OLD.id;
  elsif TG_OP = 'UPDATE' then
    if NEW.phrase is distinct from OLD.phrase then
      delete from public.bidim where word_id = OLD.id;
    else
      -- HISTORY PRESERVATION: refresh only rows this engine itself produced.
      delete from public.bidim b
       where b.word_id = OLD.id
         and b.provenance_state = 'governed'
         and public.fn_method_is_scannable(b.method);
      -- denormalized word attributes stay in sync on every row (not method evidence)
      update public.bidim b
         set category = NEW.category, is_verified = NEW.is_verified
       where b.word_id = OLD.id;
    end if;
  end if;

  if TG_OP not in ('INSERT', 'UPDATE') or not NEW.is_verified then
    return null;
  end if;

  -- GOVERNED WRITE. NO HARDCODED METHOD OR COMPOSITE LIST. Eligibility comes
  -- exclusively from scannable AND active AND executable AND engine_verified.
  -- Atomic, depth and composite pass the SAME gate; in_engine is never consulted.
  for m in
    select s.method_key, s.category, s.operator, s.method_version, s.dependency_versions, s.sort_order
    from public.v_method_states s
    where s.scannable
    order by s.sort_order
  loop
    begin
      v := public.fn_method_value(m.method_key, NEW.phrase);
    exception when others then
      v := null;
    end;

    if v is not null then
      pr := case m.method_key
              when 'רגיל' then 1 when 'מסתתר' then 1 when 'קדמי' then 1
              when 'מילוי' then 2 when 'אתבש' then 3
              else 4 end;

      v_bid := public.fn_bidim_id(
                 NEW.id, m.method_key, m.method_version,
                 case when m.category = 'composite' then m.operator else null end);

      insert into public.bidim (word_id, phrase, method, value, priority, category, is_verified,
                                bid_id, method_version, operator, dependency_version_snapshot,
                                computed_at, engine_run_id, provenance_state)
      values (NEW.id, NEW.phrase, m.method_key, v, pr, NEW.category, NEW.is_verified,
              v_bid, m.method_version,
              case when m.category = 'composite' then m.operator else null end,
              case when m.category = 'composite' then m.dependency_versions else null end,
              now(), v_run, 'governed')
      on conflict (bid_id) do update set
        value                       = excluded.value,
        phrase                      = excluded.phrase,
        is_verified                 = excluded.is_verified,
        category                    = excluded.category,
        priority                    = excluded.priority,
        method_version              = excluded.method_version,
        operator                    = excluded.operator,
        dependency_version_snapshot = excluded.dependency_version_snapshot,
        computed_at                 = excluded.computed_at,
        engine_run_id               = excluded.engine_run_id,
        provenance_state            = 'governed'
      where public.bidim.provenance_state = 'governed';   -- never overwrite/relabel history
    end if;
  end loop;

  return null;
end;
$function$;
CREATE OR REPLACE FUNCTION public.cu_flag_page_only()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce(new.page_only,false) = false and new.credit is not null then
    if exists (select 1 from public.contributors c
               where c.display_name = new.credit
                 and coalesce(c.dossier_settings->>'wa_page_only','') = 'true') then
      new.page_only := true;
    end if;
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.discovery_center_feed_v1()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  k constant text := 'discovery_center_feed_v1:v1';
  sig text;
  shown text;
  payload jsonb;
  stamp timestamptz;
  world_inputs jsonb;
  local_day date := (now() AT TIME ZONE 'Asia/Jerusalem')::date;
begin
  -- (1) Inputs whose any change must recompute. Exact and cheap: writers' visibility, the window's contributions and their moderation,
  -- the window's research objects and their channel owner, the admin's pick, blocklist, methods, anchors. gematria_words (15.6k wide
  -- rows, rarely written) is followed by its write counters, which move on every insert, update and delete (visible within seconds).


  -- These are the exact public inputs for both the list and the counters. Their projection is included in the existing signature
  -- to invalidate a cached result immediately on revocation, loss of source, or re-credit.
  -- v2 (2.12.2026): (1) any finding approved for publication (meta.governance.published = true) is admitted whatever its type, with a
  -- generic type when the producer sets none; (2) credit also resolves through the public-profile rule of the Discovery Center (D1) when
  -- the source is a Post or a gallery image, and a private profile never yields a name; (3) published public ciphers of the library
  -- (the same predicate as the library and the ciphers counter) are included, linked to their own page.
  WITH pubw AS (
    SELECT c.id, c.slug, c.display_name, c.wa_names
      FROM public.contributors c
     WHERE c.active AND c.merged_into IS NULL AND NOT coalesce(c.locked, false) AND NOT coalesce(c.building, false)
       AND coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
  ), names AS (
    SELECT p.id, lower(btrim(x)) AS nm
      FROM pubw p, LATERAL unnest(array[p.display_name] || coalesce(p.wa_names, '{}')) x
     WHERE nullif(btrim(x), '') IS NOT NULL
  ), uq AS (
    SELECT nm, (array_agg(id))[1] AS cid FROM names GROUP BY nm HAVING count(DISTINCT id) = 1
  ), families(relation, family) AS (VALUES
    ('equals', 'gematria'), ('anagram_of', 'anagram'), ('symmetry_of', 'symmetry'),
    ('has_language_bridge', 'language'), ('cipher_link', 'cipher'), ('converges_on', 'convergence')
  ), linked AS MATERIALIZED (
    SELECT e.id, e.created_at AS at, r.id AS finding_id,
           coalesce(f.family, CASE
             WHEN r.engine_verified AND nullif(r.engine_detail->>'claimed_method', '') IS NOT NULL THEN 'gematria'
             WHEN r.engine_detail->>'type' ~ '^[a-z][a-z0-9_]{0,31}$' THEN r.engine_detail->>'type'
             ELSE 'research' END) AS family,
           CASE WHEN f.family = 'gematria' THEN n.label
                ELSE coalesce(nullif(btrim(r.meta#>>'{ext,presentation,variants,he,title}'), ''),
                              nullif(btrim(r.engine_detail->>'claimed_expression'), '')) END AS phrase,
           r.value AS stored_value, e.metadata->>'value' AS edge_value,
           e.metadata->>'source' AS batch, e.metadata->>'method_key' AS method, e.metadata->'source_occurrences' AS occurrences
      FROM public.edges e
      LEFT JOIN families f ON f.relation = e.relation_type
      JOIN public.research_objects r ON r.id = CASE
        WHEN pg_input_is_valid(e.metadata->>'research_object_id', 'uuid')
        THEN (e.metadata->>'research_object_id')::uuid END
      JOIN public.nodes origin ON origin.id = e.from_node AND origin.is_active
      JOIN public.nodes n ON n.id = e.to_node AND n.is_active
     WHERE e.metadata ? 'research_object_id'
       AND e.metadata->>'space' = 'core'
       AND e.created_at <= now()
       AND split_part(r.source_ref, '#', 1) = e.metadata->>'source_ref'
       AND ((coalesce(f.family, '') <> 'gematria' AND e.metadata->>'visibility' = 'public'
              AND r.meta#>>'{governance,published}' = 'true') OR (f.family = 'gematria'
         AND e.metadata->>'scope' = 'atomic_calculation'
         AND nullif(e.metadata->>'method_key', '') IS NOT NULL
         AND origin.type = 'number' AND origin.label = e.metadata->>'value'
         AND EXISTS (
           SELECT 1 FROM public.gematria_words g
            WHERE g.id = CASE WHEN n.identity_key LIKE 'gw:%'
                    AND pg_input_is_valid(substr(n.identity_key, 4), 'uuid')
                  THEN substr(n.identity_key, 4)::uuid END
              AND g.phrase = n.label AND public.gematria_public_word_eligible(g.id)
         )
       ))
  ), events AS (
    SELECT r.id, r.id AS finding_id, 'discovery'::text AS kind, p.family, p.at,
           coalesce(nullif(btrim(r.engine_detail->>'claimed_expression'), ''),
                    nullif(btrim(r.meta#>>'{ext,presentation,variants,he,title}'), '')) AS phrase,
           r.value, r.meta#>>'{ext,corpus_batch,task_key}' AS batch, r.engine_detail->>'claimed_method' AS method
      FROM public.research_objects r
      CROSS JOIN LATERAL (
        SELECT coalesce(CASE WHEN pg_input_is_valid(date_basis.stamp, 'timestamp with time zone')
                          AND date_basis.stamp ~ '^\d{4}-\d{2}-\d{2}T.*(Z|[+-]\d{2}:?\d{2})$'
                    THEN date_basis.stamp::timestamptz END, r.created_at) AS at,
               CASE WHEN r.engine_verified AND nullif(r.engine_detail->>'claimed_method','') IS NOT NULL THEN 'gematria'
                    WHEN r.engine_detail->>'type' ~ '^[a-z][a-z0-9_]{0,31}$' THEN r.engine_detail->>'type'
                    ELSE 'research' END AS family
          FROM (SELECT coalesce(r.meta#>>'{governance,published_at}', r.meta#>>'{governance,approved_at}') AS stamp) date_basis
      ) p
     WHERE r.privacy_scope = 'public' AND r.status IN ('approved', 'canonical')
       AND r.meta#>>'{governance,published}' = 'true'
       AND p.at <= now()
    UNION ALL
    SELECT l.id, l.finding_id, 'attachment', l.family, l.at, l.phrase,
           CASE WHEN pg_input_is_valid(l.edge_value, 'integer') THEN l.edge_value::integer ELSE l.stored_value END,
           l.batch, l.method
      FROM linked l
  ), admitted AS (
    SELECT e.id, e.finding_id, e.kind, e.family AS type, e.at, e.phrase, e.value, e.method,
           coalesce(channel.created_at, post.date::timestamptz, gallery.created_at) AS source_at,
           author.display_name AS credit_name, author.slug AS credit_slug,
           CASE WHEN e.batch ~ '^[a-zA-Z0-9_-]{1,96}$' THEN e.batch END AS batch,
           'research'::text AS source, NULL::text AS slug
      FROM events e
      JOIN public.research_objects r ON r.id = e.finding_id
      CROSS JOIN LATERAL (SELECT split_part(r.source_ref, '#', 1) AS ref) source
      LEFT JOIN public.channel_updates channel ON channel.id = CASE WHEN source.ref LIKE 'channel_updates:%'
             AND pg_input_is_valid(split_part(source.ref, ':', 2), 'uuid')
             THEN split_part(source.ref, ':', 2)::uuid END
           AND source.ref = 'channel_updates:' || channel.id::text AND channel.status = 'live'
           AND NOT coalesce(channel.page_only, false)
           AND (channel.expires_at IS NULL OR channel.expires_at > now())
           AND lower(coalesce(channel.channel, '')) NOT IN ('or_hageula', 'or_geula', 'or-hageula', 'or-geula')
      LEFT JOIN public.posts post ON post.id = CASE WHEN source.ref LIKE 'posts:%'
             AND pg_input_is_valid(split_part(source.ref, ':', 2), 'integer')
             THEN split_part(source.ref, ':', 2)::integer END
           AND source.ref = 'posts:' || post.id::text AND nullif(btrim(post.slug),'') IS NOT NULL
           AND NOT coalesce(post.home_hidden,false) AND NOT coalesce(post.tags,'{}') && ARRAY['טיוטה','פורום']
           AND coalesce(lower(post.source),'') NOT IN ('gpt-draft','web') AND post.date <= now()
      LEFT JOIN public.gallery_images gallery ON gallery.id = CASE WHEN source.ref LIKE 'gallery_images:%'
             AND pg_input_is_valid(split_part(source.ref, ':', 2), 'uuid')
             THEN split_part(source.ref, ':', 2)::uuid END
           AND source.ref = 'gallery_images:' || gallery.id::text
           AND gallery.wp_gallery_id IS NOT NULL AND gallery.published::text IN ('1','true') AND gallery.min_tier = 0 AND NOT coalesce(gallery.curator_hidden,false)
      LEFT JOIN uq ON uq.nm = lower(btrim(r.contributor))
      LEFT JOIN public.contributors author ON author.id = coalesce(channel.contributor_id, uq.cid)
           AND author.active AND NOT coalesce(author.locked,false) AND NOT coalesce(author.building,false)
           AND author.merged_into IS NULL AND coalesce(author.dossier_settings->>'visibility','public') = 'public'
     WHERE r.privacy_scope = 'public' AND r.status IN ('approved', 'canonical')
       AND coalesce(r.meta#>>'{ext,personal_scope,scope}', '') <> 'person_only'
       AND coalesce(lower(btrim(r.source)),'') NOT IN ('openweb_legacy','or-geula')
       AND coalesce(btrim(r.contributor),'') <> 'אור הגאולה'
       AND coalesce(r.meta#>>'{ext,presentation,statement_role}', 'research_statement') = 'research_statement'
       AND (channel.id IS NOT NULL OR post.id IS NOT NULL OR gallery.id IS NOT NULL)
       AND length(btrim(e.phrase)) BETWEEN 1 AND 180
       AND e.phrase !~ '[[:cntrl:]<>@]' AND e.phrase !~* 'https?://'
       AND e.phrase !~ '[0-9][0-9 ()+-]{7,}[0-9]'
  ), unique_findings AS (
    SELECT DISTINCT ON (a.finding_id) a.*
      FROM admitted a
     WHERE a.kind = 'attachment' OR NOT EXISTS (
       SELECT 1 FROM linked l
       JOIN admitted attachment ON attachment.id = l.id AND attachment.kind = 'attachment'
       CROSS JOIN LATERAL jsonb_array_elements(
         CASE WHEN jsonb_typeof(l.occurrences) = 'array' THEN l.occurrences ELSE '[]'::jsonb END
       ) occurrence
       WHERE occurrence->>'research_object_id' = a.finding_id::text AND attachment.at >= a.at
     )
     ORDER BY a.finding_id, a.at DESC, a.id DESC
  ), ciphers AS (
    -- The central library predicate (status published, visibility public, not hidden from the Home), the same rows the ciphers counter counts.
    -- A cipher has no publication timestamp: its date is the date it was created.
    SELECT c.id, c.id AS finding_id, 'discovery'::text AS kind, 'cipher'::text AS type, c.created_at AS at, btrim(c.title) AS phrase,
           CASE WHEN c.primary_number BETWEEN 1 AND 2147483647 THEN c.primary_number END AS value,
           NULL::text AS method, NULL::timestamptz AS source_at,
           author.display_name AS credit_name, author.slug AS credit_slug, NULL::text AS batch,
           'cipher'::text AS source, c.slug AS slug
      FROM public.els_records c
      LEFT JOIN uq ON uq.nm = lower(btrim(c.author_name))
      LEFT JOIN pubw author ON author.id = uq.cid
     WHERE c.status = 'published' AND c.visibility = 'public' AND NOT coalesce(c.home_hidden, false)
       AND c.created_at <= now()
       AND length(c.slug) BETWEEN 1 AND 200 AND c.slug !~ '[/?#[:space:][:cntrl:]]'
       AND length(btrim(c.title)) BETWEEN 1 AND 180
       AND c.title !~ '[[:cntrl:]<>@]' AND c.title !~* 'https?://'
       AND c.title !~ '[0-9][0-9 ()+-]{7,}[0-9]'
  ), world AS (
    SELECT * FROM unique_findings
    UNION ALL
    SELECT * FROM ciphers
  )
  SELECT coalesce(jsonb_agg(to_jsonb(w) ORDER BY w.at DESC, w.id DESC), '[]'::jsonb)
    INTO world_inputs FROM world w;

  sig := md5(concat_ws('|',
    'world_activity_d6', local_day::text, world_inputs::text,
    (select concat_ws(':', pg_stat_get_tuples_inserted(c.oid), pg_stat_get_tuples_updated(c.oid), pg_stat_get_tuples_deleted(c.oid))
       from pg_class c where c.oid = 'public.gematria_words'::regclass),
    (select md5(coalesce(string_agg(concat_ws(',', c.id, c.slug, c.display_name, c.kind, c.wa_names::text, c.active, c.merged_into, c.locked, c.building,
        c.dossier_settings->>'visibility'), ';' order by c.id), '')) from public.contributors c),
    (select md5(coalesce(string_agg(concat_ws(',', r.id, r.created_at, r.parent_id, r.author_name, r.author_user_id, r.author_contributor_id, r.status,
        r.deleted_at, r.edited_at, md5(coalesce(r.title, '')), md5(coalesce(r.body, ''))), ';' order by r.id), ''))
      from public.research_contributions r where r.created_at > now() - interval '31 days'),
    (select md5(coalesce(string_agg(concat_ws(',', o.id, o.source_ref, o.privacy_scope, o.status, o.meta #>> '{ext,personal_scope,scope}', cu.contributor_id), ';' order by o.id), ''))
      from public.research_objects o left join public.channel_updates cu on split_part(coalesce(o.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
      where o.created_at > now() - interval '31 days'),
    (select md5(coalesce(string_agg(concat_ws(',', f.message, f.enabled), ';'), '')) from public.site_flags f where f.key = 'home_featured_discovery'),
    (select md5(coalesce(string_agg(b.pattern, ';' order by b.pattern), '')) from public.gematria_blocklist b),
    (select md5(coalesce(string_agg(md5(to_jsonb(m)::text), '' order by m.method_key), '')) from public.gematria_methods m),
    (select md5(coalesce(string_agg(md5(to_jsonb(a)::text), '' order by a.value), '')) from public.number_anchors a),
    (select md5(coalesce(string_agg(md5(to_jsonb(af)::text), '' order by af.primary_value, af.status), '')) from public.anchor_families af)));

  payload := public.analytics_cache_get_v1(k, 'discovery_center_feed_v1');
  -- (2) Privacy, exact and immediate: every word the stored payload SHOWS is re-read by primary key; any change to it (hidden,
  -- unpublished, encrypted, lower tier, re-credited, edited, deleted) makes the payload unusable before the counters even move.
  if payload is not null and payload->>'_sig' = sig and payload->>'_shown' = (
       select md5(coalesce(string_agg(concat_ws(',', g.id, g.phrase, g.source, g.is_verified, g.is_published, g.is_encrypted, g.visibility_tier,
         g.other_method, g.updated_at, g.created_at), ';' order by g.id), '') || ':' || jsonb_array_length(payload->'_shown_ids'))
       from public.gematria_words g where g.id in (select x::uuid from jsonb_array_elements_text(payload->'_shown_ids') x)) then
    return payload - '_sig' - '_shown' - '_shown_ids';
  end if;

  -- One computation per key at a time: the others wait here and then read what it wrote.
  perform pg_advisory_xact_lock(hashtextextended(k, 1820));
  payload := public.analytics_cache_get_v1(k, 'discovery_center_feed_v1');
  if payload is not null and payload->>'_sig' = sig and payload->>'_shown' = (
       select md5(coalesce(string_agg(concat_ws(',', g.id, g.phrase, g.source, g.is_verified, g.is_published, g.is_encrypted, g.visibility_tier,
         g.other_method, g.updated_at, g.created_at), ';' order by g.id), '') || ':' || jsonb_array_length(payload->'_shown_ids'))
       from public.gematria_words g where g.id in (select x::uuid from jsonb_array_elements_text(payload->'_shown_ids') x)) then
    return payload - '_sig' - '_shown' - '_shown_ids';
  end if;

  payload := (
WITH pubw AS (
  SELECT c.id, c.slug, c.display_name, c.kind, c.wa_names, (c.display_name = 'sod1820') AS is_site_account
  FROM public.contributors c
  WHERE c.active AND c.merged_into IS NULL AND NOT coalesce(c.locked, false) AND NOT coalesce(c.building, false)
    AND coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
), names AS (
  SELECT p.id, lower(btrim(x)) AS nm FROM pubw p, LATERAL unnest(array[p.display_name] || coalesce(p.wa_names, '{}')) x WHERE nullif(btrim(x), '') IS NOT NULL
), uq AS (
  SELECT nm, (array_agg(id))[1] AS cid FROM names GROUP BY nm HAVING count(DISTINCT id) = 1
), cand AS (   -- מקורות עם שם: מסננים לפני פונקציית הזכאות
  SELECT g.id, g.phrase, g.source, g.created_at, u.cid, p.slug AS cslug, p.display_name AS cname
  FROM public.gematria_words g
  JOIN uq u ON u.nm = lower(btrim(regexp_replace(coalesce(g.source, ''), '^contribution:', '')))
  JOIN pubw p ON p.id = u.cid
  WHERE (g.is_encrypted = false OR g.is_encrypted IS NULL) AND g.is_verified AND g.is_published
    AND nullif(btrim(g.source), '') IS NOT NULL
    AND g.source !~* '^(promoted|excel_import|entity_|emotion_|auto:|admin_curated|wp_id|wa-vip)' AND lower(btrim(g.source)) <> 'sod1820'
), named AS (   -- זהות הגילוי: ביטוי + שיטה + ערך (השיטה והערך מהמנוע דרך העזר, לא תמיד רגיל); ביטוי נספר פעם אחת (הראשון)
  SELECT c.*, mv.method_key AS method, mv.value, mv.label AS method_label
  FROM cand c CROSS JOIN LATERAL public.gematria_word_method_value_v1(c.id, NULL) mv
  WHERE public.gematria_public_word_eligible(c.id)
    AND NOT EXISTS (SELECT 1 FROM cand c2 WHERE lower(btrim(c2.phrase)) = lower(btrim(c.phrase)) AND (c2.created_at, c2.id) < (c.created_at, c.id))
), chosen AS (   -- בחירות המנהל (עד 3, כל אחת עם שיטה): אותו תנאי כמו בבחירה (D3)
  SELECT pk.ord, n.id, n.phrase, n.created_at, n.cid, n.cslug, n.cname, mv.method_key AS method, mv.value, mv.label AS method_label
  FROM public.home_featured_picks_v1() pk
  JOIN named n ON n.id = pk.word_id
  CROSS JOIN LATERAL public.gematria_word_method_value_v1(pk.word_id, pk.method) mv
  WHERE public.public_discovery_writer_v1(n.id) IS NOT DISTINCT FROM n.cid
), featured AS (
  SELECT * FROM chosen
  UNION ALL
  (SELECT 1, n.id, n.phrase, n.created_at, n.cid, n.cslug, n.cname, n.method, n.value, n.method_label FROM named n WHERE NOT EXISTS (SELECT 1 FROM chosen) ORDER BY n.created_at DESC, n.id DESC LIMIT 1)
), anchors AS (   -- מספרי העוגן הפעילים: שני המאגרים הקנוניים בלבד (צוריאל 29.11.2026), נקראים בשרת
  SELECT value::int AS v FROM public.number_anchors
  UNION SELECT primary_value FROM public.anchor_families WHERE status IN ('approved_anchor', 'featured')
  UNION SELECT unnest(zero_shift_values) FROM public.anchor_families WHERE status IN ('approved_anchor', 'featured')
), win AS (   -- חלון עשרת הגילויים האחרונים
  SELECT * FROM named ORDER BY created_at DESC, id DESC LIMIT 10
), grp AS (   -- קבוצה = מספר + כותב; עוגן קודם, ובתוך כל דרגה מהחדש לישן; אין הסתרה ואין שינוי תאריך
  SELECT w.value, w.cid, w.cslug, w.cname, max(w.created_at) AS latest_at, count(*) AS window_count,
         (SELECT count(*) FROM named n WHERE n.value = w.value AND n.cid = w.cid) AS total_count,
         EXISTS (SELECT 1 FROM anchors a WHERE a.v = w.value) AS is_anchor,
         jsonb_agg(jsonb_build_object('id', w.id, 'phrase', w.phrase, 'method', w.method, 'method_label', w.method_label,
           'value', w.value, 'created_at', w.created_at) ORDER BY w.created_at DESC, w.id DESC) AS members
  FROM win w GROUP BY w.value, w.cid, w.cslug, w.cname
), recent_rc AS (
  SELECT r.id, r.created_at, r.parent_id, r.author_name, r.author_user_id, r.title, r.body,
         coalesce(r.author_contributor_id, CASE WHEN r.author_user_id IS NULL THEN (SELECT cid FROM uq WHERE nm = lower(btrim(r.author_name))) END) AS cid
  FROM public.research_contributions r WHERE r.deleted_at IS NULL AND r.status IN ('approved', 'published') AND r.created_at > now() - interval '30 days' AND nullif(btrim(r.body), '') IS NOT NULL
), ro30 AS (
  SELECT cu.contributor_id AS cid, count(*) AS n
  FROM public.research_objects o JOIN public.channel_updates cu ON split_part(coalesce(o.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
  WHERE o.created_at > now() - interval '30 days' AND o.privacy_scope = 'public' AND o.status IN ('approved', 'canonical', 'candidate') AND coalesce(o.meta #>> '{ext,personal_scope,scope}', '') <> 'person_only'
    AND cu.contributor_id IN (SELECT id FROM pubw)
  GROUP BY cu.contributor_id
), act AS (
  SELECT cid, 'contribution' AS kind, count(*) AS n FROM recent_rc WHERE cid IN (SELECT id FROM pubw) GROUP BY cid
  UNION ALL SELECT cid, 'gematria', count(*) FROM named WHERE created_at > now() - interval '30 days' GROUP BY cid
  UNION ALL SELECT cid, 'research', n FROM ro30
), writers AS (
  SELECT a.cid, p.slug, p.display_name, p.kind AS ckind, p.is_site_account,
         sum(a.n) FILTER (WHERE a.kind = 'contribution') AS contributions, sum(a.n) FILTER (WHERE a.kind = 'gematria') AS gematria,
         sum(a.n) FILTER (WHERE a.kind = 'research') AS research, sum(a.n) AS rank_key
  FROM act a JOIN pubw p ON p.id = a.cid GROUP BY a.cid, p.slug, p.display_name, p.kind, p.is_site_account ORDER BY sum(a.n) DESC, a.cid LIMIT 8
), latest_c AS (
  SELECT r.id, r.created_at, r.cid, r.author_name, r.author_user_id, r.title, r.body
  FROM recent_rc r WHERE r.parent_id IS NULL ORDER BY r.created_at DESC, r.id DESC LIMIT 5
)
SELECT jsonb_build_object(
  'generated_at', now(),
  'featured', (SELECT to_jsonb(f) FROM (SELECT id, phrase, method, method_label, value, created_at, cname AS credit_name, cslug AS credit_slug FROM featured ORDER BY ord LIMIT 1) f),
  'featured_with', coalesce((SELECT jsonb_agg(to_jsonb(f) ORDER BY f.ord) FROM (SELECT ord, id, phrase, method, method_label, value, created_at, cname AS credit_name, cslug AS credit_slug FROM featured ORDER BY ord OFFSET 1) f), '[]'::jsonb),
  'latest_discoveries', coalesce((SELECT jsonb_agg(to_jsonb(d)) FROM (SELECT id, phrase, method, method_label, value, created_at, cname AS credit_name, cslug AS credit_slug FROM named ORDER BY created_at DESC, id DESC LIMIT 5) d), '[]'::jsonb),
  'latest_groups', coalesce((SELECT jsonb_agg(jsonb_build_object('value', g.value, 'credit_name', g.cname, 'credit_slug', g.cslug,
      'latest_at', g.latest_at, 'window_count', g.window_count, 'total_count', g.total_count, 'is_anchor', g.is_anchor, 'members', g.members)
      ORDER BY g.is_anchor DESC, g.latest_at DESC, g.value, g.cslug) FROM grp g), '[]'::jsonb),
  'latest_contributions', coalesce((SELECT jsonb_agg(to_jsonb(c)) FROM (
      SELECT r.id, r.created_at,
             coalesce(nullif(left(btrim(regexp_replace(regexp_replace(coalesce(nullif(btrim(r.title), ''), btrim(r.body)), 'https?://\S+', '', 'g'), '\s+', ' ', 'g')), 120), ''), '(קישור)') AS excerpt,
             CASE WHEN p.id IS NOT NULL THEN p.display_name WHEN r.cid IS NOT NULL OR r.author_user_id IS NOT NULL THEN 'חבר/ת הקהילה' ELSE coalesce(nullif(btrim(r.author_name), ''), 'אורח') END AS author_name,
             p.slug AS author_slug
      FROM latest_c r LEFT JOIN pubw p ON p.id = r.cid ORDER BY r.created_at DESC, r.id DESC) c), '[]'::jsonb),
  'active_writers', coalesce((SELECT jsonb_agg(to_jsonb(w) - 'rank_key' - 'cid' ORDER BY w.rank_key DESC, w.slug) FROM writers w), '[]'::jsonb)
)
  );


  -- Add only bounded output to the already memoized feed.
  payload := payload || (
    WITH windows(key, since) AS (VALUES
      ('day', local_day::timestamp AT TIME ZONE 'Asia/Jerusalem'),
      ('week', (local_day - extract(dow FROM local_day)::int)::timestamp AT TIME ZONE 'Asia/Jerusalem'),
      ('month', date_trunc('month', local_day::timestamp) AT TIME ZONE 'Asia/Jerusalem'),
      ('total', '-infinity'::timestamptz)
    ), activity AS MATERIALIZED (
      SELECT * FROM jsonb_to_recordset(world_inputs)
        AS a(id uuid, finding_id uuid, kind text, type text, at timestamptz, phrase text, value int, method text,
             source_at timestamptz, credit_name text, credit_slug text, batch text, source text, slug text)
    ), scoped AS MATERIALIZED (
      SELECT w.key, a.* FROM windows w JOIN activity a ON a.at >= w.since
    ), counts AS (
      SELECT key, count(*) FILTER (WHERE kind = 'discovery') AS discovery,
             count(*) FILTER (WHERE kind = 'attachment') AS attachment
        FROM scoped GROUP BY key
    ), groups AS (
      SELECT key, 'researchers' AS dimension, credit_slug AS id, credit_slug AS slug,
             max(credit_name) AS label, NULL::timestamptz AS at,
             count(*) FILTER (WHERE kind = 'discovery') AS discovery,
             count(*) FILTER (WHERE kind = 'attachment') AS attachment
        FROM scoped WHERE credit_slug IS NOT NULL GROUP BY key, credit_slug
      UNION ALL
      SELECT key, 'batches', batch, NULL, CASE WHEN count(DISTINCT credit_name) = 1 THEN max(credit_name) END,
             max(at), count(*) FILTER (WHERE kind = 'discovery'), count(*) FILTER (WHERE kind = 'attachment')
        FROM scoped WHERE batch IS NOT NULL GROUP BY key, batch
    ), ranked AS (
      SELECT *, row_number() OVER (PARTITION BY key, dimension ORDER BY discovery + attachment DESC, id) AS rank
        FROM groups
    ), grouped AS (
      SELECT key, dimension, jsonb_agg(jsonb_build_object(
        'id', id, 'slug', slug, 'label', label, 'at', at, 'discovery', discovery, 'attachment', attachment
      ) ORDER BY rank) AS items FROM ranked WHERE rank <= 12 GROUP BY key, dimension
    )
    SELECT jsonb_build_object('world_activity', jsonb_build_object(
      'items', coalesce((SELECT jsonb_agg(to_jsonb(latest) ORDER BY latest.at DESC, latest.id DESC)
                          FROM (SELECT * FROM activity ORDER BY at DESC,id DESC LIMIT 10) latest), '[]'::jsonb),
      'periods', (SELECT jsonb_object_agg(w.key, jsonb_build_object(
        'discovery', coalesce(c.discovery,0), 'attachment', coalesce(c.attachment,0),
        'researchers', coalesce(authors.items,'[]'::jsonb), 'batches', coalesce(batches.items,'[]'::jsonb)
      )) FROM windows w LEFT JOIN counts c USING (key)
         LEFT JOIN grouped authors ON authors.key = w.key AND authors.dimension = 'researchers'
         LEFT JOIN grouped batches ON batches.key = w.key AND batches.dimension = 'batches')
    ))
  );

  -- The words this payload shows, and their exact state now (step 2 compares against it on every hit).
  payload := payload || jsonb_build_object('_shown_ids', coalesce((select jsonb_agg(distinct x) from (
      select payload->'featured'->>'id' x where payload->'featured' is not null and jsonb_typeof(payload->'featured') = 'object'
      union all select e->>'id' from jsonb_array_elements(payload->'featured_with') e
      union all select e->>'id' from jsonb_array_elements(payload->'latest_discoveries') e
      union all select m->>'id' from jsonb_array_elements(payload->'latest_groups') g, jsonb_array_elements(g->'members') m) s where x is not null), '[]'::jsonb));
  shown := (select md5(coalesce(string_agg(concat_ws(',', g.id, g.phrase, g.source, g.is_verified, g.is_published, g.is_encrypted, g.visibility_tier,
         g.other_method, g.updated_at, g.created_at), ';' order by g.id), '') || ':' || jsonb_array_length(payload->'_shown_ids'))
       from public.gematria_words g where g.id in (select x::uuid from jsonb_array_elements_text(payload->'_shown_ids') x));

  stamp := now();
  insert into public.analytics_cache(cache_key, payload, computed_at, cache_kind, producer, producer_version, input_identity, expires_at, billable_state)
  values (k, payload || jsonb_build_object('_sig', sig, '_shown', shown), stamp, 'memoized_result', 'discovery_center_feed_v1',
          public.analytics_cache_producer_version_v1('discovery_center_feed_v1'), k, stamp + interval '10 minutes', 'NOT_BILLABLE')
  on conflict (cache_key) do update set payload = excluded.payload, computed_at = excluded.computed_at, producer = excluded.producer,
    producer_version = excluded.producer_version, input_identity = excluded.input_identity, expires_at = excluded.expires_at,
    cache_kind = excluded.cache_kind, invalidated_at = null, invalidation_reason = null;
  return payload - '_shown_ids';
end
$function$;
CREATE OR REPLACE FUNCTION public.discovery_center_stats_v1()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH pubw AS (
  SELECT c.id, c.display_name, c.wa_names FROM public.contributors c
  WHERE c.active AND c.merged_into IS NULL AND NOT coalesce(c.locked, false) AND NOT coalesce(c.building, false) AND coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
), names AS (
  SELECT p.id, lower(btrim(x)) AS nm FROM pubw p, LATERAL unnest(array[p.display_name] || coalesce(p.wa_names, '{}')) x WHERE nullif(btrim(x), '') IS NOT NULL
), uq AS (SELECT nm, (array_agg(id))[1] AS cid FROM names GROUP BY nm HAVING count(DISTINCT id) = 1),
pub_rc AS (SELECT DISTINCT coalesce(r.author_contributor_id, CASE WHEN r.author_user_id IS NULL THEN (SELECT cid FROM uq WHERE nm = lower(btrim(r.author_name))) END) AS cid
  FROM public.research_contributions r WHERE r.deleted_at IS NULL AND r.status IN ('approved', 'published') AND nullif(btrim(r.body), '') IS NOT NULL
   AND (r.author_contributor_id IN (SELECT id FROM pubw) OR (r.author_contributor_id IS NULL AND r.author_user_id IS NULL AND lower(btrim(r.author_name)) IN (SELECT nm FROM uq)))),
pub_ro AS (SELECT DISTINCT cu.contributor_id AS cid FROM public.channel_updates cu JOIN public.research_objects o ON split_part(coalesce(o.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
  WHERE cu.contributor_id IN (SELECT id FROM pubw) AND o.privacy_scope = 'public' AND o.status IN ('approved', 'canonical', 'candidate') AND coalesce(o.meta #>> '{ext,personal_scope,scope}', '') <> 'person_only'),
pub_gw AS (
  WITH c AS MATERIALIZED (   -- מסננים לפי שם וקרדיט לפני פונקציית הזכאות (מאות שורות, לא 12,579)
    SELECT g.id, u.cid FROM public.gematria_words g JOIN uq u ON u.nm = lower(btrim(regexp_replace(coalesce(g.source, ''), '^contribution:', '')))
    WHERE (g.is_encrypted = false OR g.is_encrypted IS NULL) AND g.is_verified AND g.is_published AND lower(btrim(g.source)) <> 'sod1820')
  SELECT DISTINCT cid FROM c WHERE public.gematria_public_word_eligible(id))
SELECT jsonb_build_object(
  'generated_at', now(),
  'gematria_public', (SELECT count(DISTINCT lower(btrim(g.phrase))) FROM public.gematria_words g WHERE (g.is_encrypted = false OR g.is_encrypted IS NULL) AND g.is_verified AND g.is_published AND public.gematria_public_word_eligible(g.id)),
  'contributions', (SELECT count(*) FROM public.research_contributions r WHERE r.deleted_at IS NULL AND r.status IN ('approved', 'published') AND r.parent_id IS NULL AND nullif(btrim(r.body), '') IS NOT NULL),
  'replies', (SELECT count(*) FROM public.research_contributions r WHERE r.deleted_at IS NULL AND r.status IN ('approved', 'published') AND r.parent_id IS NOT NULL AND nullif(btrim(r.body), '') IS NOT NULL),
  'research_public', (SELECT count(*) FROM public.research_objects o LEFT JOIN public.channel_updates cu ON split_part(coalesce(o.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
      WHERE o.privacy_scope = 'public' AND o.status IN ('approved', 'canonical', 'candidate') AND coalesce(o.meta #>> '{ext,personal_scope,scope}', '') <> 'person_only'
        AND (split_part(coalesce(o.source_ref, ''), '#', 1) NOT LIKE 'channel_updates:%' OR cu.id IS NOT NULL)),
  'updates_live', (SELECT count(*) FROM public.channel_updates WHERE status = 'live' AND (expires_at IS NULL OR expires_at > now())),
  'ciphers_public', (SELECT count(*) FROM public.els_records WHERE status = 'published' AND visibility = 'public'),
  'writers_with_public_material', (SELECT count(DISTINCT cid) FROM (SELECT cid FROM pub_rc WHERE cid IN (SELECT id FROM pubw) UNION SELECT cid FROM pub_ro UNION SELECT cid FROM pub_gw) w)
);
$function$;
CREATE OR REPLACE FUNCTION public.fn_bidim_id(p_word_id uuid, p_method_key text, p_method_version integer, p_operator text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select case
    when coalesce(p_method_version, 1) = 1 and p_operator is null
      then md5(p_word_id::text || ':' || p_method_key)
    else md5(p_word_id::text || ':' || p_method_key
             || '|op=' || coalesce(p_operator, '-')
             || '|v='  || coalesce(p_method_version, 1)::text)
  end;
$function$;
CREATE OR REPLACE FUNCTION public.fn_community_thread_bump_v1()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.parent_id is null or new.author_user_id is null
       or new.status is distinct from 'approved' or new.deleted_at is not null then
           return new;
             end if;
               with recursive up as (
                   select r.id, r.parent_id, 1 as d from public.research_contributions r where r.id = new.parent_id
                       union all
                           select r.id, r.parent_id, up.d + 1 from public.research_contributions r join up on r.id = up.parent_id where up.d < 12
                             )
                               update public.research_contributions t
                                    set thread_bumped_at = greatest(coalesce(t.thread_bumped_at, t.created_at), now())
                                       where t.id in (select id from up where parent_id is null);
                                         return new;
                                         end
                                         $function$;
CREATE OR REPLACE FUNCTION public.fn_method_evidence_class(p_method_key text)
 RETURNS text
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare m public.gematria_methods%rowtype;
begin
  select * into m from public.gematria_methods where method_key = p_method_key;
  if not found then return 'unregistered'; end if;                       -- row exists, registry does not know the method
  if public.fn_method_is_scannable(p_method_key) then return 'governed'; end if;
  if not public.fn_method_is_executable(p_method_key) then return 'historical_unexecutable'; end if;
  if not m.active then return 'historical_ungoverned'; end if;           -- Human Gate has not admitted it (the 4 composites)
  if not public.fn_method_is_engine_verified(p_method_key) then return 'historical_unverified'; end if;
  return 'historical_public';                                            -- legitimate, but corpus scanning not opened
end;
$function$;
CREATE OR REPLACE FUNCTION public.fn_method_is_engine_verified(p_method_key text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare m public.gematria_methods%rowtype; bad int;
begin
  select * into m from public.gematria_methods where method_key = p_method_key;
  if not found then return false; end if;
  if m.dependency_verified_at is null then return false; end if;
  if m.dependency_version is distinct from m.version then return false; end if;

  if m.category = 'composite' then
    select count(*) into bad
    from unnest(coalesce(m.derived_from, '{}'::text[])) as c(k)
    left join public.gematria_methods g on g.method_key = c.k
    where g.method_key is null
       or (m.dependency_versions ->> c.k) is null
       or (m.dependency_versions ->> c.k)::int is distinct from g.version;
    if bad > 0 then return false; end if;
  end if;

  return true;
end;
$function$;
CREATE OR REPLACE FUNCTION public.fn_method_is_scannable(p_method_key text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select coalesce((
    select gm.scannable
       and gm.active
       and public.fn_method_is_executable(gm.method_key)
       and public.fn_method_is_engine_verified(gm.method_key)
    from public.gematria_methods gm
    where gm.method_key = p_method_key
  ), false);
$function$;
CREATE OR REPLACE FUNCTION public.fn_number_lookup_2029_page(p_value bigint, p_limit integer DEFAULT NULL::integer, p_after_bid_id text DEFAULT NULL::text)
 RETURNS TABLE(method text, phrase text, value bigint, source text, vip_source text, is_verified boolean, dna_status text, node_id uuid, category text, tags text[], mathematical_family text, order_sensitive boolean, word_boundary_sensitive boolean, final_letter_sensitive boolean, atomic_or_composite text, component_methods text[], component_values bigint[], operator text, provenance text, method_evidence_class text, method_governed boolean, method_active boolean, method_scannable boolean, method_executable boolean, method_engine_verified boolean, row_provenance_state text, bid_id text, word_id uuid, method_version integer, dependency_version_snapshot jsonb, computed_at timestamp with time zone, engine_run_id uuid, verified_at timestamp with time zone, verified_run_id uuid, verified_method_version integer, verified_mismatch_value bigint, total_count bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
with hits as (
  select b.method, b.phrase, b.value, b.bid_id, b.word_id, b.provenance_state, b.method_version, b.dependency_version_snapshot, b.computed_at, b.engine_run_id,
         b.verified_at, b.verified_run_id, b.verified_method_version, b.verified_mismatch_value,
         gw.id gw_id, gw.source, gw.vip_source, gw.is_verified, gw.dna_status, gw.node_id, gw.category, gw.tags
  from public.bidim b join public.gematria_words gw on gw.id = b.word_id
  where b.value = p_value and gw.is_verified = true and coalesce(gw.is_published, false) = true
), mflags as materialized (            -- one row per distinct method (NULL included), registry functions run once each
  select m.method,
         public.fn_method_evidence_class(m.method) ev,
         public.fn_method_is_executable(m.method) executable,
         public.fn_method_is_engine_verified(m.method) engine_verified
  from (select distinct method from hits) m
), base as (
  select h.*, f.ev, f.executable, f.engine_verified, (f.ev = 'governed') governed,
         gm.mathematical_family, gm.order_sensitive, gm.word_boundary_sensitive, gm.final_letter_sensitive, gm.category mcat, gm.operator, gm.derived_from,
         gm.active, gm.scannable, gm.execution_kind
  from hits h left join mflags f on f.method is not distinct from h.method left join public.gematria_methods gm on gm.method_key = h.method
), cursor_row as (
  select x.governed, x.mcat, x.method, x.phrase, x.bid_id from base x where x.bid_id = p_after_bid_id limit 1
), page_rows as materialized (
  select x.* from base x
  where p_after_bid_id is null
     or (exists(select 1 from cursor_row)
         and ((not x.governed), (x.mcat = 'composite'), x.method, x.phrase, x.bid_id)
             > ((select not c.governed from cursor_row c), (select c.mcat = 'composite' from cursor_row c), (select c.method from cursor_row c), (select c.phrase from cursor_row c), (select c.bid_id from cursor_row c)))
  order by (not x.governed), (x.mcat = 'composite'), x.method, x.phrase, x.bid_id
  limit case when p_limit is null then null else greatest(1, least(p_limit, 500)) end
)
select p.method, p.phrase, p.value, p.source, p.vip_source, p.is_verified, p.dna_status, p.node_id, p.category, p.tags,
  p.mathematical_family, p.order_sensitive, p.word_boundary_sensitive, p.final_letter_sensitive,
  case when p.mcat = 'composite' then 'composite' else 'atomic' end,
  case when p.mcat = 'composite' then p.derived_from else null end,
  case when p.mcat = 'composite' then (select c.component_values from public.fn_composite_calc(p.method, p.phrase) c) else null end,
  p.operator,
  format('bidim(method=%s,value=%s) joined gematria_words(id=%s) joined gematria_methods registry (execution_kind=%s, operator=%s, evidence_class=%s)', p.method, p.value, p.gw_id, p.execution_kind, coalesce(p.operator, '-'), p.ev),
  p.ev, p.governed, p.active, p.scannable, p.executable, p.engine_verified, p.provenance_state, p.bid_id, p.word_id, p.method_version, p.dependency_version_snapshot,
  p.computed_at, p.engine_run_id, p.verified_at, p.verified_run_id, p.verified_method_version, p.verified_mismatch_value,
  (select count(*) from base)::bigint
from page_rows p
order by (not p.governed), (p.mcat = 'composite'), p.method, p.phrase, p.bid_id;
$function$;
CREATE OR REPLACE FUNCTION public.fn_research_finding_records_v1(p_number integer DEFAULT NULL::integer)
 RETURNS TABLE(source text, rid text, at timestamp with time zone, cid uuid, k text, relation boolean, calc boolean, research boolean, waits boolean, node uuid, promo boolean, here boolean, state text)
 LANGUAGE sql
 STABLE
AS $function$
  with pubw as (   -- public profiles and unique names: the same rule as discovery_center_feed_v1 and discovery_center_stats_v1
    select c.id, c.slug, c.display_name, c.wa_names from public.contributors c
     where c.active and c.merged_into is null and not coalesce(c.locked, false) and not coalesce(c.building, false)
       and coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
  ), names as (
    select p.id, lower(btrim(x)) as nm from pubw p, lateral unnest(array[p.display_name, 'contributor:' || p.slug] || coalesce(p.wa_names, '{}')) x where nullif(btrim(x), '') is not null
  ), uq as (
    select nm, (array_agg(id))[1] as cid from names group by nm having count(distinct id) = 1
  ), co as materialized (
    -- A finding written as a contribution. Comments, replies and the automatic mirror of posts are discussion or source, not findings.
    select r.id, r.created_at, coalesce(author.id, uq.cid) as cid, coalesce(r.body, r.title) as body,
           case when nullif(btrim(r.gematria_claim->>'phrase'), '') is not null and r.gematria_claim->>'value' ~ '^[0-9]+$'
             then (r.gematria_claim->>'phrase') || '=' || (r.gematria_claim->>'value') end as pair,
           coalesce(r.gematria_claim->>'claim', '') as claim, coalesce(r.gematria_claim->>'claim', '') || ' ' || coalesce(r.gematria_claim->>'value', '') as digits,
           'true' in (r.gematria_claim->>'verified', r.gematria_claim->>'engine_verified') as calc,
           r.status = 'approved' and r.research_state = 'validated' as research, r.graph_node_id as node
      from public.research_contributions r
      left join pubw author on author.id = r.author_contributor_id
      left join uq on r.author_contributor_id is null and r.author_user_id is null and uq.nm = lower(btrim(r.author_name))
     where r.deleted_at is null and r.thread_hidden_at is null and r.parent_id is null and r.status in ('approved', 'published')
       and r.intent in ('gematria', 'חידוש', 'תצפית', 'interpretation')
       and r.origin in ('whatsapp_group', 'beit_midrash', 'number', 'els', 'community', 'forum')
       and (p_number is null or r.gematria_claim->>'value' = p_number::text or (r.target_type = 'number' and r.target_id = p_number::text))
  ), parts as materialized (   -- "א = ב = 358" states א=358 and ב=358: the same split as promote_finding_to_dict, kept only for expressions with a number in the claim
    select co.id, seg.ord, public.fn_research_claim_uid(seg.t) as phrase, public.fn_research_claim_uid(seg.t || '=' || n.m[1]) as k
      from co cross join lateral (
        select x.ord, btrim(regexp_replace(regexp_replace(x.t, '[^א-ת ]', '', 'g'), ' +', ' ', 'g')) as t
          from unnest(regexp_split_to_array(co.claim, '[=×xX*+()\[\]{}<>,;./\\\n–—-]')) with ordinality x(t, ord)) seg
        cross join lateral regexp_matches(co.digits, '(\d+)', 'g') n(m)
     where char_length(replace(seg.t, ' ', '')) >= 2 and co.pair is null
  ), ro as materialized (
    select r.id, r.created_at, r.statement, r.kind, r.value, r.engine_verified, r.status, r.promoted_node_id,
           nullif(btrim(r.engine_detail->>'claimed_expression'), '') as expression,
           coalesce(r.meta #>> '{governance,published}', '') = 'true' as published,
           coalesce(owner.id, uq.cid) as cid
      from public.fn_research_open_findings_v1() r   -- the one rule of what is counted (file 01); no condition on the source is repeated here
      left join public.channel_updates cu on cu.id = case when r.source_ref like 'channel\_updates:%' and pg_input_is_valid(substr(split_part(r.source_ref, '#', 1), 17), 'uuid') then substr(split_part(r.source_ref, '#', 1), 17)::uuid end   -- only for its researcher; by its key
      left join pubw owner on owner.id = cu.contributor_id
      left join uq on cu.contributor_id is null and uq.nm = lower(btrim(r.contributor))
     where (p_number is null or r.value = p_number
         or exists (select 1 from parts) and public.fn_research_claim_uid(r.engine_detail->>'claimed_expression') in (select phrase from parts))   -- the other numbers of a message that has several
  ), gw as materialized (   -- expressions a named researcher brought; filtered by name before the eligibility function
    select g.id, g.phrase, g.created_at, g.node_id, uq.cid, substring(g.notes from '^קודם מממצא-וואטסאפ \(([0-9a-f-]{36})\)') as contribution
      from public.gematria_words g   -- the three ways an administrator admits a researcher's expression: from a contribution, the wizard, the researcher page
      join uq on uq.nm = lower(btrim(regexp_replace(coalesce(g.source, ''), '^(contribution|wizard):', '')))
     where g.is_verified and g.is_published and not coalesce(g.is_encrypted, false) and lower(btrim(g.source)) <> 'sod1820'
       and (p_number is null or p_number = any(g.all_values) or exists (select 1 from parts) and public.fn_research_claim_uid(g.phrase) in (select phrase from parts))   -- a cheap prefilter
  ), base as materialized (
    select 'research'::text as source, 'research:' || ro.id as rid, null::text as contribution, ro.created_at as at, ro.cid,
           coalesce(nullif(public.fn_research_claim_uid(case when ro.expression is not null and ro.value is not null
             then ro.expression || '=' || ro.value else ro.statement end), ''), 'row:' || ro.id) as k,
           ro.kind = 'relation' as relation, coalesce(ro.engine_verified, false) as calc, ro.status in ('approved', 'canonical') as research,
           ro.status not in ('approved', 'canonical') as waits,   -- its own research decision is still open
           ro.promoted_node_id as node, ro.published as promo, p_number is null or ro.value is not distinct from p_number as here
      from ro
    union all
    -- An approved expression: the engine writes its values on every save, is_verified is ZURIEL's approval (word_approval_required_law).
    select 'words', 'words:' || gw.id, gw.contribution, gw.created_at, gw.cid, coalesce(nullif(public.fn_research_claim_uid(gw.phrase || '=' || mv.value), ''), 'row:' || gw.id),
           false, true, true, false, gw.node_id, true, p_number is null or mv.value = p_number
      from gw cross join lateral public.gematria_word_method_value_v1(gw.id, null) mv
  ), met as materialized (   -- looked up once for all expressions, not once for each of them
    select parts.id, parts.ord, parts.k, b.k is not null as ok from parts left join (select distinct k from base) b on b.k = parts.k
  ), known as (   -- the findings a contribution already became: by the recorded link, or because every one of its expressions is a finding
    select co.id, b.k from co join base b on b.contribution = co.id::text
    union
    select p.id, p.k from met p
     where p.ok and p.id not in (select o.id from (select q.id, bool_or(q.ok) as ok from met q group by q.id, q.ord) o where not o.ok)
  )
  select x.*, public.fn_research_finding_state_v1(x.research, x.waits) as state from (
    select source, rid, at, cid, k, relation, calc, research, waits, node, promo, here from base
    union all
    -- A library cipher. Its publication by its writer is not a research approval, so no such approval is claimed here.
    select 'ciphers', 'ciphers:' || c.id, c.created_at, uq.cid,
           case when c.corpus_id is not null and c.term_norm is not null and c.start_index is not null
             then concat_ws(':', 'cipher', c.corpus_id, c.term_norm, c.skip_distance, c.start_index) else 'cipher-row:' || c.id end,
           false, c.start_index is not null, false, false, null, true, true
      from public.els_records c left join uq on uq.nm = lower(btrim(c.author_name))
     where c.status = 'published' and c.visibility = 'public' and c.created_at <= now()
       and (p_number is null or c.primary_number = p_number or p_number = any(c.anchor_numbers))
    union all
    select 'contributions', 'contributions:' || co.id, co.created_at, co.cid,
           coalesce(known.k, nullif(public.fn_research_claim_uid(coalesce(co.pair, one.pair, co.body)), ''), 'row:' || co.id),
           false, co.calc, co.research, false, co.node, true, known.k is null
      from co left join known on known.id = co.id
      left join lateral (select case when count(*) = 1 then min(p.k) end as pair from parts p where p.id = co.id) one on true
  ) x(source, rid, at, cid, k, relation, calc, research, waits, node, promo, here)
$function$;
CREATE OR REPLACE FUNCTION public.fn_research_finding_state_v1(p_approved boolean, p_waiting boolean)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case when p_approved and p_waiting then 'partly' when p_approved then 'approved' when p_waiting then 'awaiting' else 'none' end
$function$;
CREATE OR REPLACE FUNCTION public.fn_research_open_findings_v1()
 RETURNS SETOF research_objects
 LANGUAGE sql
 STABLE
AS $function$   -- plain SQL without settings, so the planner reads it as part of the calling query
  select r.* from public.research_objects r
   where r.privacy_scope = 'public' and r.status in ('approved', 'canonical', 'candidate')
     and coalesce(r.meta #>> '{ext,personal_scope,scope}', '') <> 'person_only'
     and (split_part(coalesce(r.source_ref, ''), '#', 1) in (
            select 'channel_updates:' || cu.id::text from public.channel_updates cu
             where case when cu.status in ('live', 'merged') then true   -- 'merged': the picture row of a message whose text row carries it
                        when cu.status in ('private', 'intake') then cu.channel in ('torat-haremez', 'gilui-yomi')   -- waiting for processing, in the two groups ZURIEL opened on 8.10.2026
                          and to_jsonb(cu) ->> 'private_reason' is null
                        else false end
               and not exists (select 1 from public.channel_update_group_proof g where g.update_id = cu.id and g.held_at is not null))
       or split_part(coalesce(r.source_ref, ''), '#', 1) in (
            select 'posts:' || post.id::text from public.posts post
             where nullif(btrim(post.slug), '') is not null and not coalesce(post.home_hidden, false) and not coalesce(post.tags, '{}') && array['טיוטה', 'פורום']
               and coalesce(lower(post.source), '') not in ('gpt-draft', 'web') and post.date <= now())
       or split_part(coalesce(r.source_ref, ''), '#', 1) in (
            select 'gallery_images:' || image.id::text from public.gallery_images image
             where image.wp_gallery_id is not null and image.published::text in ('1', 'true') and image.min_tier = 0 and not coalesce(image.curator_hidden, false)))
$function$;
CREATE OR REPLACE FUNCTION public.fn_snapshot_research_object_revision()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_changed text[] := '{}';
  v_material boolean := false;
begin
  if TG_OP = 'UPDATE' then
    if NEW.kind is distinct from OLD.kind then v_changed := array_append(v_changed, 'kind'); end if;
    if NEW.statement is distinct from OLD.statement then v_changed := array_append(v_changed, 'statement'); end if;
    if NEW.value is distinct from OLD.value then v_changed := array_append(v_changed, 'value'); end if;
    if NEW.terms is distinct from OLD.terms then v_changed := array_append(v_changed, 'terms'); end if;
    if NEW.relates is distinct from OLD.relates then v_changed := array_append(v_changed, 'relates'); end if;
    if NEW.source is distinct from OLD.source then v_changed := array_append(v_changed, 'source'); end if;
    if NEW.source_ref is distinct from OLD.source_ref then v_changed := array_append(v_changed, 'source_ref'); end if;
    if NEW.contributor is distinct from OLD.contributor then v_changed := array_append(v_changed, 'contributor'); end if;
    if NEW.confidence is distinct from OLD.confidence then v_changed := array_append(v_changed, 'confidence'); end if;
    if NEW.engine_verified is distinct from OLD.engine_verified then v_changed := array_append(v_changed, 'engine_verified'); end if;
    if NEW.engine_detail is distinct from OLD.engine_detail then v_changed := array_append(v_changed, 'engine_detail'); end if;
    if NEW.evidence is distinct from OLD.evidence then v_changed := array_append(v_changed, 'evidence'); end if;
    if NEW.status is distinct from OLD.status then v_changed := array_append(v_changed, 'status'); end if;
    if NEW.promoted_node_id is distinct from OLD.promoted_node_id then v_changed := array_append(v_changed, 'promoted_node_id'); end if;
    if NEW.parent_id is distinct from OLD.parent_id then v_changed := array_append(v_changed, 'parent_id'); end if;
    if NEW.meta is distinct from OLD.meta then v_changed := array_append(v_changed, 'meta'); end if;
    if NEW.owner_person_id is distinct from OLD.owner_person_id then v_changed := array_append(v_changed, 'owner_person_id'); end if;
    if NEW.privacy_scope is distinct from OLD.privacy_scope then v_changed := array_append(v_changed, 'privacy_scope'); end if;

    if OLD.kind in ('fact','relation','observation') and OLD.status in ('approved','canonical') then
      if (NEW.statement is distinct from OLD.statement
            and public.fn_research_claim_uid(NEW.statement) is distinct from public.fn_research_claim_uid(OLD.statement))
         or NEW.value is distinct from OLD.value
         or NEW.terms is distinct from OLD.terms
         or NEW.relates is distinct from OLD.relates
      then
        v_material := true;
      end if;
    end if;

    if v_material and coalesce(current_setting('app.allow_claim_correction', true), '') is distinct from 'on' then
      raise exception 'material_change_requires_correction_rpc: an approved/canonical fact or relation''s statement/value/terms/relates cannot be updated directly (id=%). Use public.fn_research_object_correct() to create a governed successor instead.', OLD.id;
    end if;

    insert into public.research_object_revisions
      (research_object_id, research_object_source_uid, research_object_claim_uid,
       change_kind, changed_fields, before_snapshot, statement_before,
       actor, actor_fallback, occurred_at)
    values
      (OLD.id, public.fn_research_source_uid(OLD.source_ref), public.fn_research_claim_uid(OLD.statement),
       'update', v_changed, to_jsonb(OLD), OLD.statement,
       auth.uid(), session_user, now());

    return NEW;

  elsif TG_OP = 'DELETE' then
    insert into public.research_object_revisions
      (research_object_id, research_object_source_uid, research_object_claim_uid,
       change_kind, changed_fields, before_snapshot, statement_before,
       actor, actor_fallback, occurred_at)
    values
      (OLD.id, public.fn_research_source_uid(OLD.source_ref), public.fn_research_claim_uid(OLD.statement),
       'delete', '{}', to_jsonb(OLD), OLD.statement,
       auth.uid(), session_user, now());

    return OLD;
  end if;

  return null;
end;
$function$;
CREATE OR REPLACE FUNCTION public.fn_wa_phone_digits(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'pg_catalog'
AS $function$
  select case
    when d is null or d = '' then null
    when d like '0%' then '972' || substr(d, 2)            -- local IL form 05x… -> 9725x…
    else d end
  from (select regexp_replace(coalesce(split_part(p, '@', 1), ''), '\D', '', 'g') as d) t
$function$;
CREATE OR REPLACE FUNCTION public.fn_zvi_standing_approve_research_contribution()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.status in ('pending','hidden')
     and (
       new.author_contributor_id = 'c66f0464-0928-490e-be9b-66d8a87e7fc8'::uuid
       or new.author_user_id = '24be4fb3-59f2-4cdf-ad86-47d8a43f274e'::uuid
     )
  then
    new.status := 'approved';
    -- research_state is maturity, not moderation; preserve it exactly.
  end if;
  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.fn_zvi_standing_approve_research_object()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_ref text;
  v_source_id uuid;
  v_contribution_id uuid;
  v_authorized boolean := false;
begin
  if new.status is distinct from 'candidate' then
    return new;
  end if;

  v_ref := coalesce(new.source_ref,'');

  -- Canonical WhatsApp/channel source.
  if v_ref ~* '^channel_updates:[0-9a-f-]{36}' then
    begin
      v_source_id := substring(v_ref from '^channel_updates:([0-9a-fA-F-]{36})')::uuid;
      select exists(
        select 1
        from public.channel_updates cu
        where cu.id = v_source_id
          and (
            cu.contributor_id = 'c66f0464-0928-490e-be9b-66d8a87e7fc8'::uuid
            or (cu.contributor_id is null and cu.credit = 'צבי (OPOC)')
          )
      ) into v_authorized;
    exception when invalid_text_representation then
      v_authorized := false;
    end;
  end if;

  -- Canonical Research Contribution source, if/when a projection uses this source_ref family.
  if not v_authorized and v_ref ~* '^research_contributions:[0-9a-f-]{36}' then
    begin
      v_contribution_id := substring(v_ref from '^research_contributions:([0-9a-fA-F-]{36})')::uuid;
      select exists(
        select 1
        from public.research_contributions rc
        where rc.id = v_contribution_id
          and (
            rc.author_contributor_id = 'c66f0464-0928-490e-be9b-66d8a87e7fc8'::uuid
            or rc.author_user_id = '24be4fb3-59f2-4cdf-ad86-47d8a43f274e'::uuid
          )
      ) into v_authorized;
    exception when invalid_text_representation then
      v_authorized := false;
    end;
  end if;

  if v_authorized then
    new.status := 'approved';
    new.meta := coalesce(new.meta,'{}'::jsonb) || jsonb_build_object(
      'governance',
      coalesce(new.meta->'governance','{}'::jsonb) || jsonb_build_object(
        'standing_approval', true,
        'standing_approval_rule', 'writer_material_home_law v5',
        'standing_approval_subject', 'c66f0464-0928-490e-be9b-66d8a87e7fc8',
        'human_gate', 'ZURIEL',
        'approved_at', now(),
        'verification_preserved', true,
        'canonicalized', false,
        'published', false
      )
    );
  end if;

  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.group_source_media_publishable_v1(p_update_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
select exists (
select 1
from public.channel_update_group_proof g
join public.channel_updates cu on cu.id = g.update_id
join public.channel_ingest_sources s
on s.id = g.source_id and s.channel = cu.channel and s.channel = g.channel
and s.channel in ('torat-haremez','gilui-yomi','ki-la-hamelucha-gematria','blaze-888')
and s.enabled is true and coalesce(s.intake_mode,'') <> 'off'
and s.chat_id = g.group_chat_id and s.chat_id like '%@g.us' and s.chat_id <> '__ALL__'
join public.contributors c on c.id = g.identity_contributor_id and c.id = cu.contributor_id
where g.update_id = p_update_id
and g.held_at is null
and g.identity_basis = 'verified_phone_unique'
and g.text_only is false and g.media_kind in ('image','video','audio')
and cu.source = 'auto' and cu.ext_msg_id = g.ext_msg_id and cu.ext_msg_id !~ '^mail_'
and cu.group_source_intake_public is true
and cu.status in ('live','private','intake') and cu.private_reason is null
and (cu.expires_at is null or cu.expires_at > now())
and cu.image_url ~ '^storage-object:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
and cu.thumb_url is null
and cu.text is not null and length(btrim(cu.text)) > 0
and cu.text !~* '(vcard|begin:vcard|wa\.me/|chat\.whatsapp\.com)'
and c.active is true
and c.slug in ('tzvi-opoc','yaniv-levi','shachar-kandro','shimon-haimov')
and coalesce(c.dossier_settings ->> 'general_feed_enabled','false') = 'true')
$function$;
CREATE OR REPLACE FUNCTION public.home_featured_picks_v1()
 RETURNS TABLE(ord integer, word_id uuid, method text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE msg text; arr jsonb;
BEGIN
  SELECT f.message INTO msg FROM public.site_flags f WHERE f.key = 'home_featured_discovery' AND f.enabled;
  IF msg IS NULL OR btrim(msg) = '' THEN RETURN; END IF;
  BEGIN
    IF msg ~ '^\s*\[' THEN arr := msg::jsonb; ELSE arr := jsonb_build_array(jsonb_build_object('id', btrim(msg))); END IF;
  EXCEPTION WHEN others THEN RETURN;
  END;
  IF jsonb_typeof(arr) <> 'array' THEN RETURN; END IF;
  RETURN QUERY SELECT t.o::integer, (t.e->>'id')::uuid, nullif(btrim(t.e->>'method'), '')
    FROM jsonb_array_elements(arr) WITH ORDINALITY AS t(e, o)
    WHERE jsonb_typeof(t.e) = 'object' AND (t.e->>'id') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' ORDER BY t.o LIMIT 3;
END;
$function$;
CREATE OR REPLACE FUNCTION public.number_dossier_json(n integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
-- #1461 privacy floor
declare
  v_methods jsonb := '[]'::jsonb;
  v_topics jsonb := '[]'::jsonb;
  v_posts jsonb := '[]'::jsonb;
  v_reality int := 0;
  v_defs jsonb := '[]'::jsonb;
begin
  if n is null or n < 1 then return null; end if;

  begin
    with u as (
      select 'רגיל' method,1 prio,phrase,is_verified,category,source_wp_ids,node_id,lead_rank from gematria_words where ragil=n and is_verified and coalesce(is_published,false) and ((select public.rd_is_admin()) or public.gematria_public_word_eligible(gematria_words.id))
      union all select 'מסתתר',2,phrase,is_verified,category,source_wp_ids,node_id,lead_rank from gematria_words where misratar=n and is_verified and coalesce(is_published,false) and ((select public.rd_is_admin()) or public.gematria_public_word_eligible(gematria_words.id))
      union all select 'אתבש',3,phrase,is_verified,category,source_wp_ids,node_id,lead_rank from gematria_words where atbash=n and is_verified and coalesce(is_published,false) and ((select public.rd_is_admin()) or public.gematria_public_word_eligible(gematria_words.id))
      union all select 'קדמי',4,phrase,is_verified,category,source_wp_ids,node_id,lead_rank from gematria_words where kadmi=n and is_verified and coalesce(is_published,false) and ((select public.rd_is_admin()) or public.gematria_public_word_eligible(gematria_words.id))
      union all select 'גדול',5,phrase,is_verified,category,source_wp_ids,node_id,lead_rank from gematria_words where gadol=n and is_verified and coalesce(is_published,false) and ((select public.rd_is_admin()) or public.gematria_public_word_eligible(gematria_words.id))
      union all select 'מילוי',6,phrase,is_verified,category,source_wp_ids,node_id,lead_rank from gematria_words where miluy=n and is_verified and coalesce(is_published,false) and ((select public.rd_is_admin()) or public.gematria_public_word_eligible(gematria_words.id))
    ), scored as (
      select method,prio,phrase,
        ((case when is_verified then 3 else 0 end)
        +(case when category in ('משיח','משיח וגאולה','יהוה','גאולה') then 3 when category ilike 'מספר-אם%' then 2 when category is null or category in ('כללי','מנוקה אוטומטית','מאגר_ערכים','מהחיפושים') then 0 else 1 end)
        +(case when source_wp_ids is not null and array_length(source_wp_ids,1)>0 then 2 else 0 end)
        +(case when node_id is not null then 1 else 0 end)
        +coalesce(10-least(lead_rank,9),0)) s
      from u
    ), ranked as (
      select method,prio,phrase,row_number() over(partition by method order by s desc,char_length(phrase) desc,phrase) rn
      from (select distinct method,prio,phrase,s from scored) d
    )
    select coalesce(jsonb_agg(jsonb_build_object('method',method,'phrases',phrases) order by prio),'[]'::jsonb)
    into v_methods
    from (
      select method,prio,jsonb_agg(phrase order by rn) phrases
      from ranked where rn<=7 group by method,prio
    ) g;
  exception when others then v_methods := '[]'::jsonb; end;

  begin
    select coalesce(jsonb_agg(jsonb_build_object('title',title,'meter',coalesce(meter_score,0))),'[]'::jsonb)
    into v_topics
    from (
      select title,meter_score from topic_cards_public
      where (n=any(numbers) or n=any(highlight_numbers))
      order by meter_score desc nulls last limit 4
    ) t;
  exception when others then v_topics := '[]'::jsonb; end;

  begin
    select coalesce(jsonb_agg(title),'[]'::jsonb)
    into v_posts
    from (
      select distinct p.title
      from posts p
      join gematria_words g on p.wp_id=any(g.source_wp_ids)
      where (g.ragil=n or g.misratar=n or g.atbash=n)
        and g.is_verified
        and coalesce(g.is_published,false) and ((select public.rd_is_admin()) or public.gematria_public_word_eligible(g.id))
        and p.wp_id is not null
        and NOT (coalesce(p.tags, '{}'::text[]) && ARRAY['טיוטה']::text[])
      limit 4
    ) x;
  exception when others then v_posts := '[]'::jsonb; end;

  begin
    select count(*) into v_reality
    from gallery_images
    where primary_value=n and source='update' and coalesce(curator_hidden,false)=false;
  exception when others then v_reality := 0; end;

  -- Truth Axes P1/P3 + Graph Privacy Foundation: public_candidate is an
  -- intake/publication candidate state, not per-surface publication consent.
  -- Until research_objects has an explicit public-surface publication authority,
  -- the public Number dossier must not project statements from that table.
  -- Preserve the legacy output shape with an empty definitions array.
  v_defs := '[]'::jsonb;

  return jsonb_build_object(
    'value',n,
    'methods',v_methods,
    'topics',v_topics,
    'posts',v_posts,
    'reality',v_reality,
    'definitions',v_defs
  );
end;
$function$;
CREATE OR REPLACE FUNCTION public.one_tree_stats()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'axis_words', (select count(distinct phrase) from gematria_words
       where lead_rank is not null or (coalesce(array_length(source_wp_ids,1),0)=0 and coalesce(source,'') !~ '^(excel_import|promoted:|auto:|wp_id:)')),
    'anchors', (select count(*) from number_anchors),
    'families_approved', (select count(*) from anchor_families where status in ('approved_anchor','featured')),
    'findings_total', (select count(*) from relation_evidence where status='confirmed'),
    'findings_week', (select count(*) from relation_evidence where status='confirmed' and updated_at > now() - interval '7 days'),
    'bridges', (select count(*) from public.verified_bridges(500)),
    'by_relation', (select coalesce(jsonb_object_agg(relation_type, c), '{}'::jsonb) from
       (select relation_type, count(*) c from relation_evidence where status='confirmed' group by relation_type) t)
  );
$function$;
CREATE OR REPLACE FUNCTION public.public_discovery_writer_v1(p_word_id uuid)
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH g AS (
  SELECT regexp_replace(coalesce(w.source, ''), '^contribution:', '') AS credit, w.source
  FROM public.gematria_words w
  WHERE w.id = p_word_id AND (w.is_encrypted = false OR w.is_encrypted IS NULL) AND w.is_verified AND w.is_published
    AND public.gematria_public_word_eligible(w.id)
    AND nullif(btrim(w.source), '') IS NOT NULL
    AND w.source !~* '^(promoted|excel_import|entity_|emotion_|auto:|admin_curated|wp_id|wa-vip)' AND lower(btrim(w.source)) <> 'sod1820'
), pw AS (
  SELECT c.id, lower(btrim(x)) AS nm
  FROM public.contributors c, LATERAL unnest(array[c.display_name] || coalesce(c.wa_names, '{}')) x
  WHERE c.active AND c.merged_into IS NULL AND nullif(btrim(x), '') IS NOT NULL
    AND NOT coalesce(c.locked, false) AND NOT coalesce(c.building, false) AND coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
), hit AS (
  SELECT DISTINCT pw.id FROM g JOIN pw ON pw.nm = lower(btrim(g.credit))
)
SELECT CASE WHEN (SELECT count(*) FROM hit) = 1 AND EXISTS (SELECT 1 FROM g) THEN (SELECT id FROM hit) END;
$function$;
CREATE OR REPLACE FUNCTION public.rc_normalize_author_name()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_name text;
begin
  if NEW.author_user_id is not null then
    v_name := coalesce(
      nullif((select c.display_name from public.contributors c
              where c.user_id = NEW.author_user_id and coalesce(c.display_name,'') <> ''
              order by c.created_at limit 1), ''),
      nullif((select u.display_name from public.users u where u.id = NEW.author_user_id), ''),
      NEW.author_name
    );
    if v_name is not null and v_name <> '' then
      NEW.author_name := v_name;
    end if;
  end if;
  return NEW;
end $function$;
CREATE OR REPLACE FUNCTION public.rc_resolve_author_contributor()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_cid uuid;
BEGIN
  IF NEW.author_contributor_id IS NULL AND NEW.author_user_id IS NOT NULL THEN
    SELECT u.id INTO v_cid FROM public.rc_unique_contributor_for_user_v1(NEW.author_user_id) u;
    IF v_cid IS NOT NULL THEN NEW.author_contributor_id := v_cid; END IF;
  END IF;
  RETURN NEW;
END $function$;
CREATE OR REPLACE FUNCTION public.rc_unique_contributor_for_user_v1(p_user uuid)
 RETURNS TABLE(id uuid, trusted boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH m AS (SELECT c.id, coalesce(c.trusted, false) AS trusted FROM public.contributors c WHERE c.user_id = p_user AND c.active AND c.merged_into IS NULL)
SELECT m.id, m.trusted FROM m WHERE (SELECT count(*) FROM m) = 1;
$function$;
CREATE OR REPLACE FUNCTION public.record_channel_update_group_media_proof_v1(p_update_id uuid, p_source_id uuid, p_ext_msg_id text, p_group_chat_id text, p_sender_jid text, p_incoming boolean, p_type_message text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare cu record; s record; g record; v_kind text; v_mime text; v_ids uuid[]; v_contrib uuid; v_basis text; v_inserted int;
begin
if p_incoming is not true then return jsonb_build_object('ok', false, 'error', 'not_incoming'); end if;
v_kind := case p_type_message when 'imageMessage' then 'image' when 'videoMessage' then 'video' when 'audioMessage' then 'audio' end;
if v_kind is null then return jsonb_build_object('ok', false, 'error', 'not_media'); end if;
select * into cu from public.channel_updates where id = p_update_id;
if not found or cu.ext_msg_id is distinct from p_ext_msg_id or cu.source is distinct from 'auto'
or cu.thumb_url is not null or cu.group_source_intake_public is not true
or coalesce(cu.image_url, '') !~ '^storage-object:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
return jsonb_build_object('ok', false, 'error', 'update_mismatch'); end if;
-- The private original must exist in submission-inbox and be of the declared kind (its type was decided from the bytes at ingest).
select o.metadata ->> 'mimetype' into v_mime from storage.objects o
where o.bucket_id = 'submission-inbox' and o.id = substr(cu.image_url, 16)::uuid;
if v_mime is null or split_part(v_mime, '/', 1) is distinct from v_kind then
return jsonb_build_object('ok', false, 'error', 'private_original_mismatch'); end if;
select * into s from public.channel_ingest_sources where id = p_source_id;
if not found or s.channel is distinct from cu.channel or s.channel not in ('torat-haremez','gilui-yomi','blaze-888')
or s.enabled is not true or coalesce(s.intake_mode,'') = 'off'
or s.chat_id is distinct from p_group_chat_id or s.chat_id not like '%@g.us' then
return jsonb_build_object('ok', false, 'error', 'source_mismatch'); end if;
if coalesce(p_sender_jid,'') = '' or p_sender_jid not like '%@c.us' then
return jsonb_build_object('ok', false, 'error', 'bad_sender'); end if;
-- Candidate contributors, deduplicated by contributor.id: (A) contributors.phone, (B) VERIFIED wa_account_links owned by
-- contributors.user_id. Reads wa_account_links as function owner (RLS-bypass); no grant to anon/authenticated.
with jid as (select public.fn_wa_phone_digits(p_sender_jid) as d),
cand as (
select c.id from public.contributors c, jid
where jid.d is not null and public.fn_wa_phone_digits(c.phone) = jid.d
union
select c.id from public.contributors c
join public.wa_account_links w on w.user_id = c.user_id and w.verified_at is not null, jid
where c.user_id is not null and jid.d is not null and public.fn_wa_phone_digits(w.phone) = jid.d)
select array_agg(id) into v_ids from cand;                 -- >1 distinct contributors (incl. c.phone vs another account's verified link) => unverified
if coalesce(array_length(v_ids,1),0) = 1 then v_contrib := v_ids[1]; v_basis := 'verified_phone_unique';
else v_contrib := null; v_basis := 'unverified'; end if;
insert into public.channel_update_group_proof(update_id, source_id, channel, ext_msg_id, group_chat_id, sender_jid,
identity_contributor_id, identity_basis, incoming, text_only, media_kind)
values (p_update_id, p_source_id, cu.channel, p_ext_msg_id, p_group_chat_id, p_sender_jid, v_contrib, v_basis, true, false, v_kind)
on conflict do nothing;                                    -- replay: first proof stands, held_at never reset
get diagnostics v_inserted = row_count;
-- Only the first proof capture may attribute this row. Replay never overwrites later editorial attribution.
if v_inserted = 1 and v_contrib is not null and cu.contributor_id is distinct from v_contrib then
update public.channel_updates set contributor_id = v_contrib where id = p_update_id;
end if;
select * into g from public.channel_update_group_proof where update_id = p_update_id;
if not found or g.text_only is not false or g.media_kind is distinct from v_kind or g.ext_msg_id is distinct from p_ext_msg_id then
return jsonb_build_object('ok', false, 'error', 'proof_mismatch'); end if;
return jsonb_build_object('ok', true, 'identity_basis', g.identity_basis, 'media_kind', v_kind,
'publishable', public.group_source_media_publishable_v1(p_update_id));
end $function$;
CREATE OR REPLACE FUNCTION public.record_channel_update_group_proof_v1(p_update_id uuid, p_source_id uuid, p_ext_msg_id text, p_group_chat_id text, p_sender_jid text, p_incoming boolean, p_type_message text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare cu record; s record; v_ids uuid[]; v_contrib uuid; v_basis text; v_inserted int;
begin
  if p_incoming is not true then return jsonb_build_object('ok', false, 'error', 'not_incoming'); end if;
  if p_type_message is null or p_type_message not in ('textMessage','extendedTextMessage','quotedMessage') then
    return jsonb_build_object('ok', false, 'error', 'not_text'); end if;
  select * into cu from public.channel_updates where id = p_update_id;
  if not found or cu.ext_msg_id is distinct from p_ext_msg_id or cu.source is distinct from 'auto'
     or cu.image_url is not null or cu.thumb_url is not null or cu.group_source_intake_public is not true then
    return jsonb_build_object('ok', false, 'error', 'update_mismatch'); end if;
  select * into s from public.channel_ingest_sources where id = p_source_id;
  if not found or s.channel is distinct from cu.channel or s.channel not in ('torat-haremez','gilui-yomi','blaze-888')
     or s.enabled is not true or coalesce(s.intake_mode,'') = 'off'
     or s.chat_id is distinct from p_group_chat_id or s.chat_id not like '%@g.us' then
    return jsonb_build_object('ok', false, 'error', 'source_mismatch'); end if;
  if coalesce(p_sender_jid,'') = '' or p_sender_jid not like '%@c.us' then
    return jsonb_build_object('ok', false, 'error', 'bad_sender'); end if;
  -- Candidate contributors, deduplicated by contributor.id: (A) contributors.phone, (B) VERIFIED wa_account_links owned by
  -- contributors.user_id. Reads wa_account_links as function owner (RLS-bypass); no grant to anon/authenticated.
  with jid as (select public.fn_wa_phone_digits(p_sender_jid) as d),
  cand as (
    select c.id from public.contributors c, jid
     where jid.d is not null and public.fn_wa_phone_digits(c.phone) = jid.d
    union
    select c.id from public.contributors c
      join public.wa_account_links w on w.user_id = c.user_id and w.verified_at is not null, jid
     where c.user_id is not null and jid.d is not null and public.fn_wa_phone_digits(w.phone) = jid.d)
  select array_agg(id) into v_ids from cand;                 -- >1 distinct contributors (incl. c.phone vs another account's verified link) => unverified
  if coalesce(array_length(v_ids,1),0) = 1 then v_contrib := v_ids[1]; v_basis := 'verified_phone_unique';
  else v_contrib := null; v_basis := 'unverified'; end if;
  insert into public.channel_update_group_proof(update_id, source_id, channel, ext_msg_id, group_chat_id, sender_jid,
         identity_contributor_id, identity_basis, incoming, text_only)
  values (p_update_id, p_source_id, cu.channel, p_ext_msg_id, p_group_chat_id, p_sender_jid, v_contrib, v_basis, true, true)
  on conflict do nothing;                                    -- replay: first proof stands, held_at never reset
  get diagnostics v_inserted = row_count;
  -- Only the first proof capture may attribute this newly admitted intake row. Provider timestamp may be old.
  -- Replay never overwrites later editorial attribution. Historical rows have the closed default intake marker.
  if v_inserted = 1 and v_contrib is not null and cu.contributor_id is distinct from v_contrib then
    update public.channel_updates set contributor_id = v_contrib where id = p_update_id;
  end if;
  return jsonb_build_object('ok', true, 'identity_basis', v_basis);
end $function$;
CREATE OR REPLACE FUNCTION public.record_group_source_public_media_v1(p_update_id uuid, p_object_path text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare g record; cu record; v_priv_mime text; v_priv_size bigint; v_pub_mime text; v_pub_size bigint; v_ext text; v_expected text; v_existing text;
begin
if p_update_id is null or coalesce(p_object_path, '') = '' then return jsonb_build_object('ok', false, 'error', 'invalid_arguments'); end if;
if not public.group_source_media_publishable_v1(p_update_id) then return jsonb_build_object('ok', false, 'error', 'not_publishable'); end if;
select * into g from public.channel_update_group_proof where update_id = p_update_id;
select * into cu from public.channel_updates where id = p_update_id;
select o.metadata ->> 'mimetype', (o.metadata ->> 'size')::bigint into v_priv_mime, v_priv_size from storage.objects o
where o.bucket_id = 'submission-inbox' and o.id = substr(cu.image_url, 16)::uuid;
select o.metadata ->> 'mimetype', (o.metadata ->> 'size')::bigint into v_pub_mime, v_pub_size from storage.objects o
where o.bucket_id = 'media' and o.name = p_object_path;
if v_pub_mime is null then return jsonb_build_object('ok', false, 'error', 'public_copy_missing'); end if;
if v_priv_mime is null or v_pub_mime is distinct from v_priv_mime or v_pub_size is distinct from v_priv_size then
return jsonb_build_object('ok', false, 'error', 'public_copy_mismatch'); end if;
v_ext := case v_pub_mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' when 'image/webp' then 'webp'
when 'video/mp4' then 'mp4' when 'video/webm' then 'webm' when 'audio/ogg' then 'ogg' end;
if v_ext is null or split_part(v_pub_mime, '/', 1) is distinct from g.media_kind then
return jsonb_build_object('ok', false, 'error', 'public_copy_type'); end if;
-- The one path the Edge function derives (waPublicMediaPath + waStableAssetId): kind / month of the message / UUID v5 / original.<ext>.
v_expected := 'sod1820/2029/' || g.media_kind || '/' || to_char(cu.created_at at time zone 'UTC', 'YYYY/MM') || '/'
|| extensions.uuid_generate_v5('6f0c2f4e-1b1d-5b8a-9c3e-2029a5e7d1c0'::uuid, 'wa-channel:' || cu.channel || ':' || cu.ext_msg_id)::text
|| '/original.' || v_ext;
if p_object_path is distinct from v_expected then return jsonb_build_object('ok', false, 'error', 'bad_public_path'); end if;
insert into public.group_source_public_media(update_id, media_kind, object_path, content_type, byte_size)
values (p_update_id, g.media_kind, p_object_path, v_pub_mime, v_pub_size)
on conflict do nothing;
select m.object_path into v_existing from public.group_source_public_media m where m.update_id = p_update_id;
if v_existing is distinct from p_object_path then return jsonb_build_object('ok', false, 'error', 'already_recorded_differently'); end if;
return jsonb_build_object('ok', true, 'media_kind', g.media_kind);
end $function$;
CREATE OR REPLACE FUNCTION public.research_findings_v1(p_scope text DEFAULT 'all'::text, p_ref text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
#variable_conflict use_column
declare
  v_number int;
  v_cid uuid;
  v_key text;
  v_sig text;
  v_out jsonb;
  v_day date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if p_scope = 'number' then
    if p_ref is null or p_ref !~ '^[1-9][0-9]{0,9}$' or p_ref::bigint > 2147483647 then return null; end if;
    v_number := p_ref::int;
  elsif p_scope = 'researcher' then
    select c.id into v_cid from public.contributors c
     where c.slug = p_ref and c.active and c.merged_into is null and not coalesce(c.locked, false) and not coalesce(c.building, false)
       and coalesce(c.dossier_settings->>'visibility', 'public') = 'public';
    if v_cid is null then return null; end if;   -- an unknown and a private profile answer the same
  elsif p_scope is distinct from 'all' or p_ref is not null then
    return null;
  end if;

  -- The memo (existing analytics_cache, 10 minutes) serves 'all' and 'researcher'. A number reads few rows and is not stored. The signature is the
  -- list of public profiles: a profile that turns private or changes its name stops the stored answer at once.
  if v_number is null then
    v_key := 'research_findings_v1:' || p_scope || ':' || coalesce(v_cid::text, '');
    select md5(coalesce(string_agg(concat_ws(',', c.id, c.slug, c.display_name, c.wa_names::text), ';' order by c.id), '')) into v_sig
      from public.contributors c
     where c.active and c.merged_into is null and not coalesce(c.locked, false) and not coalesce(c.building, false)
       and coalesce(c.dossier_settings->>'visibility', 'public') = 'public';
    if p_scope = 'all' then v_sig := v_sig || (select md5(coalesce(string_agg(t.slug, ',' order by t.slug), '')) from public.topic_cards_public t); end if;   -- and of public topics
    v_sig := v_sig || v_day::text;
    v_out := public.analytics_cache_get_v1(v_key, 'research_findings_v1');
    if v_out is not null and v_out->>'_sig' = v_sig then return v_out - '_sig'; end if;
    perform pg_advisory_xact_lock(hashtextextended(v_key, 1820));
    v_out := public.analytics_cache_get_v1(v_key, 'research_findings_v1');
    if v_out is not null and v_out->>'_sig' = v_sig then return v_out - '_sig'; end if;
  end if;

  with pubw as (   -- public profiles and unique names: the same rule as discovery_center_feed_v1 and discovery_center_stats_v1
    select c.id, c.slug, c.display_name, c.wa_names from public.contributors c
     where c.active and c.merged_into is null and not coalesce(c.locked, false) and not coalesce(c.building, false)
       and coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
  ), records as materialized (select * from public.fn_research_finding_records_v1(v_number)
  ), findings as materialized (
    select k, min(at) as at, array_agg(distinct source) as sources, array_agg(distinct cid) filter (where cid is not null) as cids,
           bool_or(relation) as relation, bool_or(calc) as calc,
           -- One finding, one of four approval states. Approved: some evidence is approved and none waits. Partly: some is approved and another still waits.
           public.fn_research_finding_state_v1(bool_or(research), bool_or(waits)) as state, array_agg(distinct node) filter (where node is not null) as nodes, bool_or(promo) as promo, bool_or(here) as here
      from records group by k
  ), selected as materialized (   -- the only place a cut is made; "nodes" are the finding's places in the one tree, for a future cut by topic
    select * from findings where here and (v_cid is null or v_cid = any(cids))
  )
  select jsonb_build_object(
    'version', 1, 'scope', p_scope, 'ref', p_ref, 'generated_at', now(),
    'records', (select count(distinct r.rid) from records r join selected using (k)),
    'findings', count(*),
    'stages', jsonb_build_object('intake', count(*), 'calc', count(*) filter (where calc), 'research', count(*) filter (where state = 'approved'),
      'tree', count(*) filter (where nodes is not null), 'promo', count(*) filter (where promo)),
    'partly_approved', count(*) filter (where state = 'partly'),
    'awaiting_research', count(*) filter (where state = 'awaiting'),
    'no_review', count(*) filter (where state = 'none'),   -- a cipher or a contribution with no research decision recorded
    'evidence', (select jsonb_build_object('approved', count(distinct r.rid) filter (where r.state = 'approved'), 'awaiting', count(distinct r.rid) filter (where r.state = 'awaiting'),
      'no_review', count(distinct r.rid) filter (where r.state = 'none')) from records r join selected using (k)),   -- every record keeps its own state
    'relations', count(*) filter (where relation and state = 'approved'),
    'in_several_sources', count(*) filter (where cardinality(sources) > 1),
    'sources', jsonb_build_object('research', count(*) filter (where 'research' = any(sources)), 'words', count(*) filter (where 'words' = any(sources)),
      'ciphers', count(*) filter (where 'ciphers' = any(sources)), 'contributions', count(*) filter (where 'contributions' = any(sources))),
    'added', jsonb_build_object('day', count(*) filter (where at >= v_day::timestamp at time zone 'Asia/Jerusalem'),
      'week', count(*) filter (where at >= (v_day - extract(dow from v_day)::int)::timestamp at time zone 'Asia/Jerusalem'),
      'month', count(*) filter (where at >= date_trunc('month', v_day::timestamp) at time zone 'Asia/Jerusalem')),
    'latest_at', max(at)
  ) || case when p_scope <> 'all' then '{}'::jsonb else jsonb_build_object(
    'credited', count(*) filter (where cids is not null),
    'researchers', coalesce((select jsonb_agg(jsonb_build_object('slug', w.slug, 'name', w.display_name, 'findings', w.n, 'research', w.r, 'partly', w.h, 'promo', w.p) order by w.n desc, w.slug)
      from (select p.slug, p.display_name, count(*) as n, count(*) filter (where f.state = 'approved') as r, count(*) filter (where f.state = 'partly') as h, count(*) filter (where f.promo) as p
              from selected f cross join lateral unnest(f.cids) c join pubw p on p.id = c group by p.id, p.slug, p.display_name) w), '[]'::jsonb),
    -- by the one tree only: the finding's node and a public topic joined by the tree's own two links, "converges_on" and "contains". Not by tag, text or guess. A finding under
    -- two topics is one finding in each and one in the total, so these are never summed.
    'by_topic', coalesce((select jsonb_agg(jsonb_build_object('slug', w.slug, 'findings', w.n, 'research', w.r, 'partly', w.h) order by w.n desc, w.slug)
      from (select l.slug, count(*) as n, count(*) filter (where l.state = 'approved') as r, count(*) filter (where l.state = 'partly') as h
              from (select distinct t.slug, f.k, f.state from selected f cross join lateral unnest(f.nodes) x(node)
                      join public.edges e on e.to_node = x.node and e.relation_type in ('converges_on', 'contains') join public.topic_cards_public t on t.node_id = e.from_node) l group by l.slug) w), '[]'::jsonb),
    'documents', (select count(distinct g.image_url) from public.gallery_images g where g.published = 1 and coalesce(g.min_tier, 0) = 0 and not coalesce(g.curator_hidden, false)),
    'topics', (select count(*) from public.topic_cards_public)) end
  into v_out from selected;

  if v_number is null then
    insert into public.analytics_cache(cache_key, payload, computed_at, cache_kind, producer, producer_version, input_identity, expires_at, billable_state)
    values (v_key, v_out || jsonb_build_object('_sig', v_sig), now(), 'memoized_result', 'research_findings_v1',
            public.analytics_cache_producer_version_v1('research_findings_v1'), v_key, now() + interval '10 minutes', 'NOT_BILLABLE')
    on conflict (cache_key) do update set payload = excluded.payload, computed_at = excluded.computed_at, producer = excluded.producer,
      producer_version = excluded.producer_version, input_identity = excluded.input_identity, expires_at = excluded.expires_at,
      cache_kind = excluded.cache_kind, invalidated_at = null, invalidation_reason = null;
  end if;
  return v_out;
end
$function$;
CREATE OR REPLACE FUNCTION public.tg_gilui_shachar_24h()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  -- ZURIEL 11.11.2026: a verified group-source message of Kandro stays like Zvi's (pinned 24 hours in Now, then a regular source
  -- message). An incoming text row of the group (group_source_intake_public) therefore gets no expiry; every other row signed קנדרו
  -- (outgoing, media, a manual row) keeps the 24 hours.
  if new.channel = 'gilui-yomi'
     and (coalesce(new.credit,'') ilike '%קנדרו%' or coalesce(new.speaker,'') ilike '%קנדרו%')
     and new.expires_at is null
     and new.group_source_intake_public is not true
  then
    new.expires_at := coalesce(new.created_at, now()) + interval '24 hours';
  end if;
  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.world_group_source_arrivals_v2(p_limit integer DEFAULT 12, p_before timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(id uuid, body text, created_at timestamp with time zone, contributor_slug text, contributor_name text, group_proof boolean, proof_basis text, group_channel text, media_kind text, media_url text, thumb_url text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
                            select cu.id,
                                     case when m.update_id is not null and btrim(cu.text) in ('📷 עדכון', '🎬 עדכון וידאו') then ''
                                                   else left(regexp_replace(regexp_replace(regexp_replace(regexp_replace(cu.text, '((https?://)?(www\.|m\.)?(youtube\.com/(watch\?v=|shorts/|live/|embed/)|youtu\.be/)[A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])\S*', '\1', 'gi'), '(https?://|www\.)(?!(www\.|m\.)?(youtube\.com/(watch\?v=|shorts/|live/|embed/)|youtu\.be/)[A-Za-z0-9_-]{11}(?![A-Za-z0-9_-]))\S+', '[קישור]', 'gi'),
                                                                      '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[דוא״ל]', 'g'),
                                                                                         '(\+?\d[\d\s().-]{7,}\d)', '[מספר]', 'g'), 1200) end,
                                                                                                  cu.created_at, c.slug, c.display_name, true, g.identity_basis, cu.channel,
                                                                                                           m.media_kind,
                                                                                                                    case when m.update_id is not null then 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/' || m.object_path end,
                                                                                                                             case when m.media_kind = 'video' and exists (select 1 from storage.objects po where po.bucket_id = 'media'
                                                                                                                                                 and po.name = regexp_replace(m.object_path, '/original\.[a-z0-9]+$', '/derivatives/poster.jpg'))
                                                                                                                                                               then 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/' || regexp_replace(m.object_path, '/original\.[a-z0-9]+$', '/derivatives/poster.jpg') end
                                                                                                                                                                   from public.channel_update_group_proof g
                                                                                                                                                                       join public.channel_updates cu on cu.id = g.update_id
                                                                                                                                                                           join public.channel_ingest_sources s
                                                                                                                                                                                 on s.id = g.source_id and s.channel = cu.channel and s.channel = g.channel
                                                                                                                                                                                      and s.channel in ('torat-haremez','gilui-yomi','ki-la-hamelucha-gematria','blaze-888')
                                                                                                                                                                                           and s.enabled is true and coalesce(s.intake_mode,'') <> 'off'
                                                                                                                                                                                                and s.chat_id = g.group_chat_id and s.chat_id like '%@g.us' and s.chat_id <> '__ALL__'
                                                                                                                                                                                                    join public.contributors c on c.id = g.identity_contributor_id and c.id = cu.contributor_id
                                                                                                                                                                                                        left join public.group_source_public_media m on m.update_id = g.update_id and m.media_kind = g.media_kind and g.text_only is false
                                                                                                                                                                                                           where g.held_at is null
                                                                                                                                                                                                                and g.identity_basis = 'verified_phone_unique'
                                                                                                                                                                                                                     and cu.source = 'auto' and cu.ext_msg_id = g.ext_msg_id and cu.ext_msg_id !~ '^mail_'
                                                                                                                                                                                                                          and cu.group_source_intake_public is true
                                                                                                                                                                                                                               and cu.status in ('live','private','intake') and cu.private_reason is null
                                                                                                                                                                                                                                    and (cu.expires_at is null or cu.expires_at > now())
                                                                                                                                                                                                                                         and ((g.text_only is true and cu.image_url is null and cu.thumb_url is null)
                                                                                                                                                                                                                                                   or (m.update_id is not null
                                                                                                                                                                                                                                                                 and exists (select 1 from storage.objects o where o.bucket_id = 'media' and o.name = m.object_path)
                                                                                                                                                                                                                                                                               and public.group_source_media_publishable_v1(g.update_id)))
                                                                                                                                                                                                                                                                                    and cu.text is not null and length(btrim(cu.text)) > 0
                                                                                                                                                                                                                                                                                         and cu.text !~* '(vcard|begin:vcard|wa\.me/|chat\.whatsapp\.com)'
                                                                                                                                                                                                                                                                                              and c.active is true
                                                                                                                                                                                                                                                                                                   and c.slug in ('tzvi-opoc','yaniv-levi','shachar-kandro','shimon-haimov')
                                                                                                                                                                                                                                                                                                        and coalesce(c.dossier_settings ->> 'general_feed_enabled','false') = 'true'
                                                                                                                                                                                                                                                                                                             and (p_before is null or cu.created_at < p_before)
                                                                                                                                                                                                                                                                                                                order by cu.created_at desc, cu.id
                                                                                                                                                                                                                                                                                                                   limit greatest(1, least(coalesce(p_limit,12), 40));
                                                                                                                                                                                                                                                                                                                   $function$;
CREATE OR REPLACE FUNCTION public.writer_gematria_findings(p_name text, p_uid uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, claim text, phrase text, value integer, method text, in_core boolean, pinned boolean, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
-- #1461 privacy floor
  with base as (
    select rc.id, rc.gematria_claim->>'claim' as claim_raw, rc.pinned_at, rc.created_at,
      coalesce(nullif(rc.gematria_claim->>'phrase',''),
               btrim(split_part(split_part(rc.gematria_claim->>'claim', chr(10), 1), '=', 1))) as phrase,
      coalesce(nullif(rc.gematria_claim->>'value','')::int,
               nullif((regexp_match(rc.gematria_claim->>'claim', '=[^0-9]*([0-9]{2,5})'))[1], '')::int) as value,
      nullif(btrim(rc.gematria_claim->>'method'),'') as method_x
    from public.research_contributions rc
    where (p_uid is not null and rc.author_user_id = p_uid or rc.author_name = p_name)
      and rc.status = 'published' and rc.gematria_claim ? 'claim'
  )
  select b.id, b.claim_raw as claim, b.phrase, b.value,
    case
      when b.phrase is null or b.value is null then null
      when b.method_x is not null then (case when b.method_x in ('רגיל','ragil') then null else b.method_x end)
      when b.phrase !~ '^[א-ת]+( [א-ת]+)*$' then null
      when b.value = ragil_calc(b.phrase) then null
      when b.value = mistater_calc(b.phrase) then 'מסתתר'
      when b.value = miluy_calc(b.phrase) then 'מילוי'
      when b.value = atbash_calc(b.phrase) then 'את־בש'
      when b.value = gadol_calc(b.phrase) then 'גדול'
      when b.value = siduri_calc(b.phrase) then 'סידורי'
      when b.value = kadmi_calc(b.phrase) then 'קדמי'
      when b.value = albam_calc(b.phrase) then 'אלב״ם'
      else null
    end as method,
    exists(select 1 from public.gematria_words gw where gw.phrase = b.phrase and ((select public.rd_is_admin()) or public.gematria_public_word_eligible(gw.id))) as in_core,
    (b.pinned_at is not null) as pinned, b.created_at
  from base b
  order by b.pinned_at desc nulls last, b.created_at desc
  limit 300;
$function$;
CREATE OR REPLACE FUNCTION public.writer_public_material_v1(p_contributor_id uuid, p_kind text DEFAULT NULL::text, p_limit integer DEFAULT 50, p_before_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_before_key text DEFAULT NULL::text)
 RETURNS TABLE(kind text, ref_id text, created_at timestamp with time zone, dedupe_key text, title text, excerpt text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH p AS (
  SELECT c.id AS cid, c.user_id AS uid FROM public.contributors c
  WHERE c.id = p_contributor_id AND c.active AND c.merged_into IS NULL AND NOT coalesce(c.locked, false) AND NOT coalesce(c.building, false)
    AND coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
), names AS (
  SELECT c.id, lower(btrim(x)) AS nm FROM public.contributors c, LATERAL unnest(array[c.display_name] || coalesce(c.wa_names, '{}')) x
  WHERE c.active AND c.merged_into IS NULL AND nullif(btrim(x), '') IS NOT NULL AND NOT coalesce(c.locked, false) AND NOT coalesce(c.building, false)
    AND coalesce(c.dossier_settings->>'visibility', 'public') = 'public'
), uq AS (SELECT nm, (array_agg(id))[1] AS cid FROM names GROUP BY nm HAVING count(DISTINCT id) = 1),
items AS (
  SELECT 'contribution'::text AS kind, r.id::text AS ref_id, r.created_at, 'rc:' || r.id AS dedupe_key, nullif(btrim(r.title), '') AS title, left(btrim(regexp_replace(coalesce(r.body, ''), 'https?://\S+', '', 'g')), 200) AS excerpt
  FROM p JOIN public.research_contributions r ON r.deleted_at IS NULL AND r.status IN ('approved', 'published') AND r.parent_id IS NULL
   AND (r.author_contributor_id = p.cid OR (r.author_contributor_id IS NULL AND r.author_user_id IS NOT NULL AND r.author_user_id = p.uid)
        OR (r.author_contributor_id IS NULL AND r.author_user_id IS NULL AND EXISTS (SELECT 1 FROM uq WHERE uq.cid = p.cid AND uq.nm = lower(btrim(r.author_name)))))
  UNION ALL
  SELECT 'reply', r.id::text, r.created_at, 'rc:' || r.id, NULL, left(btrim(regexp_replace(coalesce(r.body, ''), 'https?://\S+', '', 'g')), 200)
  FROM p JOIN public.research_contributions r ON r.deleted_at IS NULL AND r.status IN ('approved', 'published') AND r.parent_id IS NOT NULL
   AND (r.author_contributor_id = p.cid OR (r.author_contributor_id IS NULL AND r.author_user_id IS NOT NULL AND r.author_user_id = p.uid))
  UNION ALL
  SELECT 'gematria', g.id::text, g.created_at, 'gw:' || g.id, g.phrase,
         g.phrase || ' = ' || mv.value || CASE WHEN mv.method_key <> 'רגיל' THEN ' (' || mv.method_key || ')' ELSE '' END   -- זהות הגילוי: ביטוי + שיטה + ערך
  FROM p JOIN public.gematria_words g ON (g.is_encrypted = false OR g.is_encrypted IS NULL) AND g.is_verified AND g.is_published AND public.gematria_public_word_eligible(g.id)
   AND EXISTS (SELECT 1 FROM uq WHERE uq.cid = p.cid AND uq.nm = lower(btrim(regexp_replace(coalesce(g.source, ''), '^contribution:', ''))))
   AND NOT EXISTS (SELECT 1 FROM public.gematria_words g2 WHERE lower(btrim(g2.phrase)) = lower(btrim(g.phrase)) AND (g2.created_at, g2.id) < (g.created_at, g.id)   -- ביטוי נספר פעם אחת
                   AND (g2.is_encrypted = false OR g2.is_encrypted IS NULL) AND g2.is_verified AND g2.is_published AND public.gematria_public_word_eligible(g2.id))
  CROSS JOIN LATERAL public.gematria_word_method_value_v1(g.id, NULL) mv
  UNION ALL
  SELECT 'research', o.id::text, o.created_at, 'ro:' || o.id, NULL, left(btrim(coalesce(o.statement, '')), 200)
  FROM p JOIN public.channel_updates cu ON cu.contributor_id = p.cid
  JOIN public.research_objects o ON split_part(coalesce(o.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
   AND o.privacy_scope = 'public' AND o.status IN ('approved', 'canonical', 'candidate') AND coalesce(o.meta #>> '{ext,personal_scope,scope}', '') <> 'person_only'
  UNION ALL
  SELECT 'update', cu.id::text, cu.created_at, 'cu:' || cu.id, nullif(btrim(cu.seo_title), ''), left(btrim(regexp_replace(coalesce(cu.text, ''), 'https?://\S+', '', 'g')), 200)
  FROM p JOIN public.channel_updates cu ON cu.contributor_id = p.cid AND cu.status = 'live' AND (cu.expires_at IS NULL OR cu.expires_at > now())
  UNION ALL
  SELECT 'cipher', e.id::text, e.created_at, 'els:' || e.id, e.title, left(btrim(coalesce(e.description, '')), 200)
  FROM p JOIN public.els_records e ON e.owner_user_id = p.uid AND e.visibility = 'public'
   -- שלוש דרגות הפרסום (ZURIEL 26.11.2026): פרטי (visibility private) לעולם לא נכלל; הספרייה (status published) וצופן שפורסם עצמאית בדף החוקר (self_published, ללא אישור) נכללים, שורה אחת לכל צופן (מפתח els:<id>), כך שצופן שעבר גם לספרייה אינו נספר פעמיים
   AND (e.status = 'published' OR (coalesce(e.self_published, false) AND e.status IN ('draft', 'pending')))
  UNION ALL
  SELECT 'content', cc.id::text, cc.created_at, 'cc:' || cc.id, nullif(btrim(cc.title), ''), left(btrim(coalesce(cc.body, '')), 200)
  FROM p JOIN public.contributor_content cc ON cc.contributor_id = p.cid AND cc.is_public AND NOT cc.is_personal
  UNION ALL
  SELECT 'post', po.id::text, po.date, 'post:' || po.id, po.title, left(btrim(coalesce(po.excerpt, '')), 200)
  FROM p JOIN public.posts po ON NOT (coalesce(po.tags, '{}'::text[]) && ARRAY['טיוטה'::text]) AND nullif(btrim(po.author), '') IS NOT NULL
   AND EXISTS (SELECT 1 FROM uq WHERE uq.cid = p.cid AND uq.nm = lower(btrim(po.author)))
)
SELECT i.kind, i.ref_id, i.created_at, i.dedupe_key, i.title, i.excerpt FROM items i
WHERE (p_kind IS NULL OR i.kind = p_kind)
  AND (p_before_at IS NULL OR (i.created_at, i.dedupe_key) < (p_before_at, coalesce(p_before_key, '')))
ORDER BY i.created_at DESC, i.dedupe_key DESC
LIMIT greatest(1, least(coalesce(p_limit, 50), 100));
$function$;
create view public.v_method_states as SELECT method_key,
    display_label,
    category,
    sort_order,
    true AS registered,
    active,
    in_engine AS in_engine_declared,
    fn_method_is_executable(method_key) AS executable,
    fn_method_is_engine_verified(method_key) AS engine_verified,
    fn_method_is_scannable(method_key) AS scannable,
    scannable AS scannable_flag,
    execution_kind,
    operator,
    function,
    derived_from,
    dependency_versions,
    version AS method_version,
    dependency_version,
    dependency_verified_at,
    required_entitlement,
    (in_engine IS DISTINCT FROM fn_method_is_executable(method_key)) AS in_engine_drift,
        CASE
            WHEN fn_method_is_scannable(method_key) THEN NULL::text
            WHEN (NOT active) THEN 'not_active_human_gate'::text
            WHEN (NOT scannable) THEN 'scannable_flag_false_human_gate'::text
            WHEN (NOT fn_method_is_executable(method_key)) THEN 'not_executable'::text
            WHEN (NOT fn_method_is_engine_verified(method_key)) THEN 'not_engine_verified'::text
            ELSE 'unknown'::text
        END AS not_scannable_reason
   FROM gematria_methods gm;
create view public.topic_cards_public as SELECT id,
    slug,
    title,
    subtitle,
    search_terms,
    image_ids,
    numbers,
    highlight_numbers,
    topic_cards_public_findings(findings) AS findings,
    status,
    quality,
    created_by,
    created_at,
    approved_at,
    node_id,
    occurred_at,
    meter_score
   FROM topic_cards t
  WHERE ((status = 'approved'::text) AND (COALESCE((findings -> '_do_not_publish'::text), 'false'::jsonb) IS DISTINCT FROM 'true'::jsonb));
CREATE TRIGGER trg_bidim_sync AFTER INSERT OR DELETE OR UPDATE ON public.gematria_words FOR EACH ROW EXECUTE FUNCTION bidim_sync();
CREATE TRIGGER cu_flag_page_only_trg BEFORE INSERT ON public.channel_updates FOR EACH ROW EXECUTE FUNCTION cu_flag_page_only();
CREATE TRIGGER trg_gilui_shachar_24h BEFORE INSERT ON public.channel_updates FOR EACH ROW EXECUTE FUNCTION tg_gilui_shachar_24h();
CREATE TRIGGER trg_00_rc_resolve_author_contributor BEFORE INSERT ON public.research_contributions FOR EACH ROW EXECUTE FUNCTION rc_resolve_author_contributor();
CREATE TRIGGER trg_rc_normalize_author BEFORE INSERT OR UPDATE OF author_user_id, author_name ON public.research_contributions FOR EACH ROW EXECUTE FUNCTION rc_normalize_author_name();
CREATE TRIGGER trg_00_zvi_standing_approve_research_object BEFORE INSERT OR UPDATE OF status, source_ref ON public.research_objects FOR EACH ROW EXECUTE FUNCTION fn_zvi_standing_approve_research_object();
CREATE TRIGGER trg_snapshot_research_object_before_update BEFORE UPDATE ON public.research_objects FOR EACH ROW EXECUTE FUNCTION fn_snapshot_research_object_revision();
alter table public.gematria_methods add column if not exists dependency_version integer, add column if not exists dependency_verified_at timestamptz, add column if not exists dependency_versions jsonb;
update public.gematria_methods m set dependency_version = x.v, dependency_verified_at = now(), dependency_versions = x.d from jsonb_to_recordset($j$[{"k": "אטבח", "v": 1, "d": {}}, {"k": "אלבם", "v": 1, "d": {}}, {"k": "אתבש", "v": 1, "d": {}}, {"k": "גדול", "v": 1, "d": {}}, {"k": "קדמי", "v": 1, "d": {}}, {"k": "רגיל", "v": 1, "d": {}}, {"k": "en_ordinal", "v": 1, "d": {}}, {"k": "הכפלה", "v": 1, "d": {}}, {"k": "מילוי", "v": 1, "d": {}}, {"k": "מסתתר", "v": 1, "d": {}}, {"k": "ריבוע", "v": 1, "d": {}}, {"k": "סידורי", "v": 1, "d": {}}, {"k": "איק בכר", "v": 1, "d": {}}, {"k": "אות רבתי", "v": 1, "d": {}}, {"k": "en_full_reduction", "v": 1, "d": {}}, {"k": "במדבר רבה", "v": 1, "d": {}}, {"k": "en_reverse_ordinal", "v": 1, "d": {}}, {"k": "מילוי בלבד", "v": 2, "d": {"רגיל": 1, "מילוי": 1}}, {"k": "מילוי גדול", "v": 1, "d": {}}, {"k": "מיקום האות", "v": 1, "d": {}}, {"k": "מסתתר גדול", "v": 1, "d": {}}, {"k": "משולש גדול", "v": 1, "d": {}}, {"k": "משולש הפוך", "v": 1, "d": {}}, {"k": "משולש מילה", "v": 1, "d": {}}, {"k": "רגיל+מילוי", "v": 1, "d": {"רגיל": 1, "מילוי": 1}}, {"k": "רגיל+מסתתר", "v": 1, "d": {"רגיל": 1, "מסתתר": 1}}, {"k": "רגיל+משולש", "v": 1, "d": {"קדמי": 1, "רגיל": 1}}, {"k": "ריבוע גדול", "v": 1, "d": {}}, {"k": "אותיות אחרי", "v": 1, "d": {}}, {"k": "אותיות לפני", "v": 1, "d": {}}, {"k": "הכפלה גדולה", "v": 1, "d": {}}, {"k": "מילוי דמילוי", "v": 1, "d": {}}, {"k": "משולש מדרגות", "v": 1, "d": {}}, {"k": "אטבח_רבנו_חנאל", "v": 2, "d": {}}, {"k": "מילוי בלבד גדול", "v": 1, "d": {"רגיל": 1, "מילוי גדול": 1}}, {"k": "מילוי דמילוי גדול", "v": 1, "d": {}}, {"k": "משולש מילה+משולש הפוך", "v": 1, "d": {"משולש הפוך": 1, "משולש מילה": 1}}]$j$::jsonb) x(k text, v int, d jsonb) where m.method_key = x.k;
set check_function_bodies = on;
