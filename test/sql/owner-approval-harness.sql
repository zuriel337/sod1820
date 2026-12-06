-- Isolated harness: minimal stand-ins for the live objects the bridge touches. NOT the live schema.
create role anon nologin; create role authenticated nologin; create role service_role nologin;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::jsonb->>'sub','')::uuid $$;
grant usage on schema public, auth to anon, authenticated, service_role;
create table public.users (id uuid primary key, role text);
create table public.word_review_queue (id uuid primary key default gen_random_uuid(), original_text text, extracted text unique, reason text, kind text, word_count int, flags jsonb default '{}', similar_words jsonb default '[]', source text, hits int default 1, status text default 'pending', decided_by text, decided_at timestamptz, created_at timestamptz default now(), updated_at timestamptz default now(), submitted_by uuid);
create table public.gematria_words (id uuid primary key default gen_random_uuid(), phrase text unique, is_verified boolean default false, visibility_reason text, visibility_changed_at timestamptz, source text, source_wp_ids int[] default '{}', lead_rank smallint, vip_source text);
create table public.decision_reason_codes (code text primary key);
create table public.decision_ledger (id uuid primary key default gen_random_uuid(), decision_type text not null, subject_type text, subject_ref text, candidate jsonb, methods text[], sources jsonb, domain text, created_by_agent text, agents_involved text[], evidence_ref uuid, evidence jsonb, ai_model text, ai_reasoning text, ai_score numeric, rules_version jsonb, human_decision text, human_reason text, decided_by text, source_event_id bigint, result_ref jsonb, provenance jsonb, status text not null default 'pending', created_at timestamptz not null default now(), updated_at timestamptz not null default now(), reason_code text references decision_reason_codes(code), rules_snapshot jsonb, engine_snapshot jsonb,
  constraint decision_ledger_human_decision_check check (human_decision = any (array['approve','reject','merge','modify'])),
  constraint decision_ledger_status_governance_vocab check (status is null or status = any (array['confirmed','rejected','applied','executed'])) not valid);
alter table public.decision_ledger enable row level security;
grant select, insert, update, delete on public.decision_ledger to service_role;
-- live-equivalent helpers
create function public.rd_is_admin() returns boolean language sql stable security definer set search_path to 'public' as $$ select exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'admin') $$;
create function public.wa_add_word(p text, s text, x text) returns text language plpgsql security definer as $$ begin insert into public.gematria_words(phrase, source) values (p, s) on conflict do nothing; return 'added'; end $$;
create function public.fn_resolve_word_identity(p text) returns jsonb language sql stable as $$ select jsonb_build_object('word_id', (select id from public.gematria_words where phrase = p)) $$;
create function public.fn_verify_gematria_word_engine(w uuid) returns boolean language sql as $$ select true $$;
create function public.one_tree_stats() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('axis_words', (select count(distinct phrase) from gematria_words where lead_rank is not null or (coalesce(array_length(source_wp_ids,1),0)=0 and coalesce(source,'') !~ '^(excel_import|promoted:|auto:|wp_id:)'))) $$;
-- the live function, verbatim (pre-change), so the baseline and the refactor are compared on identical logic
create or replace function public.resolve_word_review(p_id uuid, p_action text, p_edit text DEFAULT NULL::text, p_by text DEFAULT 'admin'::text) returns text language plpgsql security definer set search_path to 'public' as $function$
DECLARE v record; v_phrase text; v_add_result text; v_word_id uuid; v_engine_verified boolean; v_actor text;
BEGIN
  if not public.rd_is_admin() then raise exception 'admin only'; end if;
  v_actor := auth.uid()::text;
  SELECT * INTO v FROM public.word_review_queue WHERE id = p_id;
  IF NOT FOUND THEN RETURN 'not_found'; END IF;
  v_phrase := btrim(coalesce(nullif(p_edit,''), v.extracted));
  IF p_action IN ('approve','edit') THEN
    v_add_result := public.wa_add_word(v_phrase, coalesce(v.source,'review'), null);
    SELECT (public.fn_resolve_word_identity(v_phrase)->>'word_id')::uuid INTO v_word_id;
    IF v_word_id IS NOT NULL THEN v_engine_verified := public.fn_verify_gematria_word_engine(v_word_id); UPDATE public.gematria_words SET visibility_reason = 'approved_by_admin', visibility_changed_at = now() WHERE id = v_word_id; END IF;
    UPDATE public.word_review_queue SET status='approved', extracted=v_phrase, decided_by=v_actor, decided_at=now(), updated_at=now() WHERE id=p_id;
    RETURN 'approved:' || coalesce(v_add_result,'unknown') || CASE WHEN v_word_id IS NOT NULL THEN ':engine_verified=' || coalesce(v_engine_verified,false)::text ELSE ':engine_verified=false' END;
  ELSIF p_action = 'reject' THEN UPDATE public.word_review_queue SET status='rejected', decided_by=v_actor, decided_at=now() WHERE id=p_id; RETURN 'rejected';
  END IF; RETURN 'noop';
END; $function$;
-- public default: new functions are executable by PUBLIC, exactly the live condition the candidate must contain

-- ---- A2 stand-ins (stage A2 objects) ----
alter table public.gematria_words add column is_published boolean default false, add column visibility_tier int, add column is_encrypted boolean default false, add column notes text;
create table public.contributors (id uuid primary key default gen_random_uuid(), slug text unique, display_name text, active boolean default true, merged_into uuid, locked boolean default false, dossier_settings jsonb default '{}');
create table public.gematria_integrity (id uuid primary key);
create table public.gematria_blocklist (pattern text);
create table public.method_semantics (method text primary key, relation_type text, status text default 'approved', is_active boolean default true);
create table public.gematria_methods (method_key text primary key, active boolean default true);
create table public.relation_evidence (id uuid primary key default gen_random_uuid(), relation_type text, method text, a_phrase text, b_phrase text, value int, note text, source text, engine_verified boolean default false, status text default 'candidate', updated_at timestamptz default now(), unique (method, a_phrase, b_phrase));
create table public.eng_stub (phrase text, method text, val int, primary key (phrase, method));
create function public.fn_method_value(m text, p text) returns int language sql stable as $$ select val from public.eng_stub where phrase = p and method = m $$;
create function public.fn_ragil(p text) returns int language sql stable as $$ select public.fn_method_value('רגיל', p) $$;
create function public.fn_method_is_engine_verified(m text) returns boolean language sql stable as $$ select m <> 'ELS' $$;
create function public.fn_method_is_executable(m text) returns boolean language sql stable as $$ select m <> 'ELS' $$;
create function public.gematria_public_word_eligible(w uuid) returns boolean language sql stable as $$ select coalesce(is_verified and is_published and visibility_tier = 3, false) from public.gematria_words where id = w $$;
create or replace function public.one_tree_stats() returns jsonb language sql stable security definer set search_path to 'public' as $$
  select jsonb_build_object('axis_words', (select count(distinct phrase) from gematria_words where lead_rank is not null or (coalesce(array_length(source_wp_ids,1),0)=0 and coalesce(source,'') !~ '^(excel_import|promoted:|auto:|wp_id:)')),
    'findings_total', (select count(*) from relation_evidence where status = 'confirmed')) $$;
