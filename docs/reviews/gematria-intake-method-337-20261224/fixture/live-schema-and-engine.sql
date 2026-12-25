-- Fixture for the isolated test: the live table shapes and the live engine functions of 24.12.2026. No rows of content.
set check_function_bodies=off;
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; grant usage on schema auth, public to anon, authenticated, service_role;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table public.users(id uuid primary key, role text);
create sequence public.gematria_blocklist_id_seq;
create table public.channel_ingest_sources(
id uuid not null default gen_random_uuid(),
channel text not null,
chat_id text not null,
label text,
admin_only boolean not null default true,
admin_ids text[] not null default '{}'::text[],
priority integer not null default 50,
enabled boolean not null default true,
min_ts bigint,
created_at timestamp with time zone default now(),
display_name text,
logo_url text,
use_sender_name boolean default false,
capture_outgoing boolean default false,
block_ids text[] default '{}'::text[],
block_names text[] default '{}'::text[],
poll_every_min integer default 3,
last_run_at timestamp with time zone,
block_text text[] not null default '{}'::text[],
intake_mode text not null default 'off'::text,
outgoing_contributor text,
provider text not null default 'green'::text);
create table public.channel_update_group_proof(
update_id uuid not null,
source_id uuid not null,
channel text not null,
ext_msg_id text not null,
group_chat_id text not null,
sender_jid text not null,
identity_contributor_id uuid,
identity_basis text not null,
incoming boolean not null,
text_only boolean not null,
proven_at timestamp with time zone not null default now(),
held_at timestamp with time zone,
held_by uuid,
media_kind text,
quoted_parent_ext_msg_id text);
create table public.channel_updates(
id uuid not null default gen_random_uuid(),
text text not null,
image_url text,
source text default 'admin'::text,
is_urgent boolean default false,
status text default 'live'::text,
priority integer default 100,
expires_at timestamp with time zone,
created_at timestamp with time zone default now(),
credit text,
channel text default 'main'::text,
link_url text,
ext_msg_id text,
thumb_url text,
page_only boolean not null default false,
speaker text,
seo_title text,
topics text[] not null default '{}'::text[],
enrichment_status text not null default 'pending'::text,
enrichment_source text,
enriched_at timestamp with time zone,
contributor_id uuid,
group_source_intake_public boolean not null default false,
private_reason text);
create table public.contributors(
id uuid not null default gen_random_uuid(),
slug text not null,
display_name text not null,
kind text not null default 'community'::text,
phone text,
email text,
user_id uuid,
avatar_url text,
role text,
bio text,
vip boolean not null default false,
active boolean not null default true,
source text,
notes text,
created_at timestamp with time zone not null default now(),
updated_at timestamp with time zone not null default now(),
media jsonb not null default '[]'::jsonb,
code text,
locked boolean not null default false,
access_code text,
tags text[],
building boolean not null default false,
wa_names text[] default '{}'::text[],
feature_media boolean default false,
merged_into text,
dossier_settings jsonb not null default '{}'::jsonb,
trusted boolean not null default false,
specialty text,
specialty_label text,
on_whatsapp boolean not null default false,
accent text,
emblem text,
engaged boolean not null default true,
page_config jsonb not null default jsonb_build_object('version', 1),
wa_channel text,
wa_group_url text);
create table public.gematria_blocklist(
id bigint not null default nextval('gematria_blocklist_id_seq'::regclass),
pattern text not null,
note text,
created_at timestamp with time zone default now());
create table public.gematria_methods(
id uuid not null default gen_random_uuid(),
sort_order integer not null,
method_key text not null,
display_label text not null,
category text not null,
sub text,
soul text,
db_column text,
in_engine boolean not null default true,
created_at timestamp with time zone default now(),
function text,
active boolean not null default false,
deterministic boolean not null default true,
source_of_truth text,
required_entitlement text not null default 'public'::text,
input_schema jsonb,
output_schema jsonb,
token_cost integer not null default 0,
version integer not null default 1,
mathematical_family text,
order_sensitive boolean,
word_boundary_sensitive boolean,
per_word_reset boolean,
full_phrase_continuation boolean,
final_letter_sensitive boolean,
whitespace_normalization text,
punctuation_normalization text,
derived_from text[],
dependency_rules jsonb not null default '[]'::jsonb,
dependency_version integer not null default 1,
dependency_verified_at timestamp with time zone,
scannable boolean not null default false,
execution_kind text,
operator text,
dependency_versions jsonb not null default '{}'::jsonb);
create table public.gematria_words(
id uuid not null default gen_random_uuid(),
phrase text,
phrase_encrypted text,
phrase_hint text,
is_encrypted boolean default false,
ragil integer,
misratar integer,
other_value integer,
other_method text,
category text,
notes text,
source text default 'excel_import'::text,
created_by uuid,
created_at timestamp with time zone default now(),
updated_at timestamp with time zone default now(),
gadol integer,
siduri integer,
miluy integer,
kadmi integer,
atbash integer,
albam integer,
all_values bigint[],
scale_level integer default 0,
node_id uuid,
is_verified boolean default false,
unverified_reason text,
miluy_demiluy bigint,
source_wp_ids integer[],
dna_status text,
ribua bigint,
ribua_gadol bigint,
space text not null default 'core'::text,
visibility_tier smallint not null default 3,
visibility_changed_at timestamp with time zone,
visibility_reason text,
tier_ragil smallint not null default 3,
tier_misratar smallint not null default 3,
tier_kadmi smallint not null default 3,
tier_miluy smallint not null default 3,
essence_method text not null default 'רגיל'::text,
essence_locked boolean not null default true,
tags text[],
kadmi_gadol bigint,
hakpala bigint,
hakpala_gadol bigint,
vip_source text,
lead_rank smallint,
world text,
is_published boolean not null default false,
public_trend_approved boolean not null default false);
create table public.research_contributions(
id uuid not null default gen_random_uuid(),
author_user_id uuid,
author_contributor_id uuid,
author_name text,
intent text not null default 'תגובה'::text,
origin text not null default 'beit_midrash'::text,
research_state text not null default 'idea'::text,
status text not null default 'pending'::text,
target_type text,
target_id text,
parent_id uuid,
title text,
body text,
gematria_claim jsonb,
projected_insight_id uuid,
reactions jsonb not null default '{}'::jsonb,
created_at timestamp with time zone not null default now(),
updated_at timestamp with time zone not null default now(),
graph_node_id uuid,
pinned_at timestamp with time zone,
last_activity_at timestamp with time zone default now(),
image_url text,
is_featured boolean not null default false,
convergence_slug text,
is_answer boolean default false,
reaction_boosts jsonb not null default '{}'::jsonb,
media jsonb not null default '[]'::jsonb,
edited_at timestamp with time zone,
deleted_at timestamp with time zone,
deleted_by uuid,
thread_hidden_at timestamp with time zone,
thread_bumped_at timestamp with time zone);
create table public.research_objects(
id uuid not null default gen_random_uuid(),
created_at timestamp with time zone not null default now(),
kind text not null,
statement text not null,
terms text[] default '{}'::text[],
value integer,
relates text[] default '{}'::text[],
source text,
source_ref text,
contributor text,
confidence integer,
engine_verified boolean,
engine_detail jsonb,
evidence text,
status text not null default 'candidate'::text,
promoted_node_id uuid,
parent_id uuid,
meta jsonb default '{}'::jsonb,
owner_person_id uuid,
privacy_scope text not null default 'private'::text,
private_reason text);
create table public.word_review_queue(
id uuid not null default gen_random_uuid(),
original_text text not null,
extracted text not null,
reason text,
kind text,
word_count integer not null default 0,
flags jsonb not null default '{}'::jsonb,
quality_score integer,
confidence integer,
entity_word_id uuid,
will_create boolean not null default false,
similar_words jsonb not null default '[]'::jsonb,
hits integer not null default 1,
source text,
status text not null default 'pending'::text,
decided_by text,
decided_at timestamp with time zone,
created_at timestamp with time zone not null default now(),
updated_at timestamp with time zone not null default now(),
submitted_by uuid);
CREATE OR REPLACE FUNCTION public._gem(s text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select coalesce(sum(case c
    when 'א' then 1 when 'ב' then 2 when 'ג' then 3 when 'ד' then 4 when 'ה' then 5
    when 'ו' then 6 when 'ז' then 7 when 'ח' then 8 when 'ט' then 9 when 'י' then 10
    when 'כ' then 20 when 'ך' then 20 when 'ל' then 30 when 'מ' then 40 when 'ם' then 40
    when 'נ' then 50 when 'ן' then 50 when 'ס' then 60 when 'ע' then 70 when 'פ' then 80
    when 'ף' then 80 when 'צ' then 90 when 'ץ' then 90 when 'ק' then 100 when 'ר' then 200
    when 'ש' then 300 when 'ת' then 400 else 0 end), 0)::int
  from regexp_split_to_table(s, '') as c;
$function$;
CREATE OR REPLACE FUNCTION public._gem_sofit(s text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select coalesce(sum(case c
    when 'א' then 1 when 'ב' then 2 when 'ג' then 3 when 'ד' then 4 when 'ה' then 5
    when 'ו' then 6 when 'ז' then 7 when 'ח' then 8 when 'ט' then 9 when 'י' then 10
    when 'כ' then 20 when 'ך' then 500 when 'ל' then 30 when 'מ' then 40 when 'ם' then 600
    when 'נ' then 50 when 'ן' then 700 when 'ס' then 60 when 'ע' then 70 when 'פ' then 80
    when 'ף' then 800 when 'צ' then 90 when 'ץ' then 900 when 'ק' then 100 when 'ר' then 200
    when 'ש' then 300 when 'ת' then 400 else 0 end), 0)::int
  from regexp_split_to_table(s, '') as c;
$function$;
CREATE OR REPLACE FUNCTION public._word_is_spam(v text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select
    v ~* '(https?://|www\.|\.co\.il|\.com|\.net|@)'          -- URL / מייל
    or v ~ '[0-9]'                                            -- כל ספרה = תא-אקסל עם מספרים = זבל
    or coalesce(array_length(regexp_split_to_array(btrim(v), '\s+'), 1), 1) > 6;  -- משפט שלם
$function$;
CREATE OR REPLACE FUNCTION public.admin_add_word(p_phrase text, p_vals jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_admin boolean; v_phrase text := btrim(p_phrase); v_gate jsonb; v_action text;
begin
  select (role = 'admin') into v_admin from users where id = auth.uid();
  if not coalesce(v_admin, false) then return 'denied'; end if;
  if v_phrase = '' then return 'empty'; end if;
  v_gate := fn_corpus_admission_gate(v_phrase, 'admin_curated', null, null, null);
  v_action := v_gate->>'action';
  if v_action = 'existing' then return 'exists'; end if;
  insert into gematria_words
    (phrase, ragil, misratar, miluy, kadmi, gadol, siduri, atbash, albam, ribua, ribua_gadol, hakpala, hakpala_gadol, miluy_demiluy, is_verified, is_published, source, category, created_by)
  values
    (v_phrase,
     coalesce((p_vals->>'ragil')::int, ragil_calc(v_phrase)),
     (p_vals->>'misratar')::int, (p_vals->>'miluy')::int, (p_vals->>'kadmi')::int, (p_vals->>'gadol')::int,
     (p_vals->>'siduri')::int, (p_vals->>'atbash')::int, (p_vals->>'albam')::int, (p_vals->>'ribua')::int,
     (p_vals->>'ribua_gadol')::int, (p_vals->>'hakpala')::int, (p_vals->>'hakpala_gadol')::int, (p_vals->>'miluy_demiluy')::int,
     true, true, 'admin_curated', 'מהחיפושים', auth.uid());
  return case when v_action = 'review' then 'added_possible_variant' else 'added' end;
end; $function$;
CREATE OR REPLACE FUNCTION public.admin_promote_contrib_card(p_slug text, p_card_key text, p_phrases text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_added int := 0; v_skipped int := 0; ph text; v_gate jsonb;
begin
  if not exists(select 1 from users where id = auth.uid() and role = 'admin') then
    return jsonb_build_object('ok', false, 'error', 'forbidden');
  end if;

  foreach ph in array coalesce(p_phrases, array[]::text[]) loop
    ph := btrim(ph);
    continue when ph = '' or ph !~ '[א-ת]' or char_length(ph) > 60;
    v_gate := fn_corpus_admission_gate(ph, 'contributor:'||p_slug, null, p_slug, null);
    if v_gate->>'action' = 'existing' then
      v_skipped := v_skipped + 1;
    else
      insert into gematria_words(phrase, ragil, misratar, gadol, siduri, miluy, kadmi, atbash, albam, ribua,
                                 miluy_demiluy, ribua_gadol, kadmi_gadol, hakpala, hakpala_gadol,
                                 all_values, source, category, notes, is_verified, is_published, created_by)
      values (ph, fn_ragil(ph), fn_misratar(ph), fn_gadol(ph), fn_siduri(ph), fn_miluy(ph), fn_kadmi(ph),
              fn_atbash(ph), fn_albam(ph), fn_ribua(ph),
              miluy_demiluy_calc(ph), ribua_gadol_calc(ph), kadmi_gadol_calc(ph), hakpala_calc(ph), hakpala_gadol_calc(ph),
              (select array_agg(distinct v order by v) from unnest(array[
                 fn_ragil(ph)::bigint, fn_misratar(ph)::bigint, fn_gadol(ph)::bigint, fn_siduri(ph)::bigint,
                 fn_miluy(ph)::bigint, fn_kadmi(ph)::bigint, fn_atbash(ph)::bigint, fn_albam(ph)::bigint,
                 fn_ribua(ph)::bigint, miluy_demiluy_calc(ph)::bigint, ribua_gadol_calc(ph)::bigint, kadmi_gadol_calc(ph)::bigint]) v where v is not null),
              'contributor:'||p_slug, 'מאגר_ערכים', 'אושר מדף-החוקר '||p_slug||' ע"י אדמין', true, true, auth.uid());
      v_added := v_added + 1;
    end if;
  end loop;

  update contributors set
    media = (select jsonb_agg(case when (e->>'f' = p_card_key or e->>'msg_id' = p_card_key)
              then e || jsonb_build_object('status','approved','approved_at', now()::text)
              else e end)
             from jsonb_array_elements(media) e),
    updated_at = now()
  where slug = p_slug;

  return jsonb_build_object('ok', true, 'added', v_added, 'skipped_existing', v_skipped);
end $function$;
CREATE OR REPLACE FUNCTION public.aiq_bekar_calc(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  -- Q3: the transformed text is scored through the CANONICAL ordinary gematria engine
  -- (fn_ragil) — never a separate hand-built numeric table. Verified fixture:
  -- aiq_bekar_calc('שלום') = 369 (ג=3+ש=300+ס=60+ו=6).
  SELECT fn_ragil(public.aiq_bekar_transform(p));
$function$;
CREATE OR REPLACE FUNCTION public.aiq_bekar_transform(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  -- Character-by-character substitution across the WHOLE phrase; spaces/punctuation/
  -- niqqud/non-Hebrew characters pass through untouched (translate() leaves unmapped
  -- characters as-is) — word boundaries are irrelevant to this transform (Q4).
  SELECT translate(p,
    'איקבכרגלשדמתהנךוסםזעןחפףטצץ',
    'יקאכרבלשגמתדנךהסםוענזפףחצץט'
  );
$function$;
CREATE OR REPLACE FUNCTION public.albam_calc(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select gem_sum(t, '{"א":30,"ב":40,"ג":50,"ד":60,"ה":70,"ו":80,"ז":90,"ח":100,"ט":200,"י":300,"כ":400,"ך":400,"ל":1,"מ":2,"ם":2,"נ":3,"ן":3,"ס":4,"ע":5,"פ":6,"ף":6,"צ":7,"ץ":7,"ק":8,"ר":9,"ש":10,"ת":20}'::jsonb);
$function$;
CREATE OR REPLACE FUNCTION public.atbash_calc(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select gem_sum(t, '{"א":400,"ב":300,"ג":200,"ד":100,"ה":90,"ו":80,"ז":70,"ח":60,"ט":50,"י":40,"כ":30,"ך":30,"ל":20,"מ":10,"ם":10,"נ":9,"ן":9,"ס":8,"ע":7,"פ":6,"ף":6,"צ":5,"ץ":5,"ק":4,"ר":3,"ש":2,"ת":1}'::jsonb);
$function$;
CREATE OR REPLACE FUNCTION public.find_similar_words(p_phrase text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  with c as (select btrim(p_phrase) ph),
  norm as (select ph, translate(replace(ph,' ',''), 'ךםןףץ', 'כמנפצ') n,
                  translate(translate(replace(ph,' ',''), 'ךםןףץ','כמנפצ'), 'אוי','') skel from c)
  select coalesce(jsonb_agg(distinct jsonb_build_object('phrase', g.phrase, 'ragil', g.ragil, 'why', g.why)), '[]')
  from norm, lateral (
    select gw.phrase, gw.ragil,
      case
        when gw.phrase = norm.ph then 'זהה'
        when translate(replace(gw.phrase,' ',''),'ךםןףץ','כמנפצ') = norm.n then 'אות-סופית/כתיב'
        when translate(translate(replace(gw.phrase,' ',''),'ךםןףץ','כמנפצ'),'אוי','') = norm.skel and length(norm.skel) >= 3 then 'שורש/כתיב'
        when gw.phrase like norm.ph || '%' or norm.ph like gw.phrase || '%' then 'הטיה/קידומת'
        else null end as why
    from gematria_words gw
    where gw.phrase = norm.ph
       or translate(replace(gw.phrase,' ',''),'ךםןףץ','כמנפצ') = norm.n
       or (translate(translate(replace(gw.phrase,' ',''),'ךםןףץ','כמנפצ'),'אוי','') = norm.skel and length(norm.skel) >= 3)
       or gw.phrase like norm.ph || '%'
       or norm.ph like gw.phrase || '%'
    limit 10
  ) g
  where g.why is not null;
$function$;
CREATE OR REPLACE FUNCTION public.fn_albam(phrase text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT COALESCE(SUM(fn_albam_letter(ch)),0)::int
  FROM regexp_split_to_table(phrase, '') AS ch
  WHERE fn_albam_letter(ch) > 0;
$function$;
CREATE OR REPLACE FUNCTION public.fn_albam_letter(c text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE c
    WHEN 'א' THEN 30 WHEN 'ב' THEN 40 WHEN 'ג' THEN 50 WHEN 'ד' THEN 60
    WHEN 'ה' THEN 70 WHEN 'ו' THEN 80 WHEN 'ז' THEN 90 WHEN 'ח' THEN 100
    WHEN 'ט' THEN 200 WHEN 'י' THEN 300 WHEN 'כ' THEN 400 WHEN 'ך' THEN 400
    WHEN 'ל' THEN 1 WHEN 'מ' THEN 2 WHEN 'ם' THEN 2 WHEN 'נ' THEN 3 WHEN 'ן' THEN 3
    WHEN 'ס' THEN 4 WHEN 'ע' THEN 5 WHEN 'פ' THEN 6 WHEN 'ף' THEN 6
    WHEN 'צ' THEN 7 WHEN 'ץ' THEN 7 WHEN 'ק' THEN 8 WHEN 'ר' THEN 9
    WHEN 'ש' THEN 10 WHEN 'ת' THEN 20 ELSE 0 END;
$function$;
CREATE OR REPLACE FUNCTION public.fn_atbach(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select fn_ragil(translate(p, 'אבגדהוזחטיכלמנסעפצקרשתךםןףץ', 'טחזוהדגבאצפעסנמלכיץףןםךתשרק'));
$function$;
CREATE OR REPLACE FUNCTION public.fn_atbach_rabenu_hananel(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select public.fn_ragil(public.fn_atbach_rabenu_hananel_transform(p));
$function$;
CREATE OR REPLACE FUNCTION public.fn_atbach_rabenu_hananel_transform(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select translate(
           translate(coalesce(p, ''), 'ךםןףץ', 'כמנפצ'),
           'אבגדהוזחטיכלמנסעפצקרשת',
           'טחזונדגבאצפעסהמלכיתשרק'
         );
$function$;
CREATE OR REPLACE FUNCTION public.fn_atbash(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT COALESCE(SUM(fn_atbash_letter(ch)),0)::int FROM regexp_split_to_table(p,'') ch;
$function$;
CREATE OR REPLACE FUNCTION public.fn_atbash_letter(c text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE c
    WHEN 'א' THEN 400 WHEN 'ב' THEN 300 WHEN 'ג' THEN 200 WHEN 'ד' THEN 100
    WHEN 'ה' THEN 90 WHEN 'ו' THEN 80 WHEN 'ז' THEN 70 WHEN 'ח' THEN 60
    WHEN 'ט' THEN 50 WHEN 'י' THEN 40 WHEN 'כ' THEN 30 WHEN 'ך' THEN 30
    WHEN 'ל' THEN 20 WHEN 'מ' THEN 10 WHEN 'ם' THEN 10 WHEN 'נ' THEN 9 WHEN 'ן' THEN 9
    WHEN 'ס' THEN 8 WHEN 'ע' THEN 7 WHEN 'פ' THEN 6 WHEN 'ף' THEN 6
    WHEN 'צ' THEN 5 WHEN 'ץ' THEN 5 WHEN 'ק' THEN 4 WHEN 'ר' THEN 3
    WHEN 'ש' THEN 2 WHEN 'ת' THEN 1 ELSE 0 END;
$function$;
CREATE OR REPLACE FUNCTION public.fn_composite_calc(p_composite_key text, p_phrase text)
 RETURNS TABLE(composite_key text, component_methods text[], component_values bigint[], operator text, result numeric, definition_version integer, provenance text)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare
  m public.gematria_methods%rowtype;
  v_values bigint[] := '{}'::bigint[];
  k text; v bigint; v_acc numeric;
begin
  select * into m from public.gematria_methods where method_key = p_composite_key;
  if not found then return; end if;
  if m.category is distinct from 'composite' then return; end if;
  if m.execution_kind is distinct from 'composite_engine' then return; end if;
  -- COMPOSITE LIFECYCLE GATE: the composite's OWN Human-Gate flag. fn_method_is_executable
  -- below validates the COMPONENTS only, so without this a disabled composite still computed.
  if m.active is not true then return; end if;
  if not public.fn_method_is_executable(p_composite_key) then return; end if;

  foreach k in array m.derived_from loop
    v := public.fn_dispatch_method(k, p_phrase);
    if v is null then return; end if;
    v_values := v_values || v;
  end loop;

  if m.operator = 'sum' then
    select sum(x)::numeric into v_acc from unnest(v_values) as t(x);
  elsif m.operator = 'diff' then
    if array_length(v_values, 1) <> 2 then return; end if;
    v_acc := abs(v_values[1] - v_values[2])::numeric;
  else
    return;
  end if;

  return query select
    p_composite_key, m.derived_from, v_values, m.operator, v_acc, m.version,
    format('registry-driven composite engine: gematria_methods(method_key=%s) derived_from=%s operator=%s version=%s dependency_versions=%s; components dispatched via fn_dispatch_method -> %s',
           p_composite_key, m.derived_from::text, m.operator, m.version,
           m.dependency_versions::text, v_values::text);
end;
$function$;
CREATE OR REPLACE FUNCTION public.fn_composition_identity(p_operator text, p_derived_from text[])
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case
    when p_operator is null or p_derived_from is null then null
    -- commutative operators: normalise the component multiset
    when p_operator in ('sum') then
      p_operator || ':' || array_to_string(
        array(select x from unnest(p_derived_from) as t(x) order by x collate "C"), E'\x1f')
    -- non-commutative operators: component ORDER is load-bearing, keep as declared
    else
      p_operator || ':' || array_to_string(p_derived_from, E'\x1f')
  end;
$function$;
CREATE OR REPLACE FUNCTION public.fn_corpus_admission_gate(p_phrase text, p_source text, p_source_ref text DEFAULT NULL::text, p_contributor text DEFAULT NULL::text, p_claimed_value integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_identity jsonb := fn_resolve_word_identity(p_phrase);
  v_class text := v_identity->>'classification';
  v_word_id uuid;
begin
  if v_class = 'MATCH' then
    v_word_id := (v_identity->>'word_id')::uuid;
    if p_source_ref is not null and p_claimed_value is not null then
      insert into research_objects (kind, statement, terms, value, source, source_ref, contributor, confidence, engine_verified, status, meta)
      values ('fact', coalesce(p_phrase,'') || ' — repeated discovery', array[btrim(p_phrase)], p_claimed_value,
        coalesce(p_source,'admission_gate'), p_source_ref, p_contributor, 90, true, 'candidate',
        jsonb_build_object('ext', jsonb_build_object('corpus_admission', jsonb_build_object(
          'matched_word_id', v_word_id, 'match_type', v_identity->>'match_type',
          'original_representation', p_phrase, 'gate', 'fn_corpus_admission_gate'))))
      on conflict (public.fn_research_source_uid(source_ref), public.fn_research_claim_uid(statement))
        where created_at >= timestamptz '2026-08-29 21:00:00+00'
        do nothing;
    end if;
    return jsonb_build_object('action','existing','word_id',v_word_id,'identity',v_identity);
  elsif v_class = 'POSSIBLE_VARIANT' then
    return jsonb_build_object('action','review','identity',v_identity);
  else
    return jsonb_build_object('action','new','identity',v_identity);
  end if;
end $function$;
CREATE OR REPLACE FUNCTION public.fn_dispatch_method(p_method_key text, p_phrase text)
 RETURNS bigint
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
DECLARE
  v_fn text; v_result bigint;
BEGIN
  -- MF-X2: `active` is the Human-Gate lifecycle flag for direct dispatch. A method that
  -- governance has disabled must not execute, and is reported through the SAME existing
  -- NULL signal already used for unknown/unwired methods (see migration header).
  SELECT function INTO v_fn
    FROM public.gematria_methods
   WHERE method_key = p_method_key
     AND active = true
     AND function IS NOT NULL;
  IF v_fn IS NULL THEN RETURN NULL; END IF;
  EXECUTE format('SELECT (%I($1))::bigint', v_fn) INTO v_result USING p_phrase;
  RETURN v_result;
END;
$function$;
CREATE OR REPLACE FUNCTION public.fn_en_full_reduction(p_text text)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select coalesce(sum(((ascii(c) - 97) % 9) + 1), 0)::bigint
  from unnest(string_to_array(lower(coalesce(p_text, '')), null)) as t(c)
  where ascii(c) between 97 and 122;
$function$;
CREATE OR REPLACE FUNCTION public.fn_en_ordinal(p_text text)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select coalesce(sum(ascii(c) - 96), 0)::bigint
  from unnest(string_to_array(lower(coalesce(p_text, '')), null)) as t(c)
  where ascii(c) between 97 and 122;
$function$;
CREATE OR REPLACE FUNCTION public.fn_en_reverse_ordinal(p_text text)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select coalesce(sum(27 - (ascii(c) - 96)), 0)::bigint
  from unnest(string_to_array(lower(coalesce(p_text, '')), null)) as t(c)
  where ascii(c) between 97 and 122;
$function$;
CREATE OR REPLACE FUNCTION public.fn_en_reverse_reduction(p_text text)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select coalesce(sum((((27 - (ascii(c) - 96)) - 1) % 9) + 1), 0)::bigint
  from unnest(string_to_array(lower(coalesce(p_text, '')), null)) as t(c)
  where ascii(c) between 97 and 122;
$function$;
CREATE OR REPLACE FUNCTION public.fn_gadol(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT COALESCE(SUM(fn_gadol_letter(ch)),0)::int FROM regexp_split_to_table(p,'') ch;
$function$;
CREATE OR REPLACE FUNCTION public.fn_gadol_letter(c text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE c
    WHEN 'א' THEN 1 WHEN 'ב' THEN 2 WHEN 'ג' THEN 3 WHEN 'ד' THEN 4 WHEN 'ה' THEN 5
    WHEN 'ו' THEN 6 WHEN 'ז' THEN 7 WHEN 'ח' THEN 8 WHEN 'ט' THEN 9 WHEN 'י' THEN 10
    WHEN 'כ' THEN 20 WHEN 'ל' THEN 30 WHEN 'מ' THEN 40 WHEN 'נ' THEN 50 WHEN 'ס' THEN 60
    WHEN 'ע' THEN 70 WHEN 'פ' THEN 80 WHEN 'צ' THEN 90 WHEN 'ק' THEN 100 WHEN 'ר' THEN 200
    WHEN 'ש' THEN 300 WHEN 'ת' THEN 400
    WHEN 'ך' THEN 500 WHEN 'ם' THEN 600 WHEN 'ן' THEN 700 WHEN 'ף' THEN 800 WHEN 'ץ' THEN 900
    ELSE 0 END;
$function$;
CREATE OR REPLACE FUNCTION public.fn_kadmi(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT COALESCE(SUM(fn_kadmi_letter(ch)),0)::int FROM regexp_split_to_table(p,'') ch;
$function$;
CREATE OR REPLACE FUNCTION public.fn_kadmi_letter(c text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE c
    WHEN 'א' THEN 1 WHEN 'ב' THEN 3 WHEN 'ג' THEN 6 WHEN 'ד' THEN 10 WHEN 'ה' THEN 15
    WHEN 'ו' THEN 21 WHEN 'ז' THEN 28 WHEN 'ח' THEN 36 WHEN 'ט' THEN 45 WHEN 'י' THEN 55
    WHEN 'כ' THEN 75 WHEN 'ך' THEN 75 WHEN 'ל' THEN 105 WHEN 'מ' THEN 145 WHEN 'ם' THEN 145
    WHEN 'נ' THEN 195 WHEN 'ן' THEN 195 WHEN 'ס' THEN 255 WHEN 'ע' THEN 325
    WHEN 'פ' THEN 405 WHEN 'ף' THEN 405 WHEN 'צ' THEN 495 WHEN 'ץ' THEN 495
    WHEN 'ק' THEN 595 WHEN 'ר' THEN 795 WHEN 'ש' THEN 1095 WHEN 'ת' THEN 1495 ELSE 0 END;
$function$;
CREATE OR REPLACE FUNCTION public.fn_letter_val(c text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE c
    WHEN 'א' THEN 1 WHEN 'ב' THEN 2 WHEN 'ג' THEN 3 WHEN 'ד' THEN 4
    WHEN 'ה' THEN 5 WHEN 'ו' THEN 6 WHEN 'ז' THEN 7 WHEN 'ח' THEN 8
    WHEN 'ט' THEN 9 WHEN 'י' THEN 10 WHEN 'כ' THEN 20 WHEN 'ך' THEN 20
    WHEN 'ל' THEN 30 WHEN 'מ' THEN 40 WHEN 'ם' THEN 40 WHEN 'נ' THEN 50
    WHEN 'ן' THEN 50 WHEN 'ס' THEN 60 WHEN 'ע' THEN 70 WHEN 'פ' THEN 80
    WHEN 'ף' THEN 80 WHEN 'צ' THEN 90 WHEN 'ץ' THEN 90 WHEN 'ק' THEN 100
    WHEN 'ר' THEN 200 WHEN 'ש' THEN 300 WHEN 'ת' THEN 400 ELSE 0 END;
$function$;
CREATE OR REPLACE FUNCTION public.fn_method_is_executable(p_method_key text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare m public.gematria_methods%rowtype; bad int;
begin
  select * into m from public.gematria_methods where method_key = p_method_key;
  if not found then return false; end if;

  if m.execution_kind in ('sql_function', 'context_activated') then
    return m."function" is not null and to_regproc('public.' || m."function") is not null;
  end if;

  if m.execution_kind = 'composite_engine' then
    if m.operator is null or m.operator not in ('sum', 'diff') then return false; end if;
    if m.derived_from is null or coalesce(array_length(m.derived_from, 1), 0) < 2 then return false; end if;
    select count(*) into bad
    from unnest(m.derived_from) as c(k)
    left join public.gematria_methods g on g.method_key = c.k
    where g.method_key is null
       or g.category = 'composite'
       or g.active is not true
       or g."function" is null
       or to_regproc('public.' || g."function") is null;
    return bad = 0;
  end if;

  return false;
end;
$function$;
CREATE OR REPLACE FUNCTION public.fn_method_value(p_method_key text, p_phrase text)
 RETURNS bigint
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare v_kind text; v bigint;
begin
  select execution_kind into v_kind from public.gematria_methods where method_key = p_method_key;
  if v_kind is null then return null; end if;
  if v_kind in ('sql_function', 'context_activated') then
    return public.fn_dispatch_method(p_method_key, p_phrase);
  elsif v_kind = 'composite_engine' then
    select c.result::bigint into v from public.fn_composite_calc(p_method_key, p_phrase) c;
    return v;
  end if;
  return null;
end;
$function$;
CREATE OR REPLACE FUNCTION public.fn_mikum_haot(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select coalesce(sum(fn_mikum_haot_letter(ch)),0)::int from regexp_split_to_table(p,'') ch;
$function$;
CREATE OR REPLACE FUNCTION public.fn_mikum_haot_letter(c text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case c
    when 'א' then 1 when 'ב' then 2 when 'ג' then 3 when 'ד' then 4 when 'ה' then 5
    when 'ו' then 6 when 'ז' then 7 when 'ח' then 8 when 'ט' then 9 when 'י' then 10
    when 'כ' then 11 when 'ל' then 12 when 'מ' then 13 when 'נ' then 14 when 'ס' then 15
    when 'ע' then 16 when 'פ' then 17 when 'צ' then 18 when 'ק' then 19 when 'ר' then 20
    when 'ש' then 21 when 'ת' then 22
    when 'ך' then 23 when 'ם' then 24 when 'ן' then 25 when 'ף' then 26 when 'ץ' then 27
    else 0 end;
$function$;
CREATE OR REPLACE FUNCTION public.fn_miluy(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT COALESCE(SUM(fn_miluy_letter(ch)),0)::int FROM regexp_split_to_table(p,'') ch
  WHERE fn_miluy_letter(ch) > 0;
$function$;
CREATE OR REPLACE FUNCTION public.fn_miluy_gadol(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select coalesce(sum(fn_miluy_gadol_letter(ch)),0)::int from regexp_split_to_table(p,'') ch where fn_miluy_gadol_letter(ch) > 0;
$function$;
CREATE OR REPLACE FUNCTION public.fn_miluy_gadol_letter(c text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case c
    when 'א' then 831 when 'ב' then 412 when 'ג' then 83 when 'ד' then 434
    when 'ה' then 15 when 'ו' then 22 when 'ז' then 717 when 'ח' then 418
    when 'ט' then 419 when 'י' then 20 when 'כ' then 820 when 'ך' then 820
    when 'ל' then 74 when 'מ' then 640 when 'ם' then 640 when 'נ' then 756 when 'ן' then 756
    when 'ס' then 600 when 'ע' then 780 when 'פ' then 81 when 'ף' then 81
    when 'צ' then 104 when 'ץ' then 104 when 'ק' then 906 when 'ר' then 510
    when 'ש' then 1010 when 'ת' then 416 else 0 end;
$function$;
CREATE OR REPLACE FUNCTION public.fn_miluy_letter(c text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE c
    WHEN 'א' THEN 111 WHEN 'ב' THEN 412 WHEN 'ג' THEN 83 WHEN 'ד' THEN 434
    WHEN 'ה' THEN 15 WHEN 'ו' THEN 22 WHEN 'ז' THEN 67 WHEN 'ח' THEN 418
    WHEN 'ט' THEN 419 WHEN 'י' THEN 20 WHEN 'כ' THEN 100 WHEN 'ך' THEN 100
    WHEN 'ל' THEN 74 WHEN 'מ' THEN 80 WHEN 'ם' THEN 80 WHEN 'נ' THEN 106 WHEN 'ן' THEN 106
    WHEN 'ס' THEN 120 WHEN 'ע' THEN 130 WHEN 'פ' THEN 81 WHEN 'ף' THEN 81
    WHEN 'צ' THEN 104 WHEN 'ץ' THEN 104 WHEN 'ק' THEN 186 WHEN 'ר' THEN 510
    WHEN 'ש' THEN 360 WHEN 'ת' THEN 416 ELSE 0 END;
$function$;
CREATE OR REPLACE FUNCTION public.fn_misratar(phrase text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT COALESCE(SUM(fn_misratar_word(w)),0)::int
  FROM regexp_split_to_table(trim(phrase), '\s+') AS w;
$function$;
CREATE OR REPLACE FUNCTION public.fn_misratar_word(w text)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
DECLARE
  vals int[];
  s int := 0;
  i int;
BEGIN
  SELECT array_agg(fn_letter_val(ch)) INTO vals
  FROM regexp_split_to_table(w, '') AS ch
  WHERE fn_letter_val(ch) > 0;
  IF vals IS NULL OR array_length(vals,1) < 2 THEN RETURN 0; END IF;
  FOR i IN 1..array_length(vals,1)-1 LOOP
    s := s + abs(vals[i] - vals[i+1]);
  END LOOP;
  RETURN s;
END;
$function$;
CREATE OR REPLACE FUNCTION public.fn_normalize_for_calc(input text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT trim(regexp_replace(
    regexp_replace(
      regexp_replace(
        regexp_replace(coalesce(input,''), '[֑-ׇ]', '', 'g'),      -- niqqud + teamim
      '[׳״‘’“”"'']', '', 'g'),                                       -- geresh/gershayim/quotes (ascii+unicode)
    '[,.;:()?!]', ' ', 'g'),                                          -- punctuation -> space (preserves word boundaries)
  '\s+', ' ', 'g'));
$function$;
CREATE OR REPLACE FUNCTION public.fn_otiot_after(p text)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select coalesce(sum(case ch
    when 'א' then 2 when 'ב' then 3 when 'ג' then 4 when 'ד' then 5 when 'ה' then 6
    when 'ו' then 7 when 'ז' then 8 when 'ח' then 9 when 'ט' then 10 when 'י' then 20
    when 'כ' then 30 when 'ך' then 30 when 'ל' then 40 when 'מ' then 50 when 'ם' then 50
    when 'נ' then 60 when 'ן' then 60 when 'ס' then 70 when 'ע' then 80 when 'פ' then 90
    when 'ף' then 90 when 'צ' then 100 when 'ץ' then 100 when 'ק' then 200 when 'ר' then 300
    when 'ש' then 400 when 'ת' then 1 else 0 end),0)::bigint
  from unnest(regexp_split_to_array(coalesce(p,''), '')) ch;
$function$;
CREATE OR REPLACE FUNCTION public.fn_otiot_before(p text)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select coalesce(sum(case ch
    when 'א' then 400 when 'ב' then 1 when 'ג' then 2 when 'ד' then 3 when 'ה' then 4
    when 'ו' then 5 when 'ז' then 6 when 'ח' then 7 when 'ט' then 8 when 'י' then 9
    when 'כ' then 10 when 'ך' then 10 when 'ל' then 20 when 'מ' then 30 when 'ם' then 30
    when 'נ' then 40 when 'ן' then 40 when 'ס' then 50 when 'ע' then 60 when 'פ' then 70
    when 'ף' then 70 when 'צ' then 80 when 'ץ' then 80 when 'ק' then 90 when 'ר' then 100
    when 'ש' then 200 when 'ת' then 300 else 0 end),0)::bigint
  from unnest(regexp_split_to_array(coalesce(p,''), '')) ch;
$function$;
CREATE OR REPLACE FUNCTION public.fn_rabbati(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  -- Explicit-method only: an ordinary Hebrew letter is never auto-promoted to Rabbati.
  -- When this method is selected for a source-marked/declared large letter, its normal value is ×1000.
  select (public.fn_ragil(p) * 1000)::integer;
$function$;
CREATE OR REPLACE FUNCTION public.fn_ragil(phrase text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT COALESCE(SUM(fn_letter_val(ch)),0)::int
  FROM regexp_split_to_table(phrase, '') AS ch;
$function$;
CREATE OR REPLACE FUNCTION public.fn_research_claim_uid(p_statement text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'public'
AS $function$
  select regexp_replace(
           translate(lower(coalesce(p_statement, '')),
                     '־–—‒‑"''״׳`‚„“”‘’',
                     '-----'),
           '\s+', '', 'g');
$function$;
CREATE OR REPLACE FUNCTION public.fn_research_source_uid(p_source_ref text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE PARALLEL SAFE
 SET search_path TO 'public'
AS $function$
  select lower(btrim(regexp_replace(coalesce(p_source_ref, ''), '#(batch|a)[0-9]+$', '')));
$function$;
CREATE OR REPLACE FUNCTION public.fn_resolve_word_identity(p_phrase text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_id uuid; v_phrase text;
  v_norm text := fn_normalize_for_calc(p_phrase);
  v_similar jsonb;
  v_min_len numeric := greatest(2, length(v_norm)::numeric * 0.5);
begin
  select id, phrase into v_id, v_phrase from gematria_words where phrase = btrim(p_phrase) limit 1;
  if v_id is not null then
    return jsonb_build_object('classification','MATCH','match_type','EXACT_MATCH','word_id',v_id,'phrase',v_phrase);
  end if;

  select id, phrase into v_id, v_phrase from gematria_words where fn_normalize_for_calc(phrase) = v_norm limit 1;
  if v_id is not null then
    return jsonb_build_object('classification','MATCH','match_type','SAFE_NORMALIZED_MATCH','word_id',v_id,'phrase',v_phrase,'input_normalized',v_norm);
  end if;

  select coalesce(jsonb_agg(c), '[]'::jsonb) into v_similar
  from jsonb_array_elements(find_similar_words(p_phrase)) c
  where length(c->>'phrase') >= v_min_len;

  if jsonb_array_length(v_similar) > 0 then
    return jsonb_build_object('classification','POSSIBLE_VARIANT','candidates',v_similar,'human_gate_required',true);
  end if;

  return jsonb_build_object('classification','NEW','phrase',btrim(p_phrase));
end $function$;
CREATE OR REPLACE FUNCTION public.fn_ribua(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT COALESCE(SUM(fn_ribua_word(w)),0)::int FROM regexp_split_to_table(trim(p),'\s+') w;
$function$;
CREATE OR REPLACE FUNCTION public.fn_ribua_word(w text)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
DECLARE
  letters text[];
  s int := 0;
  i int;
  prefix_sum int := 0;
BEGIN
  SELECT array_agg(ch) INTO letters
  FROM regexp_split_to_table(w,'') ch WHERE fn_letter_val(ch) > 0;
  IF letters IS NULL THEN RETURN 0; END IF;
  FOR i IN 1..array_length(letters,1) LOOP
    prefix_sum := prefix_sum + fn_letter_val(letters[i]);
    s := s + prefix_sum;
  END LOOP;
  RETURN s;
END;
$function$;
CREATE OR REPLACE FUNCTION public.fn_siduri(p text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT COALESCE(SUM(fn_siduri_letter(ch)),0)::int FROM regexp_split_to_table(p,'') ch;
$function$;
CREATE OR REPLACE FUNCTION public.fn_siduri_letter(c text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT CASE c
    WHEN 'א' THEN 1 WHEN 'ב' THEN 2 WHEN 'ג' THEN 3 WHEN 'ד' THEN 4 WHEN 'ה' THEN 5
    WHEN 'ו' THEN 6 WHEN 'ז' THEN 7 WHEN 'ח' THEN 8 WHEN 'ט' THEN 9 WHEN 'י' THEN 10
    WHEN 'כ' THEN 11 WHEN 'ך' THEN 11 WHEN 'ל' THEN 12 WHEN 'מ' THEN 13 WHEN 'ם' THEN 13
    WHEN 'נ' THEN 14 WHEN 'ן' THEN 14 WHEN 'ס' THEN 15 WHEN 'ע' THEN 16
    WHEN 'פ' THEN 17 WHEN 'ף' THEN 17 WHEN 'צ' THEN 18 WHEN 'ץ' THEN 18
    WHEN 'ק' THEN 19 WHEN 'ר' THEN 20 WHEN 'ש' THEN 21 WHEN 'ת' THEN 22 ELSE 0 END;
$function$;
CREATE OR REPLACE FUNCTION public.fn_verify_gematria_word_engine(p_word_id uuid)
 RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
declare v public.gematria_words%rowtype; v_ok boolean;
begin
  select * into v from public.gematria_words where id = p_word_id;
  if not found then return false; end if;
  v_ok := v.phrase ~ '^[א-ת]+( [א-ת]+)*$' and v.ragil is not null and not exists (select 1 from public.gematria_integrity gi where gi.id = p_word_id);
  update public.gematria_words set is_verified = v_ok where id = p_word_id; return v_ok;
end; $function$;
CREATE OR REPLACE FUNCTION public.gadol_calc(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select gem_sum(t, '{"א":1,"ב":2,"ג":3,"ד":4,"ה":5,"ו":6,"ז":7,"ח":8,"ט":9,"י":10,"כ":20,"ך":500,"ל":30,"מ":40,"ם":600,"נ":50,"ן":700,"ס":60,"ע":70,"פ":80,"ף":800,"צ":90,"ץ":900,"ק":100,"ר":200,"ש":300,"ת":400}'::jsonb);
$function$;
CREATE OR REPLACE FUNCTION public.gem_sum(input text, map jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
declare
  gem jsonb := '{"א":1,"ב":2,"ג":3,"ד":4,"ה":5,"ו":6,"ז":7,"ח":8,"ט":9,"י":10,"כ":20,"ך":20,"ל":30,"מ":40,"ם":40,"נ":50,"ן":50,"ס":60,"ע":70,"פ":80,"ף":80,"צ":90,"ץ":90,"ק":100,"ר":200,"ש":300,"ת":400}'::jsonb;
  total int := 0; ch text; i int;
begin
  if input is null then return 0; end if;
  for i in 1..char_length(input) loop
    ch := substr(input, i, 1);
    if gem ? ch then total := total + (map->>ch)::int; end if;
  end loop;
  return total;
end;
$function$;
CREATE OR REPLACE FUNCTION public.gematria_public_word_eligible(p_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
 select exists(select 1 from public.gematria_words g where g.id=p_id
   and g.is_verified is true and g.is_published is true
   and coalesce(g.is_encrypted,false)=false and coalesce(g.visibility_tier,0)>=0
   and not exists(select 1 from public.gematria_blocklist b where position(b.pattern in g.phrase)>0))
$function$;
CREATE OR REPLACE FUNCTION public.gematria_word_method_value_v1(p_word_id uuid, p_method text DEFAULT NULL::text)
 RETURNS TABLE(method_key text, value bigint, label text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
WITH g AS (
  SELECT w.* FROM public.gematria_words w
  WHERE w.id = p_word_id AND (w.is_encrypted = false OR w.is_encrypted IS NULL) AND w.is_verified AND w.is_published AND public.gematria_public_word_eligible(w.id)
),
req AS (
  SELECT coalesce(nullif(btrim(p_method), ''), nullif(btrim((SELECT other_method FROM g)), ''), 'רגיל') AS k, (nullif(btrim(p_method), '') IS NOT NULL) AS explicit
), m AS (
  SELECT gm.method_key, gm.db_column, gm.display_label FROM public.gematria_methods gm, req
  WHERE gm.method_key = req.k AND gm.active AND gm.in_engine AND gm.db_column IS NOT NULL
), fb AS (
  SELECT gm.method_key, gm.db_column, gm.display_label FROM public.gematria_methods gm, req WHERE NOT req.explicit AND NOT EXISTS (SELECT 1 FROM m) AND gm.method_key = 'רגיל'
), pick AS (SELECT * FROM m UNION ALL SELECT * FROM fb)
SELECT pick.method_key, (to_jsonb(g) ->> pick.db_column)::bigint, pick.display_label FROM g, pick WHERE (to_jsonb(g) ->> pick.db_column) IS NOT NULL;
$function$;
CREATE OR REPLACE FUNCTION public.gw_enforce_engine()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
declare
  v_calc text;
begin
  v_calc := fn_normalize_for_calc(NEW.phrase);

  if v_calc ~ '^[א-ת]+( [א-ת]+)*$' then
    NEW.ragil         := ragil_calc(v_calc);
    NEW.misratar      := mistater_calc(v_calc);
    NEW.miluy         := miluy_calc(v_calc);
    NEW.kadmi         := kadmi_calc(v_calc);
    NEW.gadol         := gadol_calc(v_calc);
    NEW.siduri        := siduri_calc(v_calc);
    NEW.atbash        := atbash_calc(v_calc);
    NEW.albam         := albam_calc(v_calc);
    NEW.miluy_demiluy := miluy_demiluy_calc(v_calc);
    NEW.kadmi_gadol   := kadmi_gadol_calc(v_calc);
    NEW.ribua         := ribua_calc(v_calc);
    NEW.ribua_gadol   := ribua_gadol_calc(v_calc);
    NEW.hakpala       := hakpala_calc(v_calc);
    NEW.hakpala_gadol := hakpala_gadol_calc(v_calc);
  end if;

  NEW.all_values := (
    select array_agg(distinct v order by v)
    from unnest(array[NEW.ragil, NEW.misratar, NEW.gadol, NEW.siduri, NEW.miluy, NEW.kadmi,
                       NEW.atbash, NEW.albam, NEW.ribua, NEW.kadmi_gadol, NEW.miluy_demiluy,
                       NEW.ribua_gadol, NEW.hakpala, NEW.hakpala_gadol]) v
    where v is not null
  );

  return NEW;
end; $function$;
CREATE OR REPLACE FUNCTION public.hakpala_calc(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select coalesce(sum(_gem(ch) * _gem(ch)), 0)::int
  from regexp_split_to_table(coalesce(t, ''), '') as ch
  where _gem(ch) > 0;
$function$;
CREATE OR REPLACE FUNCTION public.hakpala_gadol_calc(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select coalesce(sum(_gem_sofit(ch) * _gem_sofit(ch)), 0)::int
  from regexp_split_to_table(coalesce(t, ''), '') as ch
  where _gem_sofit(ch) > 0;
$function$;
CREATE OR REPLACE FUNCTION public.kadmi_calc(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select gem_sum(t, '{"א":1,"ב":3,"ג":6,"ד":10,"ה":15,"ו":21,"ז":28,"ח":36,"ט":45,"י":55,"כ":75,"ך":75,"ל":105,"מ":145,"ם":145,"נ":195,"ן":195,"ס":255,"ע":325,"פ":405,"ף":405,"צ":495,"ץ":495,"ק":595,"ר":795,"ש":1095,"ת":1495}'::jsonb);
$function$;
CREATE OR REPLACE FUNCTION public.kadmi_gadol_calc(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select gem_sum(t, '{"א":1,"ב":3,"ג":6,"ד":10,"ה":15,"ו":21,"ז":28,"ח":36,"ט":45,"י":55,"כ":75,"ך":1995,"ל":105,"מ":145,"ם":2595,"נ":195,"ן":3295,"ס":255,"ע":325,"פ":405,"ף":4095,"צ":495,"ץ":4995,"ק":595,"ר":795,"ש":1095,"ת":1495}'::jsonb);
$function$;
CREATE OR REPLACE FUNCTION public.miluy_calc(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select gem_sum(t, '{"א":111,"ב":412,"ג":83,"ד":434,"ה":15,"ו":22,"ז":67,"ח":418,"ט":419,"י":20,"כ":100,"ך":100,"ל":74,"מ":80,"ם":80,"נ":106,"ן":106,"ס":120,"ע":130,"פ":81,"ף":81,"צ":104,"ץ":104,"ק":186,"ר":510,"ש":360,"ת":416}'::jsonb);
$function$;
CREATE OR REPLACE FUNCTION public.miluy_demiluy_calc(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select gem_sum(t, '{"א":266,"ב":848,"ג":257,"ד":924,"ה":35,"ו":64,"ז":193,"ח":854,"ט":855,"י":476,"כ":181,"ך":181,"ל":588,"מ":160,"ם":160,"נ":234,"ן":234,"ס":300,"ע":256,"פ":192,"ף":192,"צ":558,"ץ":558,"ק":289,"ר":890,"ש":486,"ת":458}'::jsonb);
$function$;
CREATE OR REPLACE FUNCTION public.miluy_demiluy_gadol_calc(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select gem_sum(t, '{"א":986,"ב":848,"ג":817,"ד":924,"ה":35,"ו":64,"ז":1493,"ח":854,"ט":855,"י":476,"כ":901,"ך":901,"ל":1148,"מ":1280,"ם":1280,"נ":1534,"ן":1534,"ס":2060,"ע":1556,"פ":912,"ף":912,"צ":558,"ץ":558,"ק":1009,"ר":1540,"ש":1786,"ת":458}'::jsonb);
$function$;
CREATE OR REPLACE FUNCTION public.mistater_calc(input text)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
declare
  gem jsonb := '{"א":1,"ב":2,"ג":3,"ד":4,"ה":5,"ו":6,"ז":7,"ח":8,"ט":9,"י":10,"כ":20,"ך":20,"ל":30,"מ":40,"ם":40,"נ":50,"ן":50,"ס":60,"ע":70,"פ":80,"ף":80,"צ":90,"ץ":90,"ק":100,"ר":200,"ש":300,"ת":400}'::jsonb;
  word text;
  total int := 0;
  letters int[];
  ch text;
  i int;
begin
  if input is null then return 0; end if;
  for word in select regexp_split_to_table(input, '\s+') loop
    letters := array[]::int[];
    for i in 1..char_length(word) loop
      ch := substr(word, i, 1);
      if gem ? ch then
        letters := letters || (gem->>ch)::int;
      end if;
    end loop;
    if array_length(letters, 1) is not null then
      for i in 1..(array_length(letters, 1) - 1) loop
        total := total + abs(letters[i] - letters[i + 1]);
      end loop;
    end if;
  end loop;
  return total;
end;
$function$;
CREATE OR REPLACE FUNCTION public.mistater_gadol_calc(input text)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
declare
  g jsonb := '{"א":1,"ב":2,"ג":3,"ד":4,"ה":5,"ו":6,"ז":7,"ח":8,"ט":9,"י":10,"כ":20,"ך":500,"ל":30,"מ":40,"ם":600,"נ":50,"ן":700,"ס":60,"ע":70,"פ":80,"ף":800,"צ":90,"ץ":900,"ק":100,"ר":200,"ש":300,"ת":400}'::jsonb;
  total int := 0; w text; ch text; prev int; cur int; i int; have_prev boolean;
begin
  if input is null then return 0; end if;
  foreach w in array regexp_split_to_array(input, '\s+') loop
    have_prev := false;
    for i in 1..coalesce(char_length(w),0) loop
      ch := substr(w, i, 1);
      if g ? ch then
        cur := (g->>ch)::int;
        if have_prev then total := total + abs(cur - prev); end if;
        prev := cur; have_prev := true;
      end if;
    end loop;
  end loop;
  return total;
end; $function$;
CREATE OR REPLACE FUNCTION public.promote_finding_to_dict(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_claim text; v_author text; v_vals int[]; v_seg text; v_phrase text; v_rag int;
  v_added text[] := '{}'; v_dup text[] := '{}'; v_bad text[] := '{}'; v_variant text[] := '{}';
  v_gate jsonb; v_action text;
begin
  if not exists(select 1 from users u where u.id=auth.uid() and u.role='admin') then
    return jsonb_build_object('ok', false, 'error', 'not_authorized');
  end if;
  select gematria_claim->>'claim', author_name into v_claim, v_author
    from research_contributions where id = p_id;
  if v_claim is null or v_claim = '' then return jsonb_build_object('ok', false, 'error', 'no_claim'); end if;
  select array_agg(m[1]::int) into v_vals from regexp_matches(v_claim, '(\d+)', 'g') m;
  v_vals := coalesce(v_vals, '{}');
  for v_seg in select unnest(regexp_split_to_array(v_claim, '[=×xX*+()\[\]{}<>,;./\n–—-]')) loop
    v_phrase := btrim(regexp_replace(v_seg, '[^א-ת ]', '', 'g'));
    v_phrase := btrim(regexp_replace(v_phrase, ' +', ' ', 'g'));
    if v_phrase = '' or char_length(replace(v_phrase, ' ', '')) < 2 then continue; end if;
    if v_phrase !~ '^[א-ת]+( [א-ת]+)*$' then continue; end if;
    v_rag := ragil_calc(v_phrase);
    if not (v_rag = any(v_vals)) then
      if not (v_phrase = any(v_bad)) then v_bad := array_append(v_bad, v_phrase); end if;
      continue;
    end if;
    v_gate := fn_corpus_admission_gate(v_phrase, 'contribution:'||coalesce(nullif(v_author,''),'כתב'), p_id::text, v_author, v_rag);
    v_action := v_gate->>'action';
    if v_action = 'existing' then
      if not (v_phrase = any(v_dup)) then v_dup := array_append(v_dup, v_phrase); end if;
      continue;
    end if;
    if v_action = 'review' then
      if not (v_phrase = any(v_variant)) then v_variant := array_append(v_variant, v_phrase); end if;
    end if;
    insert into gematria_words(phrase, source, category, tags, is_verified, is_published, notes, created_by)
      values(v_phrase, coalesce(nullif(v_author,''), 'כתב'), 'רמזי כתבים',
             array[coalesce(nullif(v_author,''), 'כתב')], true, true, 'קודם מממצא-וואטסאפ (' || p_id || ')', auth.uid());
    v_added := array_append(v_added, v_phrase);
  end loop;
  return jsonb_build_object('ok', true, 'added', v_added, 'in_dict', v_dup, 'unverified', v_bad, 'possible_variant', v_variant, 'author', v_author);
end $function$;
CREATE OR REPLACE FUNCTION public.ragil_calc(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select gem_sum(t, '{"א":1,"ב":2,"ג":3,"ד":4,"ה":5,"ו":6,"ז":7,"ח":8,"ט":9,"י":10,"כ":20,"ך":20,"ל":30,"מ":40,"ם":40,"נ":50,"ן":50,"ס":60,"ע":70,"פ":80,"ף":80,"צ":90,"ץ":90,"ק":100,"ר":200,"ש":300,"ת":400}'::jsonb);
$function$;
CREATE OR REPLACE FUNCTION public.rd_is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'admin');
$function$;
CREATE OR REPLACE FUNCTION public.resolve_word_review(p_id uuid, p_action text, p_edit text DEFAULT NULL::text, p_by text DEFAULT 'admin'::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v record;
  v_phrase text;
  v_add_result text;
  v_word_id uuid;
  v_engine_verified boolean;
  v_actor text;
BEGIN
  if not public.rd_is_admin() then
    raise exception 'admin only';
  end if;
  v_actor := auth.uid()::text;

  SELECT * INTO v FROM public.word_review_queue WHERE id = p_id;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;
  v_phrase := btrim(coalesce(nullif(p_edit,''), v.extracted));

  IF p_action IN ('approve','edit') THEN
    v_add_result := public.wa_add_word(v_phrase, coalesce(v.source,'review'), null);
    IF v_add_result = 'possible_variant_queued' THEN
      UPDATE public.word_review_queue
         SET status='merged', extracted=v_phrase, decided_by=v_actor,
             decided_at=now(), updated_at=now()
       WHERE id=p_id;
      RETURN 'possible_variant_redirected:' || v_phrase;
    END IF;

    SELECT (public.fn_resolve_word_identity(v_phrase)->>'word_id')::uuid INTO v_word_id;
    IF v_word_id IS NOT NULL THEN
      v_engine_verified := public.fn_verify_gematria_word_engine(v_word_id);
      UPDATE public.gematria_words
         SET visibility_reason = 'approved_by_admin', visibility_changed_at = now()
       WHERE id = v_word_id;
    END IF;

    UPDATE public.word_review_queue
       SET status='approved', extracted=v_phrase, decided_by=v_actor,
           decided_at=now(), updated_at=now()
     WHERE id=p_id;

    RETURN 'approved:' || coalesce(v_add_result,'unknown') ||
           CASE WHEN v_word_id IS NOT NULL
                THEN ':engine_verified=' || coalesce(v_engine_verified,false)::text
                ELSE ':engine_verified=false' END;
  ELSIF p_action = 'reject' THEN
    UPDATE public.word_review_queue SET status='rejected', decided_by=v_actor, decided_at=now() WHERE id=p_id;
    RETURN 'rejected';
  ELSIF p_action IN ('block','hide') THEN
    UPDATE public.word_review_queue SET status='blocked', decided_by=v_actor, decided_at=now() WHERE id=p_id;
    RETURN 'blocked';
  ELSIF p_action = 'merge' THEN
    UPDATE public.word_review_queue SET status='merged', decided_by=v_actor, decided_at=now() WHERE id=p_id;
    RETURN 'merged';
  ELSIF p_action = 'delete' THEN
    DELETE FROM public.word_review_queue WHERE id=p_id;
    RETURN 'deleted';
  END IF;
  RETURN 'noop';
END;
$function$;
CREATE OR REPLACE FUNCTION public.ribua_calc(input text)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
declare
  gem jsonb := '{"א":1,"ב":2,"ג":3,"ד":4,"ה":5,"ו":6,"ז":7,"ח":8,"ט":9,"י":10,"כ":20,"ך":20,"ל":30,"מ":40,"ם":40,"נ":50,"ן":50,"ס":60,"ע":70,"פ":80,"ף":80,"צ":90,"ץ":90,"ק":100,"ר":200,"ש":300,"ת":400}'::jsonb;
  word text; total int := 0; run int; ch text; i int;
begin
  if input is null then return 0; end if;
  for word in select regexp_split_to_table(input, '\s+') loop
    run := 0;
    for i in 1..char_length(word) loop
      ch := substr(word, i, 1);
      if gem ? ch then run := run + (gem->>ch)::int; total := total + run; end if;
    end loop;
  end loop;
  return total;
end; $function$;
CREATE OR REPLACE FUNCTION public.ribua_gadol_calc(input text)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
declare
  gem jsonb := '{"א":1,"ב":2,"ג":3,"ד":4,"ה":5,"ו":6,"ז":7,"ח":8,"ט":9,"י":10,"כ":20,"ך":500,"ל":30,"מ":40,"ם":600,"נ":50,"ן":700,"ס":60,"ע":70,"פ":80,"ף":800,"צ":90,"ץ":900,"ק":100,"ר":200,"ש":300,"ת":400}'::jsonb;
  word text; total int := 0; run int; ch text; i int;
begin
  if input is null then return 0; end if;
  for word in select regexp_split_to_table(input, '\s+') loop
    run := 0;
    for i in 1..char_length(word) loop
      ch := substr(word, i, 1);
      if gem ? ch then run := run + (gem->>ch)::int; total := total + run; end if;
    end loop;
  end loop;
  return total;
end; $function$;
CREATE OR REPLACE FUNCTION public.siduri_calc(t text)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select gem_sum(t, '{"א":1,"ב":2,"ג":3,"ד":4,"ה":5,"ו":6,"ז":7,"ח":8,"ט":9,"י":10,"כ":11,"ך":11,"ל":12,"מ":13,"ם":13,"נ":14,"ן":14,"ס":15,"ע":16,"פ":17,"ף":17,"צ":18,"ץ":18,"ק":19,"ר":20,"ש":21,"ת":22}'::jsonb);
$function$;
CREATE OR REPLACE FUNCTION public.stair_triangle_calc(p text)
 RETURNS bigint
 LANGUAGE plpgsql
 IMMUTABLE
AS $function$
DECLARE
  w text; ch text; i int; total bigint := 0;
BEGIN
  FOREACH w IN ARRAY regexp_split_to_array(coalesce(p, ''), '\s+') LOOP
    i := 0;
    FOR ch IN SELECT regexp_split_to_table(regexp_replace(w, '[^א-ת]', '', 'g'), '') LOOP
      i := i + 1;
      total := total + fn_ragil(ch) * i;
    END LOOP;
  END LOOP;
  RETURN total;
END;
$function$;
CREATE OR REPLACE FUNCTION public.triangle_reverse_calc(p text)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
AS $function$
  WITH letters AS (
    SELECT ch, ord
    FROM regexp_split_to_table(regexp_replace(coalesce(p, ''), '[^א-ת]', '', 'g'), '') WITH ORDINALITY AS t(ch, ord)
  ),
  running AS (
    SELECT ord, sum(fn_ragil(ch)) OVER (ORDER BY ord DESC) AS run
    FROM letters
  )
  SELECT coalesce(sum(run), 0)::bigint FROM running;
$function$;
CREATE OR REPLACE FUNCTION public.triangle_word_calc(p text)
 RETURNS bigint
 LANGUAGE sql
 IMMUTABLE
AS $function$
  WITH letters AS (
    SELECT ch, ord
    FROM regexp_split_to_table(regexp_replace(coalesce(p, ''), '[^א-ת]', '', 'g'), '') WITH ORDINALITY AS t(ch, ord)
  ),
  running AS (
    SELECT ord, sum(fn_ragil(ch)) OVER (ORDER BY ord) AS run
    FROM letters
  )
  SELECT coalesce(sum(run), 0)::bigint FROM running;
$function$;
CREATE OR REPLACE FUNCTION public.wa_add_word(p_phrase text, p_source text DEFAULT 'wa-group'::text, p_note text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v text := btrim(coalesce(p_phrase,'')); v_gate jsonb; v_action text;
begin
  if v = '' or v !~ '[א-ת]' then return 'empty'; end if;
  if char_length(v) > 80 then return 'too_long'; end if;
  if _word_is_spam(v) then return 'rejected_spam'; end if;
  if exists (select 1 from gematria_blocklist b where v ilike '%'||b.pattern||'%') then return 'blocked'; end if;

  v_gate := fn_corpus_admission_gate(v, coalesce(p_source,'wa-group'), null, null, null);
  v_action := v_gate->>'action';
  if v_action = 'existing' then return 'exists'; end if;
  if v_action = 'review' then
    insert into word_review_queue (original_text, extracted, reason, kind, word_count, flags, similar_words, source, hits)
    values (v, v, coalesce(p_note,'possible_variant'), 'phrase', 1,
      jsonb_build_object('identity_classification','POSSIBLE_VARIANT'), v_gate->'identity'->'candidates', p_source, 1)
    on conflict (extracted) do update set hits = word_review_queue.hits + 1, updated_at = now();
    return 'possible_variant_queued';
  end if;

  insert into gematria_words
    (phrase, ragil, misratar, miluy, kadmi, gadol, siduri, atbash, albam, ribua, is_verified, source, category, notes, visibility_reason)
  values
    (v, ragil_calc(v), mistater_calc(v), miluy_calc(v), kadmi_calc(v), gadol_calc(v),
     siduri_calc(v), atbash_calc(v), albam_calc(v), ribua_calc(v),
     false, p_source, 'קבוצת וואטסאפ', p_note, 'pending_wa');
  return 'queued';
exception when others then return 'error';
end; $function$;
CREATE OR REPLACE FUNCTION public.wa_word_review(p_id uuid, p_action text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.rd_is_admin() then
    raise exception 'admin only';
  end if;

  if p_action = 'approve' then
    update gematria_words
       set is_verified=true,
           visibility_reason='approved_by_admin',
           visibility_changed_at=now()
     where id=p_id;
    return 'approved';
  elsif p_action = 'reject' then
    update gematria_words
       set is_verified=false,
           visibility_reason='rejected_by_admin',
           visibility_changed_at=now()
     where id=p_id;
    return 'rejected';
  elsif p_action = 'delete' then
    delete from gematria_words where id=p_id;
    return 'deleted';
  end if;
  return 'noop';
end;
$function$;
CREATE OR REPLACE FUNCTION public.wizard_build_convergence(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_admin text; v_slug text; v_value int; v_insight uuid; v_author text; v_cross text;
  v_core text[] := '{}'; v_cand text[] := '{}'; v_warn text[] := '{}';
  v_event bigint; v_card uuid; v_contrib uuid; v_decision uuid; v_node uuid;
  v_p text; v_r int; v_anchor text; v_bullets jsonb; v_cands jsonb;
  v_auid uuid; v_acid uuid; v_gate jsonb;
begin
  select coalesce(nullif(u.email,''),'admin') into v_admin from users u where u.id=auth.uid() and u.role='admin';
  if v_admin is null then return jsonb_build_object('error','forbidden'); end if;

  v_value  := (p->>'value')::int;
  v_slug   := nullif(p->>'slug','');
  v_insight := nullif(p->>'insight_id','')::uuid;
  v_author := coalesce(nullif(p->>'author',''),'חבר הקהילה');
  v_cross  := nullif(p->>'cross_note','');
  if v_value is null or v_slug is null then return jsonb_build_object('error','missing_value_or_slug'); end if;
  if exists (select 1 from topic_cards where slug=v_slug) then return jsonb_build_object('error','slug_exists','slug',v_slug); end if;

  for v_p in select jsonb_array_elements_text(coalesce(p->'core_phrases','[]'::jsonb)) loop
    v_r := fn_ragil(v_p);
    if v_r = v_value then
      v_core := array_append(v_core, v_p);
      v_gate := fn_corpus_admission_gate(v_p, 'wizard:'||v_author, v_slug, v_author, v_value);
      if v_gate->>'action' <> 'existing' then
        insert into gematria_words(phrase,source,category,is_verified,is_published,space,scale_level,created_by)
        values(v_p,'wizard:'||v_author, coalesce(p->>'domain','חידושי גולשים'), true, true,'core',0, auth.uid());
      else
        update gematria_words set is_verified=true, is_published=true, unverified_reason=null
          where id = (v_gate->'identity'->>'word_id')::uuid and not is_verified;
      end if;
    else
      v_warn := array_append(v_warn, v_p||' = '||v_r||' ≠ '||v_value);
    end if;
  end loop;

  for v_p in select jsonb_array_elements_text(coalesce(p->'candidate_phrases','[]'::jsonb)) loop
    v_r := fn_ragil(v_p);
    if v_r = v_value then
      v_cand := array_append(v_cand, v_p);
      v_gate := fn_corpus_admission_gate(v_p, 'wizard:'||v_author, v_slug, v_author, v_value);
      if v_gate->>'action' = 'new' or v_gate->>'action' = 'review' then
        insert into gematria_words(phrase,source,category,is_verified,space,scale_level,created_by)
        values(v_p,'wizard:'||v_author, coalesce(p->>'domain','חידושי גולשים'), false,'core',0, auth.uid());
      end if;
    else
      v_warn := array_append(v_warn, v_p||' = '||v_r||' ≠ '||v_value);
    end if;
  end loop;

  if array_length(v_core,1) is null then
    return jsonb_build_object('error','no_valid_core','warnings',to_jsonb(v_warn));
  end if;
  v_anchor := v_core[1];

  insert into discovery_events(value,kind,member_count,sample,title,status)
  values(v_value,'contributor_finding', coalesce(array_length(v_core,1),0)+coalesce(array_length(v_cand,1),0),
         coalesce(v_core,'{}') || coalesce(v_cand,'{}'), 'אשכול '||v_value||' — '||v_author,'new')
  returning id into v_event;

  foreach v_p in array v_core loop
    if v_p <> v_anchor then
      insert into relation_evidence(relation_type,method,a_phrase,b_phrase,value,note,source,engine_verified,status)
      values('convergence_candidate','רגיל',v_anchor,v_p,v_value,'גרעין אשכול-'||v_value||'. מאומת במנוע.','wizard:'||v_slug,true,'confirmed');
    end if;
  end loop;
  if array_length(v_cand,1) is not null then
    foreach v_p in array v_cand loop
      insert into relation_evidence(relation_type,method,a_phrase,b_phrase,value,note,source,engine_verified,status)
      values('convergence_candidate','רגיל',v_anchor,v_p,v_value,'מורחב — מועמד.','wizard:'||v_slug,true,'candidate');
    end loop;
  end if;
  if v_cross is not null then
    insert into relation_evidence(relation_type,method,a_phrase,b_phrase,value,note,source,engine_verified,status)
    values('cross_anchor','רגיל',v_anchor,v_cross,v_value,'חוליית-הצלבה: '||v_cross,'wizard:'||v_slug,true,'confirmed');
  end if;

  select coalesce(jsonb_agg(x||' = '||v_value),'[]'::jsonb) from unnest(v_core) x into v_bullets;
  select coalesce(jsonb_agg(x||' = '||v_value||' (מועמד)'),'[]'::jsonb) from unnest(v_cand) x into v_cands;

  insert into decision_ledger(decision_type,subject_type,subject_ref,domain,methods,candidate,ai_model,ai_score,ai_reasoning,
    rules_version,human_decision,decided_by,human_reason,provenance,source_event_id,result_ref,agents_involved,created_by_agent,status)
  values('convergence','number',v_value::text, coalesce(p->>'domain','gematria'), array['רגיל'],
    jsonb_build_object('theme',coalesce(p->>'title','אשכול '||v_value),'confirmed_core',v_bullets,'left_as_candidate',v_cands,'cross',coalesce(v_cross,'')),
    'wizard (admin)', 0.8, 'אשכול ragil='||v_value||' אושר דרך אשף-האדמין. כל הערכים אומתו ב-fn_ragil.',
    to_jsonb(array['equality_vs_convergence','partial_convergence_approval','unified_discovery_architecture']),
    case when array_length(v_cand,1) is null then 'approve' else 'modify' end, v_admin,
    'אושר דרך אשף התקנון. גרעין: '||array_to_string(v_core,' · '), jsonb_build_object('who',v_author,'value',v_value,'source',coalesce(v_insight::text,'')),
    v_event, jsonb_build_object('writer',v_author,'topic_card_slug',v_slug), array['wizard','metatron'], 'admin:'||v_admin,'applied')
  returning id into v_decision;

  insert into topic_cards(slug,title,subtitle,search_terms,numbers,highlight_numbers,findings,status,quality,meter_score,created_by,approved_at)
  values(v_slug, coalesce(nullif(p->>'title',''),'התכנסות '||v_value), coalesce(p->>'subtitle',''),
    v_core, array[v_value], array[v_value],
    jsonb_build_object('headline','הגרעין המאושר — עובדה מאומתת במנוע',
      'hint',coalesce(nullif(p->>'hint',''),'המספר '||v_value||' מקשר בין הביטויים. רמז בלבד, לא נבואה.'),
      'writer',v_author,'writer_convergence',true,'bullets',v_bullets,'candidates',v_cands,
      'caveat','עובדה = ערכי הגימטריה במנוע הרשמי. הקישורים התמטיים = רמז משלים, לא נבואה.'),
    'approved', coalesce((p->>'quality')::int,7), coalesce((p->>'meter')::int,72), v_author, now())
  returning id into v_card;

  begin v_node := sync_convergence(v_card); exception when others then v_node := null; end;

  v_auid := nullif(p->>'author_user_id','')::uuid;
  v_acid := nullif(p->>'author_contributor_id','')::uuid;
  if v_auid is null or v_acid is null then
    select c.user_id, c.id into v_auid, v_acid from contributors c
     where c.display_name = v_author or v_author = any(coalesce(c.wa_names,'{}')) limit 1;
  end if;

  insert into research_contributions(author_user_id,author_contributor_id,author_name,intent,origin,research_state,status,
    target_type,target_id,title,body,gematria_claim,convergence_slug,projected_insight_id)
  values(v_auid, v_acid, v_author,'חידוש','beit_midrash','validated','approved',
    'number', v_value::text, coalesce(nullif(p->>'title',''),'אשכול '||v_value),
    coalesce(nullif(p->>'body',''), array_to_string(v_core,' = ')||' = '||v_value),
    jsonb_build_object('value',v_value,'claim',array_to_string(v_core,' = ')||' = '||v_value,'verified',true),
    v_slug, v_insight)
  returning id into v_contrib;

  if v_insight is not null then
    update insights set
      panel_data = coalesce(panel_data,'{}'::jsonb) || jsonb_build_object('convergence_slug',v_slug,'contribution_id',v_contrib::text,'author',v_author),
      related_phrases = coalesce(related_phrases, coalesce(v_core,'{}') || coalesce(v_cand,'{}')),
      related_numbers = coalesce(related_numbers, array[v_value]),
      method_tags = coalesce(nullif(method_tags,'{}'), array['רגיל']),
      gematria_pairs = case when gematria_pairs is null or gematria_pairs = '{}'::jsonb
        then jsonb_build_object('members', jsonb_build_array(
               jsonb_build_object('phrase',v_core[1],'ragil',v_value),
               jsonb_build_object('phrase',coalesce(v_core[2],v_core[1]),'ragil',v_value)))
        else gematria_pairs end,
      convergence_score = greatest(coalesce(convergence_score,0),6), updated_at=now()
    where id=v_insight;
  end if;

  return jsonb_build_object('ok',true,'slug',v_slug,'topic_id',v_card,'contribution_id',v_contrib,
    'event_id',v_event,'decision_id',v_decision,'node_id',v_node,
    'core',to_jsonb(v_core),'candidates',to_jsonb(v_cand),'warnings',to_jsonb(v_warn));
end; $function$;
CREATE UNIQUE INDEX channel_ingest_sources_pkey ON public.channel_ingest_sources USING btree (id);
CREATE UNIQUE INDEX channel_ingest_sources_channel_uq ON public.channel_ingest_sources USING btree (channel);
CREATE UNIQUE INDEX channel_update_group_proof_pkey ON public.channel_update_group_proof USING btree (update_id);
CREATE UNIQUE INDEX channel_update_group_proof_ext_msg_id_key ON public.channel_update_group_proof USING btree (ext_msg_id);
CREATE UNIQUE INDEX channel_updates_pkey ON public.channel_updates USING btree (id);
CREATE UNIQUE INDEX channel_updates_ext_msg_id_uidx ON public.channel_updates USING btree (ext_msg_id) WHERE (ext_msg_id IS NOT NULL);
CREATE INDEX channel_updates_contributor_id_idx ON public.channel_updates USING btree (contributor_id) WHERE (contributor_id IS NOT NULL);
CREATE UNIQUE INDEX contributors_code_key ON public.contributors USING btree (code);
CREATE UNIQUE INDEX contributors_slug_key ON public.contributors USING btree (slug);
CREATE INDEX idx_contributors_kind ON public.contributors USING btree (kind, active);
CREATE UNIQUE INDEX gematria_blocklist_pkey ON public.gematria_blocklist USING btree (id);
CREATE UNIQUE INDEX gematria_methods_pkey ON public.gematria_methods USING btree (id);
CREATE UNIQUE INDEX gematria_methods_method_key_key ON public.gematria_methods USING btree (method_key);
CREATE UNIQUE INDEX gm_composition_identity_uidx ON public.gematria_methods USING btree (fn_composition_identity(operator, derived_from)) WHERE (category = 'composite'::text);
CREATE UNIQUE INDEX gematria_words_pkey ON public.gematria_words USING btree (id);
CREATE INDEX gematria_words_lead_rank_idx ON public.gematria_words USING btree (ragil, lead_rank) WHERE (lead_rank IS NOT NULL);
CREATE INDEX gematria_words_ragil_phrase_idx ON public.gematria_words USING btree (ragil, phrase);
CREATE INDEX idx_gem_all_values ON public.gematria_words USING gin (all_values);
CREATE INDEX idx_gematria_encrypted ON public.gematria_words USING btree (is_encrypted);
CREATE INDEX idx_gematria_metach ON public.gematria_words USING btree (misratar);
CREATE INDEX idx_gematria_phrase ON public.gematria_words USING gin (to_tsvector('simple'::regconfig, COALESCE(phrase, ''::text)));
CREATE INDEX idx_gematria_words_space ON public.gematria_words USING btree (space);
CREATE INDEX idx_gematria_zahut ON public.gematria_words USING btree (ragil);
CREATE INDEX idx_gw_albam ON public.gematria_words USING btree (albam) WHERE is_verified;
CREATE INDEX idx_gw_atbash ON public.gematria_words USING btree (atbash) WHERE is_verified;
CREATE INDEX idx_gw_essence ON public.gematria_words USING btree (essence_method);
CREATE INDEX idx_gw_gadol ON public.gematria_words USING btree (gadol) WHERE is_verified;
CREATE INDEX idx_gw_hakpala ON public.gematria_words USING btree (hakpala) WHERE is_verified;
CREATE INDEX idx_gw_hakpala_gadol ON public.gematria_words USING btree (hakpala_gadol) WHERE is_verified;
CREATE INDEX idx_gw_kadmi ON public.gematria_words USING btree (kadmi) WHERE is_verified;
CREATE INDEX idx_gw_kadmi_gadol ON public.gematria_words USING btree (kadmi_gadol) WHERE is_verified;
CREATE INDEX idx_gw_miluy ON public.gematria_words USING btree (miluy) WHERE is_verified;
CREATE INDEX idx_gw_miluy_demiluy ON public.gematria_words USING btree (miluy_demiluy) WHERE is_verified;
CREATE INDEX idx_gw_misratar ON public.gematria_words USING btree (misratar) WHERE is_verified;
CREATE INDEX idx_gw_ragil ON public.gematria_words USING btree (ragil) WHERE is_verified;
CREATE INDEX idx_gw_ribua ON public.gematria_words USING btree (ribua) WHERE is_verified;
CREATE INDEX idx_gw_ribua_gadol ON public.gematria_words USING btree (ribua_gadol) WHERE is_verified;
CREATE INDEX idx_gw_siduri ON public.gematria_words USING btree (siduri) WHERE is_verified;
CREATE INDEX idx_gw_tier_kadmi ON public.gematria_words USING btree (tier_kadmi);
CREATE INDEX idx_gw_tier_miluy ON public.gematria_words USING btree (tier_miluy);
CREATE INDEX idx_gw_tier_misratar ON public.gematria_words USING btree (tier_misratar);
CREATE INDEX idx_gw_tier_ragil ON public.gematria_words USING btree (tier_ragil);
CREATE INDEX idx_gw_visibility ON public.gematria_words USING btree (visibility_tier);
CREATE INDEX idx_gw_wpids ON public.gematria_words USING gin (source_wp_ids);
CREATE INDEX idx_gw_phrase_indexable ON public.gematria_words USING btree (phrase) WHERE (COALESCE(is_verified, false) AND COALESCE(is_published, false) AND (COALESCE((visibility_tier)::integer, 0) >= 1) AND (NULLIF(btrim(phrase), ''::text) IS NOT NULL));
CREATE UNIQUE INDEX research_contributions_pkey ON public.research_contributions USING btree (id);
CREATE INDEX rc_target_idx ON public.research_contributions USING btree (target_type, target_id, created_at DESC);
CREATE INDEX rc_parent_idx ON public.research_contributions USING btree (parent_id);
CREATE INDEX rc_author_idx ON public.research_contributions USING btree (author_user_id);
CREATE INDEX rc_facets_idx ON public.research_contributions USING btree (origin, intent, research_state, status);
CREATE INDEX rc_status_idx ON public.research_contributions USING btree (status, created_at DESC);
CREATE INDEX rc_deleted_idx ON public.research_contributions USING btree (parent_id) WHERE (deleted_at IS NOT NULL);
CREATE INDEX rc_deleted_root_idx ON public.research_contributions USING btree (created_at, id) WHERE ((deleted_at IS NOT NULL) AND (parent_id IS NULL));
CREATE UNIQUE INDEX research_objects_pkey ON public.research_objects USING btree (id);
CREATE INDEX ro_kind_status_idx ON public.research_objects USING btree (kind, status, created_at DESC);
CREATE INDEX ro_value_idx ON public.research_objects USING btree (value) WHERE (value IS NOT NULL);
CREATE INDEX ro_dedup_idx ON public.research_objects USING btree (source_ref, kind, statement);
CREATE INDEX research_objects_owner_privacy_idx ON public.research_objects USING btree (owner_person_id, privacy_scope);
CREATE UNIQUE INDEX research_objects_identity_uidx ON public.research_objects USING btree (fn_research_source_uid(source_ref), fn_research_claim_uid(statement)) WHERE (created_at >= '2026-08-29 21:00:00+00'::timestamp with time zone);
CREATE INDEX research_objects_world_published_idx ON public.research_objects USING btree (created_at DESC, id) WHERE ((privacy_scope = 'public'::text) AND (status = ANY (ARRAY['approved'::text, 'canonical'::text])) AND ((meta #>> '{governance,published}'::text[]) = 'true'::text));
CREATE INDEX research_objects_public_contributor_created_idx ON public.research_objects USING btree (contributor, created_at DESC, id) WHERE ((privacy_scope = 'public'::text) AND (COALESCE((meta #>> '{ext,personal_scope,scope}'::text[]), ''::text) <> 'person_only'::text));
CREATE INDEX research_objects_source_ref_base_idx ON public.research_objects USING btree (split_part(COALESCE(source_ref, ''::text), '#'::text, 1));
CREATE UNIQUE INDEX word_review_queue_extracted_key ON public.word_review_queue USING btree (extracted);
CREATE UNIQUE INDEX word_review_queue_pkey ON public.word_review_queue USING btree (id);
CREATE INDEX wrq_hits_idx ON public.word_review_queue USING btree (hits DESC);
CREATE INDEX wrq_status_idx ON public.word_review_queue USING btree (status, quality_score DESC);
create unique index if not exists contributors_pk_t on public.contributors(id); alter table public.contributors add primary key using index contributors_pk_t;
create view public.gematria_integrity as  SELECT gw.id,
    gw.phrase,
    m.method,
    m.stored,
    m.engine
   FROM (gematria_words gw
     CROSS JOIN LATERAL ( VALUES ('רגיל'::text,gw.ragil,ragil_calc(gw.phrase)), ('מסתתר'::text,gw.misratar,mistater_calc(gw.phrase)), ('מילוי'::text,gw.miluy,miluy_calc(gw.phrase)), ('קדמי'::text,gw.kadmi,kadmi_calc(gw.phrase)), ('גדול'::text,gw.gadol,gadol_calc(gw.phrase)), ('סידורי'::text,gw.siduri,siduri_calc(gw.phrase)), ('אתבש'::text,gw.atbash,atbash_calc(gw.phrase)), ('אלבם'::text,gw.albam,albam_calc(gw.phrase)), ('מילוי דמילוי'::text,gw.miluy_demiluy,miluy_demiluy_calc(gw.phrase)), ('משולש גדול'::text,gw.kadmi_gadol,kadmi_gadol_calc(gw.phrase)), ('ריבוע'::text,gw.ribua,ribua_calc(gw.phrase)), ('ריבוע גדול'::text,gw.ribua_gadol,ribua_gadol_calc(gw.phrase)), ('הכפלה'::text,gw.hakpala,hakpala_calc(gw.phrase)), ('הכפלה גדולה'::text,gw.hakpala_gadol,hakpala_gadol_calc(gw.phrase))) m(method, stored, engine))
  WHERE ((gw.phrase ~ '^[א-ת]+( [א-ת]+)*$'::text) AND (m.stored IS NOT NULL) AND (m.stored <> m.engine));
alter table public.channel_updates add constraint channel_updates_private_reason_check CHECK (((private_reason IS NULL) OR ((private_reason = ANY (ARRAY['personal'::text, 'life_journey'::text, 'confidential_source'::text, 'private_conversation'::text, 'hide_request'::text])) AND (status = ANY (ARRAY['private'::text, 'hidden'::text, 'off'::text])))));
alter table public.gematria_words add constraint gw_essence_method_chk CHECK ((essence_method = ANY (ARRAY['רגיל'::text, 'מסתתר'::text, 'קדמי'::text, 'מילוי'::text])));
alter table public.gematria_words add constraint gw_tier_kadmi_chk CHECK ((tier_kadmi = ANY (ARRAY[1, 2, 3])));
alter table public.gematria_words add constraint gw_tier_miluy_chk CHECK ((tier_miluy = ANY (ARRAY[1, 2, 3])));
alter table public.gematria_words add constraint gw_tier_misratar_chk CHECK ((tier_misratar = ANY (ARRAY[1, 2, 3])));
alter table public.gematria_words add constraint gw_tier_ragil_chk CHECK ((tier_ragil = ANY (ARRAY[1, 2, 3])));
alter table public.gematria_words add constraint gw_visibility_tier_chk CHECK ((visibility_tier = ANY (ARRAY[1, 2, 3])));
alter table public.research_objects add constraint research_objects_kind_check CHECK ((kind = ANY (ARRAY['fact'::text, 'relation'::text, 'observation'::text, 'hypothesis'::text, 'question'::text])));
alter table public.research_objects add constraint research_objects_privacy_scope_check CHECK ((privacy_scope = ANY (ARRAY['private'::text, 'family_shared'::text, 'public_candidate'::text, 'public'::text])));
alter table public.research_objects add constraint research_objects_private_reason_check CHECK (((private_reason IS NULL) OR ((private_reason = ANY (ARRAY['personal'::text, 'life_journey'::text, 'confidential_source'::text, 'private_conversation'::text, 'hide_request'::text])) AND (privacy_scope <> 'public'::text))));
alter table public.research_objects add constraint research_objects_status_governance_vocab CHECK ((status = ANY (ARRAY['candidate'::text, 'approved'::text, 'canonical'::text, 'rejected'::text])));
create trigger trg_gw_enforce_engine before insert or update of phrase on public.gematria_words for each row execute function public.gw_enforce_engine();
insert into public.gematria_methods(id,sort_order,method_key,display_label,category,db_column,in_engine,function,active,deterministic,required_entitlement,version,derived_from,scannable,execution_kind,operator) select id,sort_order,method_key,display_label,category,db_column,in_engine,function,active,deterministic,required_entitlement,version,derived_from,scannable,execution_kind,operator from jsonb_populate_recordset(null::public.gematria_methods, $j$[{"id": "e7455506-c2fd-43f2-82fa-5c4c656a86f8", "sort_order": 32, "method_key": "אטבח_רשי", "display_label": "א״ט־ב״ח · רש״י", "category": "base", "db_column": null, "in_engine": false, "function": null, "active": false, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": false, "execution_kind": "unimplemented", "operator": null}, {"id": "e08ab83f-c50a-42e2-8661-1e65ff6d6426", "sort_order": 1, "method_key": "רגיל", "display_label": "רגיל", "category": "base", "db_column": "ragil", "in_engine": true, "function": "fn_ragil", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "d82faaea-54ce-4f7e-8935-38eae41d202d", "sort_order": 7, "method_key": "סידורי", "display_label": "סידורי", "category": "base", "db_column": "siduri", "in_engine": true, "function": "fn_siduri", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "173f607c-a7f7-4329-9255-a80d460b27da", "sort_order": 31, "method_key": "אטבח_רבנו_חנאל", "display_label": "אטב״ח", "category": "base", "db_column": null, "in_engine": true, "function": "fn_atbach_rabenu_hananel", "active": true, "deterministic": true, "required_entitlement": "public", "version": 2, "derived_from": null, "scannable": false, "execution_kind": "sql_function", "operator": null}, {"id": "e92f6207-7e86-4345-b13e-1a8c1abc0608", "sort_order": 2, "method_key": "מילוי", "display_label": "מילוי", "category": "base", "db_column": "miluy", "in_engine": true, "function": "fn_miluy", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "63a5eacf-272b-402b-927f-c343a576817c", "sort_order": 8, "method_key": "אתבש", "display_label": "אתבש", "category": "base", "db_column": "atbash", "in_engine": true, "function": "atbash_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "26ffc43a-54ed-4458-8012-548fb2330d93", "sort_order": 9, "method_key": "אלבם", "display_label": "אלבם", "category": "base", "db_column": "albam", "in_engine": true, "function": "fn_albam", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "9f924190-72c5-448b-bb8c-e27b3b8ec2ea", "sort_order": 11, "method_key": "אותיות אחרי", "display_label": "אותיות אחרי", "category": "base", "db_column": null, "in_engine": true, "function": "fn_otiot_after", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "dae9d82a-e02d-41d9-94b2-56fe20df3ed3", "sort_order": 34, "method_key": "במדבר רבה", "display_label": "במדבר רבה", "category": "base", "db_column": null, "in_engine": false, "function": null, "active": false, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": false, "execution_kind": "unimplemented", "operator": null}, {"id": "eab30d91-9012-4328-8a0e-c24ca162912b", "sort_order": 37, "method_key": "ערך הזמן", "display_label": "ערך הזמן", "category": "context", "db_column": null, "in_engine": false, "function": null, "active": false, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": false, "execution_kind": null, "operator": null}, {"id": "90ddb7f9-fc9b-4b44-989c-045cc9bbe8e8", "sort_order": 903, "method_key": "en_reverse_ordinal", "display_label": "Reverse Ordinal", "category": "base", "db_column": null, "in_engine": true, "function": "fn_en_reverse_ordinal", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": [], "scannable": false, "execution_kind": "sql_function", "operator": null}, {"id": "54de43dc-1aa7-492f-bce1-968911674e20", "sort_order": 20, "method_key": "ריבוע גדול", "display_label": "ריבוע גדול", "category": "depth", "db_column": "ribua_gadol", "in_engine": true, "function": "ribua_gadol_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "6ef217f1-4ee8-4dd6-a23d-1ef73973f131", "sort_order": 10, "method_key": "אטבח", "display_label": "אטבח", "category": "base", "db_column": null, "in_engine": true, "function": "fn_atbach", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": false, "execution_kind": "sql_function", "operator": null}, {"id": "2ccb6cfa-8e3f-4a47-b73e-67acc9349534", "sort_order": 23, "method_key": "משולש מדרגות", "display_label": "משולש מדרגות", "category": "depth", "db_column": null, "in_engine": true, "function": "stair_triangle_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "c4574d53-dd74-477a-a493-e07165433cca", "sort_order": 29, "method_key": "איק בכר", "display_label": "אי\"ק בכ\"ר", "category": "base", "db_column": null, "in_engine": true, "function": "aiq_bekar_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "c8cf3e75-8123-4f4f-9289-43a813f6dd8f", "sort_order": 27, "method_key": "רגיל+משולש", "display_label": "רגיל + משולש", "category": "composite", "db_column": null, "in_engine": true, "function": null, "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": ["רגיל", "קדמי"], "scannable": true, "execution_kind": "composite_engine", "operator": "sum"}, {"id": "71c278cb-ca1b-4988-bbda-f05b3f01a252", "sort_order": 19, "method_key": "הכפלה גדולה", "display_label": "הכפלה גדולה", "category": "depth", "db_column": "hakpala_gadol", "in_engine": true, "function": "hakpala_gadol_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "3686f133-85df-4754-8312-cbb65291c094", "sort_order": 3, "method_key": "מסתתר", "display_label": "מסתתר", "category": "base", "db_column": "misratar", "in_engine": true, "function": "fn_misratar", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "53280001-5375-43e5-bebb-c698ffa33f7f", "sort_order": 14, "method_key": "הכפלה", "display_label": "הכפלה", "category": "base", "db_column": "hakpala", "in_engine": true, "function": "hakpala_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "33c63c04-bd35-4d58-92e7-6bea137c9fc1", "sort_order": 17, "method_key": "מילוי דמילוי", "display_label": "מילוי דמילוי", "category": "depth", "db_column": "miluy_demiluy", "in_engine": true, "function": "miluy_demiluy_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "292b44a7-454a-4e3e-b111-9197e2df1f27", "sort_order": 18, "method_key": "מילוי דמילוי גדול", "display_label": "מילוי דמילוי גדול", "category": "depth", "db_column": null, "in_engine": true, "function": "miluy_demiluy_gadol_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "adf0d277-edde-40d5-9c9c-7a53fdb3d347", "sort_order": 21, "method_key": "משולש מילה", "display_label": "משולש מילה", "category": "depth", "db_column": null, "in_engine": true, "function": "triangle_word_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "da1c0c29-4de4-440f-9d0d-cf80ad39c2f4", "sort_order": 28, "method_key": "משולש מילה+משולש הפוך", "display_label": "משולש מילה + משולש הפוך", "category": "composite", "db_column": null, "in_engine": true, "function": null, "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": ["משולש מילה", "משולש הפוך"], "scannable": true, "execution_kind": "composite_engine", "operator": "sum"}, {"id": "eddaff65-ce2a-49ee-9895-56fed3f1cc44", "sort_order": 30, "method_key": "אות רבתי", "display_label": "אות רבתי · אלפים", "category": "base", "db_column": null, "in_engine": true, "function": "fn_rabbati", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": ["רגיל", "גדול"], "scannable": false, "execution_kind": "context_activated", "operator": null}, {"id": "a5d54534-c1e4-4553-b4ec-0dd4ef401141", "sort_order": 25, "method_key": "רגיל+מילוי", "display_label": "רגיל + מילוי", "category": "composite", "db_column": null, "in_engine": true, "function": null, "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": ["רגיל", "מילוי"], "scannable": true, "execution_kind": "composite_engine", "operator": "sum"}, {"id": "b585b140-796a-4142-b801-9120da320335", "sort_order": 12, "method_key": "אותיות לפני", "display_label": "אותיות לפני", "category": "base", "db_column": null, "in_engine": true, "function": "fn_otiot_before", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "9bf1b3e3-5357-4a1c-9457-4fe5862a47a8", "sort_order": 22, "method_key": "משולש הפוך", "display_label": "משולש הפוך", "category": "depth", "db_column": null, "in_engine": true, "function": "triangle_reverse_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "335db0e5-1d5c-4d1a-88bd-052b904c0822", "sort_order": 36, "method_key": "אח״ס–בט״ע", "display_label": "אח״ס–בט״ע", "category": "base", "db_column": null, "in_engine": false, "function": null, "active": false, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": false, "execution_kind": "unimplemented", "operator": null}, {"id": "56a65b80-5eb3-44ea-8ae0-76185cade934", "sort_order": 6, "method_key": "גדול", "display_label": "גדול", "category": "base", "db_column": "gadol", "in_engine": true, "function": "fn_gadol", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "461ca92a-6fb1-49b7-ba5e-aae50db00acf", "sort_order": 26, "method_key": "רגיל+מסתתר", "display_label": "רגיל + מסתתר", "category": "composite", "db_column": null, "in_engine": true, "function": null, "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": ["רגיל", "מסתתר"], "scannable": true, "execution_kind": "composite_engine", "operator": "sum"}, {"id": "452ca6af-fa88-444b-887e-1f9be1d71438", "sort_order": 5, "method_key": "ריבוע", "display_label": "ריבוע", "category": "base", "db_column": "ribua", "in_engine": true, "function": "fn_ribua", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "49ac0ad2-e788-417a-a7e9-8d8e2206ccc6", "sort_order": 16, "method_key": "מסתתר גדול", "display_label": "מסתתר גדול", "category": "depth", "db_column": null, "in_engine": true, "function": "mistater_gadol_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "1c807c65-215e-4c0a-b12e-cde5c69b4da2", "sort_order": 13, "method_key": "מילוי בלבד", "display_label": "מילוי בלבד", "category": "composite", "db_column": null, "in_engine": true, "function": null, "active": true, "deterministic": true, "required_entitlement": "public", "version": 2, "derived_from": ["מילוי", "רגיל"], "scannable": true, "execution_kind": "composite_engine", "operator": "diff"}, {"id": "8ae4f894-14d8-47c9-9584-7ff5189b017c", "sort_order": 904, "method_key": "en_reverse_reduction", "display_label": "Reverse Reduction", "category": "base", "db_column": null, "in_engine": true, "function": "fn_en_reverse_reduction", "active": false, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": [], "scannable": false, "execution_kind": "sql_function", "operator": null}, {"id": "e570e1c0-2cf3-4553-932b-d86fa43768d2", "sort_order": 901, "method_key": "en_ordinal", "display_label": "English Ordinal", "category": "base", "db_column": null, "in_engine": true, "function": "fn_en_ordinal", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": [], "scannable": false, "execution_kind": "sql_function", "operator": null}, {"id": "0133c74f-0c26-4e3e-b2b1-98f0e6d83e2d", "sort_order": 33, "method_key": "מיקום האות", "display_label": "מיקום האות · 1–27", "category": "base", "db_column": null, "in_engine": true, "function": "fn_mikum_haot", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "cc8114bd-e51b-4e30-98bc-ea9c0da4182f", "sort_order": 4, "method_key": "קדמי", "display_label": "משולש", "category": "base", "db_column": "kadmi", "in_engine": true, "function": "kadmi_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "0dba3ebf-0343-4e97-9f39-13dbc395d92a", "sort_order": 15, "method_key": "משולש גדול", "display_label": "משולש גדול", "category": "depth", "db_column": "kadmi_gadol", "in_engine": true, "function": "kadmi_gadol_calc", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": true, "execution_kind": "sql_function", "operator": null}, {"id": "3bb68393-eb93-4f53-8fe7-52b05a2ade16", "sort_order": 24, "method_key": "מילוי גדול", "display_label": "מילוי גדול", "category": "depth", "db_column": null, "in_engine": true, "function": "fn_miluy_gadol", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": null, "scannable": false, "execution_kind": "sql_function", "operator": null}, {"id": "75b67d67-1286-4334-b038-a49b2d09801e", "sort_order": 35, "method_key": "מילוי בלבד גדול", "display_label": "מילוי בלבד גדול", "category": "composite", "db_column": null, "in_engine": true, "function": null, "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": ["מילוי גדול", "רגיל"], "scannable": false, "execution_kind": "composite_engine", "operator": "diff"}, {"id": "35a9b688-6c2c-4b5c-8d7c-279364c32446", "sort_order": 902, "method_key": "en_full_reduction", "display_label": "Full Reduction", "category": "base", "db_column": null, "in_engine": true, "function": "fn_en_full_reduction", "active": true, "deterministic": true, "required_entitlement": "public", "version": 1, "derived_from": [], "scannable": false, "execution_kind": "sql_function", "operator": null}]$j$::jsonb);
