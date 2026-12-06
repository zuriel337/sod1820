-- PROPOSAL v3 ONLY - NOT APPLIED (6.12.2026; supersedes the unapplied v1/v2: independent security review F1-F6 closed, and ZURIEL's decision of 6.12: reports alone never move an account to review - an independent behavioural record or a staff decision is required). Needs ZURIEL's explicit approval for this exact file (SHA-256 in README) before any execution.
-- Community account trust gate (incident 03349e1d-8efa-40d2-afa9-8ac545b9a1bb): extends the EXISTING community moderation mechanism
-- (add_contribution, community_edit_message, community_guest_posts / community_guest_unreviewed / community_guest_review, community_reports);
-- no parallel system, no new admin screen. Server-side only. Content-neutral: nothing here reads opinion, tone or keywords.
-- One transaction. Every replaced function is first checked by its LIVE md5 and by exact anchors; any drift aborts everything.
begin;
set local lock_timeout = '5s';

do $guard$
declare r record;
begin
  for r in select * from (values
    ('public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text)', '004d7049'),
    ('public.community_edit_message(uuid,text)', 'bc5e26c8'),
    ('public.community_guest_unreviewed(uuid[])', '95731640'),
    ('public.community_guest_review(uuid,text)', 'd4b85e2d'),
    ('public.notify_on_contribution()', '1e9bbff3')) as t(sig, h)
  loop
    if left(md5(pg_get_functiondef(r.sig::regprocedure)), 8) <> r.h then raise exception 'live definition drift: % (want %)', r.sig, r.h; end if;
  end loop;
  if to_regclass('public.community_account_standing_v1') is not null then raise exception 'already applied'; end if;
  if (select count(*) from pg_policy where polrelid = 'public.research_contributions'::regclass and polcmd in ('a','w','*')) <> 0 then raise exception 'unexpected write policy on research_contributions'; end if;
  if has_table_privilege('anon', 'public.research_contributions', 'insert') or has_table_privilege('authenticated', 'public.research_contributions', 'insert') then raise exception 'unexpected direct insert privilege'; end if;
end $guard$;

create temp table _acl_before_v1 on commit drop as
  select p.oid::regprocedure::text as sig, p.proacl::text as acl from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.proname in ('add_contribution','community_edit_message','community_guest_unreviewed','community_guest_review','notify_on_contribution');

-- ---------------------------------------------------------------- state (no public access; written only by the SECURITY DEFINER functions below)
create table public.community_account_standing_v1 (
  user_id uuid primary key references public.users(id) on delete cascade,
  state text not null default 'probation' check (state in ('probation','trusted','review','suspended')),
  clean_count integer not null default 0,
  strikes integer not null default 0,
  staff_releases_in_row integer not null default 0,
  suspended_until timestamptz,
  suspend_reason text,
  -- v4 (ZURIEL, 6.12.2026): manual verification by an admin. Orthogonal to 'state'; written ONLY by admin_set_community_verified_v1. Reports, strikes and staff holds never clear it.
  verified_at timestamptz,
  verified_by uuid,
  verified_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.community_account_standing_v1 enable row level security;
revoke all on public.community_account_standing_v1 from public, anon, authenticated;

-- Append-only decision log. No message text is stored: only ids, reason codes and counters.
create table public.community_account_events_v1 (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  at timestamptz not null default now(),
  kind text not null check (kind in ('auto_approve','hold','reject_duplicate','cap_touch','suspend','state_change','staff_release','staff_hide','report_escalation','edit_hold','staff_verify','staff_unverify')),
  contribution_id uuid,
  reasons text[] not null default '{}',
  detail jsonb not null default '{}'::jsonb
);
create index community_account_events_v1_user_idx on public.community_account_events_v1 (user_id, at desc);
alter table public.community_account_events_v1 enable row level security;
revoke all on public.community_account_events_v1 from public, anon, authenticated;
create function public.community_account_events_append_only_v1() returns trigger language plpgsql set search_path = pg_catalog as
$$ begin raise exception 'community_account_events_v1 is append-only'; end $$;
create trigger community_account_events_append_only_v1 before update or delete on public.community_account_events_v1
  for each row execute function public.community_account_events_append_only_v1();
revoke all on function public.community_account_events_append_only_v1() from public, anon, authenticated;

-- The existing review table also carries held account messages (additive; every existing row stays kind='guest').
alter table public.community_guest_posts add column kind text not null default 'guest' check (kind in ('guest','account_hold'));
alter table public.community_guest_posts add column risk_codes text[] not null default '{}';

-- ---------------------------------------------------------------- policy: the ONLY place with numbers (changing one = a new approved migration)
create function public.community_trust_policy_v1() returns jsonb language sql immutable set search_path = pg_catalog as $$
  select jsonb_build_object(
    'version', 4,
    'promote', jsonb_build_object('clean_messages', 5, 'distinct_bodies', 3, 'min_hours_since_first_clean', 24, 'min_account_days', 3, 'quiet_days_without_hold_or_strike', 14),
    'rate', jsonb_build_object(
      'probation', jsonb_build_object('per_10min', 3, 'per_hour', 8, 'per_day', 20),
      'trusted',   jsonb_build_object('per_10min', 10, 'per_hour', 40, 'per_day', 150),
      'verified',  jsonb_build_object('per_10min', 10, 'per_hour', 40, 'per_day', 60),
      'review',    jsonb_build_object('per_10min', 2, 'per_hour', 4, 'per_day', 10)),
    'edit_rate', jsonb_build_object('per_10min', 5, 'per_hour', 20),
    'duplicate', jsonb_build_object('min_chars', 10, 'own_window_hours', 24, 'spread_places', 1, 'spread_places_trusted', 2, 'coordinated_accounts', 2, 'coordinated_window_minutes', 60, 'coordinated_min_chars', 40),
    'hold_signals', jsonb_build_object('long_chars', 1500, 'low_diversity_min_len', 20, 'low_diversity_ratio', 0.15, 'fast_start_seconds', 30, 'edit_growth_factor', 3, 'edit_growth_min_len', 500),
    'suspend', jsonb_build_object('cap_touches_in_24h', 2, 'duplicate_repeats_in_24h', 3, 'ladder_hours', jsonb_build_array(1, 24, 168), 'ladder_lookback_days', 30),
    'review', jsonb_build_object('strikes_to_review', 2, 'reporters', 3, 'reported_messages', 2, 'report_window_hours', 24, 'staff_releases_to_leave', 2, 'reporter_min_messages', 3, 'reporter_min_age_hours', 24, 'reporter_min_account_days', 7, 'report_corroborating_events', 2))
$$;
revoke all on function public.community_trust_policy_v1() from public, anon, authenticated;

create function public.community_text_norm_v1(p text) returns text language sql immutable set search_path = pg_catalog as $$
  select regexp_replace(regexp_replace(regexp_replace(lower(normalize(coalesce(p, ''), NFKC)), '[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]', '', 'g'), '[֑-ׇ]', '', 'g'), '[^[:alnum:]]+', '', 'g')
$$;
-- Link detection runs on a cleaned copy: NFKC (full-width dots), zero-width/format characters removed, "[.]" / "(.)" / "hxxp" disguises undone.
create function public.community_link_text_v1(p text) returns text language sql immutable set search_path = pg_catalog as $$
  select regexp_replace(regexp_replace(regexp_replace(lower(normalize(coalesce(p, ''), NFKC)), '[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]', '', 'g'), '\[\.\]|\(\.\)|\[dot\]|\(dot\)', '.', 'g'), 'hxxp', 'http', 'g')
$$;
revoke all on function public.community_link_text_v1(text) from public, anon, authenticated;
revoke all on function public.community_text_norm_v1(text) from public, anon, authenticated;

create function public.community_trust_log_v1(p_uid uuid, p_kind text, p_contribution uuid, p_reasons text[], p_detail jsonb default '{}'::jsonb) returns void
language sql security definer set search_path = pg_catalog, public as $$
  insert into public.community_account_events_v1(user_id, kind, contribution_id, reasons, detail) values (p_uid, p_kind, p_contribution, coalesce(p_reasons, '{}'), coalesce(p_detail, '{}'::jsonb))
$$;
revoke all on function public.community_trust_log_v1(uuid, text, uuid, text[], jsonb) from public, anon, authenticated;

-- Standing is created lazily and promoted by behaviour (not by account age alone). Existing accounts with a clean, varied history start trusted.
create function public.community_standing_v1(p_uid uuid) returns public.community_account_standing_v1
language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  s public.community_account_standing_v1;
  pol jsonb := public.community_trust_policy_v1();
  v_clean int; v_distinct int; v_first timestamptz; v_noise int;
begin
  select * into s from public.community_account_standing_v1 where user_id = p_uid for update;
  if not found then
    select count(*), count(distinct public.community_text_norm_v1(body)), min(created_at) into v_clean, v_distinct, v_first
      from public.research_contributions where author_user_id = p_uid and status = 'approved' and deleted_at is null and origin in ('openweb','community_2029') and created_at < now() - interval '1 day';
    select count(*) into v_noise from public.community_reports c join public.research_contributions r on r.id = c.message_id where r.author_user_id = p_uid and c.status = 'open';
    insert into public.community_account_standing_v1(user_id, state, clean_count)
    values (p_uid, case when v_clean >= (pol->'promote'->>'clean_messages')::int and v_distinct >= (pol->'promote'->>'distinct_bodies')::int and v_clean <= 4 * v_distinct and v_noise = 0 and (select u.created_at from public.users u where u.id = p_uid) <= now() - make_interval(days => (pol->'promote'->>'min_account_days')::int) then 'trusted' else 'probation' end, coalesce(v_clean, 0))
    returning * into s;
    perform public.community_trust_log_v1(p_uid, 'state_change', null, array['seeded_' || s.state], jsonb_build_object('clean', v_clean, 'distinct', v_distinct));
  end if;
  if s.state = 'suspended' and s.suspended_until is not null and s.suspended_until <= now() then
    update public.community_account_standing_v1 set state = 'probation', suspended_until = null, suspend_reason = null, updated_at = now() where user_id = p_uid returning * into s;
    perform public.community_trust_log_v1(p_uid, 'state_change', null, array['suspension_expired']);
  end if;
  if s.state = 'probation' and s.clean_count >= (pol->'promote'->>'clean_messages')::int then
    select count(distinct public.community_text_norm_v1(body)), min(created_at) into v_distinct, v_first from public.research_contributions
      where author_user_id = p_uid and status = 'approved' and deleted_at is null and origin in ('openweb','community_2029');
    select count(*) into v_noise from public.community_account_events_v1 where user_id = p_uid and at > now() - make_interval(days => (pol->'promote'->>'quiet_days_without_hold_or_strike')::int) and kind in ('hold','staff_hide','reject_duplicate','suspend');
    if v_distinct >= (pol->'promote'->>'distinct_bodies')::int and v_noise = 0 and v_first <= now() - make_interval(hours => (pol->'promote'->>'min_hours_since_first_clean')::int)
       and (select u.created_at from public.users u where u.id = p_uid) <= now() - make_interval(days => (pol->'promote'->>'min_account_days')::int) then
      update public.community_account_standing_v1 set state = 'trusted', updated_at = now() where user_id = p_uid returning * into s;
      perform public.community_trust_log_v1(p_uid, 'state_change', null, array['promoted_by_behaviour']);
    end if;
  end if;
  return s;
end $$;
revoke all on function public.community_standing_v1(uuid) from public, anon, authenticated;

create function public.community_suspend_v1(p_uid uuid, p_reason text, p_hours integer default null) returns timestamptz
language plpgsql security definer set search_path = pg_catalog, public as $$
declare pol jsonb := public.community_trust_policy_v1(); v_prior int; v_h int; v_until timestamptz;
begin
  select count(*) into v_prior from public.community_account_events_v1 where user_id = p_uid and kind = 'suspend' and at > now() - make_interval(days => (pol->'suspend'->>'ladder_lookback_days')::int);
  v_h := least(coalesce(p_hours, (pol->'suspend'->'ladder_hours'->>(least(v_prior, 2)))::int), 168);
  v_until := now() + make_interval(hours => v_h);
  update public.community_account_standing_v1 set state = 'suspended', suspended_until = v_until, suspend_reason = left(p_reason, 80), updated_at = now() where user_id = p_uid;
  perform public.community_trust_log_v1(p_uid, 'suspend', null, array[p_reason], jsonb_build_object('hours', v_h, 'until', v_until));
  return v_until;
end $$;
revoke all on function public.community_suspend_v1(uuid, text, integer) from public, anon, authenticated;

-- THE gate. Called inside add_contribution / community_edit_message for a registered caller. Returns
-- {"decision":"approve"|"hold"|"duplicate", "reasons":[...], "existing_id":uuid?}; raises only for a suspended account or a rate refusal.
-- IMPORTANT (found by the acceptance tests): anything written just before a RAISE is rolled back with the RPC, so a refusal can never be counted.
-- Therefore escalation is driven by evidence that is PERSISTED: accepted/held messages (cap touches), and exact repeats that are answered
-- by returning the existing message (idempotent, no new row) - those are logged in a call that commits.
-- A per-account advisory lock serialises parallel requests (no counter race).
create function public.community_trust_gate_v1(p_uid uuid, p_body text, p_parent uuid, p_action text, p_contribution uuid, p_auto boolean) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  pol jsonb := public.community_trust_policy_v1();
  s public.community_account_standing_v1;
  v_norm text := public.community_text_norm_v1(p_body);
  v_len int := char_length(coalesce(p_body, ''));
  lim jsonb; n10 int; n60 int; n24 int; v_coord int; v_spread int; v_dup uuid; v_rej int;
  v_reasons text[] := '{}'; v_created timestamptz; v_old text; v_ver boolean;
begin
  -- Staff are never gated by their own tool (the existing moderator predicate; it reads auth.uid(), the caller in every path here).
  if coalesce(public.community_can_moderate_guests(), false) then return jsonb_build_object('decision', 'approve', 'reasons', '[]'::jsonb); end if;
  perform pg_advisory_xact_lock(hashtextextended('community_trust:' || p_uid::text, 1821));
  s := public.community_standing_v1(p_uid);
  if s.state = 'suspended' then
    raise exception 'community_write_suspended' using detail = coalesce(s.suspended_until::text, ''), errcode = 'P0001';
  end if;
  -- verified by an admin (v4): publishes at once; ONLY flood and duplicate protection remain (verified rate caps (10 per 10 min, 40 per hour, 60 per day: ZURIEL 6.12.2026), same-place duplicate, own spread, flood suspension)
  v_ver := s.verified_at is not null;
  if p_action = 'edit' then
    select count(*) filter (where edited_at > now() - interval '10 minutes'), count(*) filter (where edited_at > now() - interval '1 hour') into n10, n60
      from public.research_contribution_edits where edited_by = p_uid;
    if n10 >= (pol->'edit_rate'->>'per_10min')::int or n60 >= (pol->'edit_rate'->>'per_hour')::int then raise exception 'rate_limited' using errcode = 'P0001'; end if;
  else
    lim := pol->'rate'->(case when v_ver then 'verified' when s.state in ('trusted','review') then s.state else 'probation' end);
    select count(*) filter (where created_at > now() - interval '10 minutes'), count(*) filter (where created_at > now() - interval '1 hour'), count(*)
      into n10, n60, n24 from public.research_contributions where author_user_id = p_uid and created_at > now() - interval '1 day';
    if n10 >= (lim->>'per_10min')::int or n60 >= (lim->>'per_hour')::int or n24 >= (lim->>'per_day')::int then raise exception 'rate_limited' using errcode = 'P0001'; end if;
  end if;
  if v_norm <> '' and char_length(v_norm) >= (pol->'duplicate'->>'min_chars')::int then
    -- exact repeat of the account's own live message in the SAME place (double submit, retry loop, flood of one text): answered with the existing message
    select r.id into v_dup from public.research_contributions r
      where r.author_user_id = p_uid and r.deleted_at is null and r.status in ('approved','pending') and r.id is distinct from p_contribution
        and r.parent_id is not distinct from p_parent and r.created_at > now() - make_interval(hours => (pol->'duplicate'->>'own_window_hours')::int)
        and public.community_text_norm_v1(r.body) = v_norm order by r.created_at limit 1;
    if v_dup is not null then
      perform public.community_trust_log_v1(p_uid, 'reject_duplicate', v_dup, array['duplicate_same_place']);
      select count(*) into v_rej from public.community_account_events_v1 where user_id = p_uid and kind = 'reject_duplicate' and at > now() - interval '24 hours';
      if v_rej >= (pol->'suspend'->>'duplicate_repeats_in_24h')::int then perform public.community_suspend_v1(p_uid, 'duplicate_flood'); end if;
      return jsonb_build_object('decision', 'duplicate', 'reasons', '["duplicate_same_place"]'::jsonb, 'existing_id', v_dup);
    end if;
    -- the same text spread over several different places by one account
    select count(distinct r.parent_id) into v_spread from public.research_contributions r
      where r.author_user_id = p_uid and r.deleted_at is null and r.id is distinct from p_contribution and r.parent_id is distinct from p_parent
        and r.created_at > now() - make_interval(hours => (pol->'duplicate'->>'own_window_hours')::int) and public.community_text_norm_v1(r.body) = v_norm;
    if v_spread >= (case when s.state = 'trusted' or v_ver then (pol->'duplicate'->>'spread_places_trusted')::int else (pol->'duplicate'->>'spread_places')::int end) then v_reasons := array_append(v_reasons, 'repeat_spread'::text); end if;
    -- the same text from other accounts inside an hour
    select count(distinct r.author_user_id) into v_coord from public.research_contributions r
      where r.author_user_id is not null and r.author_user_id <> p_uid and r.deleted_at is null
        and r.created_at > now() - make_interval(mins => (pol->'duplicate'->>'coordinated_window_minutes')::int) and public.community_text_norm_v1(r.body) = v_norm;
    if char_length(v_norm) >= (pol->'duplicate'->>'coordinated_min_chars')::int and v_coord >= (pol->'duplicate'->>'coordinated_accounts')::int and not v_ver then v_reasons := array_append(v_reasons, 'coordinated_duplicate'::text); end if;
  end if;
  if not p_auto then return jsonb_build_object('decision', 'approve', 'reasons', to_jsonb(v_reasons)); end if;
  if p_action = 'edit' then select body into v_old from public.research_contributions where id = p_contribution; end if;
  if s.state <> 'trusted' and not v_ver then
    if s.state = 'review' then v_reasons := array_append(v_reasons, 'review_state'::text); end if;
    if public.community_link_text_v1(p_body) ~ '(https?:|www\.|(t|wa)\.me/|bit\.ly|[a-z0-9-]+\.(com|co\.il|org\.il|org|net|il|io|me|ly|tv|ru|info|xyz|app|dev|gl|be|to|shop|site|online|store|click|top|cc|tk|ws|co|us|uk|de|fr|biz|live|pro|vip|club|link|page|cloud|digital|space|website|tech)(/|(?![a-z0-9-])))' or p_body ~ '📎' then v_reasons := array_append(v_reasons, 'link'::text); end if;
    if v_len > (pol->'hold_signals'->>'long_chars')::int then v_reasons := array_append(v_reasons, 'long'::text); end if;
    if v_len >= (pol->'hold_signals'->>'low_diversity_min_len')::int
       and (select count(distinct ch)::numeric from regexp_split_to_table(v_norm, '') ch) / greatest(char_length(v_norm), 1) < (pol->'hold_signals'->>'low_diversity_ratio')::numeric then
      v_reasons := array_append(v_reasons, 'low_diversity'::text);
    end if;
    select created_at into v_created from public.users where id = p_uid;
    if p_action = 'create' and not exists (select 1 from public.research_contributions where author_user_id = p_uid)
       and v_created > now() - make_interval(secs => (pol->'hold_signals'->>'fast_start_seconds')::int) then v_reasons := array_append(v_reasons, 'fast_start'::text); end if;
  end if;
  if p_action = 'edit' and not v_ver and v_len > (pol->'hold_signals'->>'edit_growth_min_len')::int and v_len > char_length(coalesce(v_old, '')) * (pol->'hold_signals'->>'edit_growth_factor')::int then
    v_reasons := array_append(v_reasons, 'edit_growth'::text);
  end if;
  return jsonb_build_object('decision', case when cardinality(v_reasons) = 0 then 'approve' else 'hold' end, 'reasons', to_jsonb(v_reasons));
end $$;
revoke all on function public.community_trust_gate_v1(uuid, text, uuid, text, uuid, boolean) from public, anon, authenticated;

-- Records the decision after the row exists (this call commits with the write): held messages join the EXISTING review table; accepted writes
-- build trust and are the persisted evidence of flooding (reaching the hourly cap twice in a day suspends the account).
create function public.community_trust_record_v1(p_uid uuid, p_contribution uuid, p_decision jsonb, p_action text, p_auto boolean) returns void
language plpgsql security definer set search_path = pg_catalog, public as $$
declare
  v_reasons text[] := coalesce(array(select jsonb_array_elements_text(p_decision->'reasons')), '{}');
  pol jsonb := public.community_trust_policy_v1(); s public.community_account_standing_v1; lim jsonb; n60 int; v_touch int;
begin
  if coalesce(public.community_can_moderate_guests(), false) then return; end if;
  if p_decision->>'decision' = 'hold' then
    insert into public.community_guest_posts(contribution_id, kind, risk_codes) values (p_contribution, 'account_hold', v_reasons)
      on conflict (contribution_id) do update set kind = 'account_hold', risk_codes = excluded.risk_codes, reviewed_at = null, reviewed_by = null, created_at = now();
    perform public.community_trust_log_v1(p_uid, case when p_action = 'edit' then 'edit_hold' else 'hold' end, p_contribution, v_reasons);
  elsif p_action = 'create' and p_auto then
    update public.community_account_standing_v1 set clean_count = clean_count + 1, updated_at = now() where user_id = p_uid;
    perform public.community_trust_log_v1(p_uid, 'auto_approve', p_contribution, '{}');
  end if;
  if p_action = 'create' then
    select * into s from public.community_account_standing_v1 where user_id = p_uid;
    lim := pol->'rate'->(case when s.verified_at is not null then 'verified' when s.state in ('trusted','review') then s.state else 'probation' end);
    select count(*) into n60 from public.research_contributions where author_user_id = p_uid and created_at > now() - interval '1 hour';
    if n60 >= (lim->>'per_hour')::int then
      perform public.community_trust_log_v1(p_uid, 'cap_touch', p_contribution, array['hour_cap'], jsonb_build_object('messages_in_hour', n60));
      select count(*) into v_touch from public.community_account_events_v1 where user_id = p_uid and kind = 'cap_touch' and at > now() - interval '24 hours';
      if v_touch >= (pol->'suspend'->>'cap_touches_in_24h')::int then perform public.community_suspend_v1(p_uid, 'rate_flood'); end if;
    end if;
  end if;
end $$;
revoke all on function public.community_trust_record_v1(uuid, uuid, jsonb, text, boolean) from public, anon, authenticated;

-- ---------------------------------------------------------------- add_contribution: same signature, same behaviour, plus the gate (anchored replace on the LIVE definition)
do $patch$
declare v_def text := pg_get_functiondef('public.add_contribution(text,text,text,text,text,uuid,text,jsonb,text,text)'::regprocedure); v_new text;
  a1 text := E'  v_intent text := nullif(btrim(coalesce(p_intent,\'\')), \'\');\nbegin';
  a2 text := E'    v_status := case when v_intent = \'תגובה\' then \'approved\' else \'pending\' end;';
  a3 text := E'  returning id into new_id;\n';
begin
  if (length(v_def) - length(replace(v_def, a1, ''))) <> length(a1) or (length(v_def) - length(replace(v_def, a2, ''))) <> length(a2) or (length(v_def) - length(replace(v_def, a3, ''))) <> length(a3) then
    raise exception 'add_contribution anchors are not unique';
  end if;
  v_new := replace(v_def, a1, E'  v_intent text := nullif(btrim(coalesce(p_intent,\'\')), \'\');\n  v_decision jsonb;\nbegin');
  v_new := replace(v_new, a2, E'    if public.community_write_scope_v1(p_origin, p_parent_id) or (p_target_type = \'home\' and p_target_id = \'community\') then\n      v_decision := public.community_trust_gate_v1(v_uid, p_body, p_parent_id, \'create\', null, v_intent = \'תגובה\');\n      if v_decision->>\'decision\' = \'duplicate\' then return (v_decision->>\'existing_id\')::uuid; end if;\n    end if;\n    v_status := case when v_intent = \'תגובה\' and coalesce(v_decision->>\'decision\', \'approve\') = \'approve\' then \'approved\' else \'pending\' end;\n    perform set_config(\'community.account_hold\', case when v_decision->>\'decision\' = \'hold\' then \'1\' else \'\' end, true);');
  v_new := replace(v_new, a3, E'  returning id into new_id;\n\n  perform set_config(\'community.account_hold\', \'\', true);\n  if v_decision is not null then perform public.community_trust_record_v1(v_uid, new_id, v_decision, \'create\', v_intent = \'תגובה\'); end if;\n');
  execute v_new;
end $patch$;

-- community_edit_message: edits of approved messages pass the same gate (a probation edit that raises a risk signal returns the message to review).
do $patch$
declare v_def text := pg_get_functiondef('public.community_edit_message(uuid,text)'::regprocedure); v_new text;
  a1 text := E'  v_now timestamptz := now();\nbegin';
  a2 text := E'  insert into public.research_contribution_edits(contribution_id,body,edited_by,edited_at)';
  a3 text := E'  update public.research_contributions set body=v_body,edited_at=v_now,updated_at=v_now where id=p_id;';
begin
  if (length(v_def) - length(replace(v_def, a1, ''))) <> length(a1) or (length(v_def) - length(replace(v_def, a2, ''))) <> length(a2) or (length(v_def) - length(replace(v_def, a3, ''))) <> length(a3) then
    raise exception 'community_edit_message anchors are not unique';
  end if;
  v_new := replace(v_def, a1, E'  v_now timestamptz := now();\n  v_decision jsonb;\nbegin');
  v_new := replace(v_new, a2, E'  v_decision := public.community_trust_gate_v1(v_uid, v_body, v_row.parent_id, \'edit\', v_row.id, true);\n  if v_decision->>\'decision\' = \'duplicate\' then return v_row.edited_at; end if;\n  insert into public.research_contribution_edits(contribution_id,body,edited_by,edited_at)');
  v_new := replace(v_new, a3, E'  update public.research_contributions set body=v_body,edited_at=v_now,updated_at=v_now,status=case when v_decision->>\'decision\'=\'hold\' then \'pending\' else status end where id=p_id;\n  perform public.community_trust_record_v1(v_uid, p_id, v_decision, \'edit\', true);');
  execute v_new;
end $patch$;

-- Staff surface = the existing one. Same signatures, same columns: held account messages simply appear in the queue the panel already reads.
create or replace function public.community_guest_unreviewed(p_ids uuid[] default null::uuid[])
 returns table(id uuid, author_name text, body text, created_at timestamp with time zone, path uuid[])
 language sql stable security definer set search_path to 'public' as $function$
  select r.id, case when g.kind = 'account_hold' then coalesce(r.author_name, '') || ' · ממתינה לבחינה: ' || array_to_string(g.risk_codes, ',') else r.author_name end, r.body, g.created_at,
         (with recursive up as (
            select c.id, c.parent_id, array[c.id] as chain, 1 as depth
            from public.research_contributions c where c.id = r.id
            union all
            select p.id, p.parent_id, p.id || up.chain, up.depth + 1
            from public.research_contributions p join up on p.id = up.parent_id
            where up.depth < 30
          )
          select chain from up where parent_id is null limit 1) as path
  from public.community_guest_posts g
  join public.research_contributions r on r.id = g.contribution_id
  where public.community_can_moderate_guests()
    and g.reviewed_at is null
    and r.deleted_at is null
    and ((g.kind = 'guest' and r.status = 'approved') or (g.kind = 'account_hold' and r.status = 'pending'))
    and (p_ids is null or g.contribution_id = any(p_ids))
  order by g.created_at desc
  limit 200
$function$;

create or replace function public.community_guest_review(p_id uuid, p_action text)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare v_kind text; v_uid uuid; v_reviewed timestamptz; pol jsonb := public.community_trust_policy_v1(); s public.community_account_standing_v1;
begin
  if not public.community_can_moderate_guests() then raise exception 'not authorized'; end if;
  if p_action not in ('approve', 'hide') then raise exception 'bad action'; end if;
  select kind, reviewed_at into v_kind, v_reviewed from public.community_guest_posts where contribution_id = p_id for update;
  if not found then raise exception 'not_guest_post'; end if;
  -- F2 (independent review): a repeated click / retry on an already decided held message changes nothing (no extra strike, no extra release).
  if v_kind = 'account_hold' and v_reviewed is not null then return; end if;
  if v_kind = 'account_hold' then
    select author_user_id into v_uid from public.research_contributions where id = p_id;
    if p_action = 'approve' then
      update public.research_contributions set status = 'approved', updated_at = now() where id = p_id and status = 'pending' and deleted_at is null;
      if v_uid is not null then
        perform public.community_trust_log_v1(v_uid, 'staff_release', p_id, '{}');
        update public.community_account_standing_v1 set clean_count = clean_count + 1, staff_releases_in_row = staff_releases_in_row + 1, updated_at = now() where user_id = v_uid returning * into s;
        if s.state = 'review' and s.staff_releases_in_row >= (pol->'review'->>'staff_releases_to_leave')::int then
          update public.community_account_standing_v1 set state = 'probation', strikes = 0, updated_at = now() where user_id = v_uid;
          perform public.community_trust_log_v1(v_uid, 'state_change', null, array['left_review']);
        end if;
      end if;
    else
      update public.research_contributions set status = 'hidden', updated_at = now() where id = p_id and status = 'pending';
      if v_uid is not null then
        perform public.community_trust_log_v1(v_uid, 'staff_hide', p_id, '{}');
        update public.community_account_standing_v1 set strikes = strikes + 1, staff_releases_in_row = 0, updated_at = now() where user_id = v_uid returning * into s;
        if s.state in ('probation','trusted') and s.strikes >= (pol->'review'->>'strikes_to_review')::int then
          update public.community_account_standing_v1 set state = 'review', updated_at = now() where user_id = v_uid;
          perform public.community_trust_log_v1(v_uid, 'state_change', null, array['strikes_to_review']);
        end if;
      end if;
    end if;
  elsif p_action = 'hide' then
    update public.research_contributions set status = 'hidden', updated_at = now() where id = p_id;
  end if;
  update public.community_guest_posts set reviewed_at = now(), reviewed_by = auth.uid() where contribution_id = p_id;
end;
$function$;

-- Reports NEVER move an account to REVIEW by themselves (ZURIEL, 6.12.2026). Qualified, independent reports on several messages count only TOGETHER WITH the account's own persisted behavioural
-- record in the same window (>= report_corroborating_events of: hold, reject_duplicate, cap_touch - evidence written by the gate itself, not by reporters). A staff decision (hide / owner payload)
-- is the other route and does not depend on reports. Reports alone leave no trace on the account.
create function public.community_report_escalation_v1() returns trigger language plpgsql security definer set search_path = pg_catalog, public as $$
declare pol jsonb := public.community_trust_policy_v1(); v_author uuid; v_reporters int; v_msgs int; v_behaviour int; s public.community_account_standing_v1;
begin
  select author_user_id into v_author from public.research_contributions where id = new.message_id;
  -- v4: reports never touch a manually verified account (no state change, no log). Only an admin ends the verification.
  if exists (select 1 from public.community_account_standing_v1 where user_id = v_author and verified_at is not null) then return new; end if;
  if v_author is null then return new; end if;
  -- F1 (independent review): a report counts only if it is not dismissed, is not by the author, and its reporter is a QUALIFIED account (staff, or an account with
  -- enough older approved community messages). Fresh/anonymous sessions cannot move anyone to review. (Anonymous callers cannot write messages, so they never qualify.)
  select count(distinct c.reporter_id), count(distinct c.message_id) into v_reporters, v_msgs from public.community_reports c join public.research_contributions r on r.id = c.message_id
    where r.author_user_id = v_author and c.created_at > now() - make_interval(hours => (pol->'review'->>'report_window_hours')::int)
      and c.status <> 'dismissed' and c.reporter_id <> v_author
      and (exists (select 1 from public.users u where u.id = c.reporter_id and (u.role = 'admin' or u.community_moderator))
           or ((select u.created_at from public.users u where u.id = c.reporter_id) <= now() - make_interval(days => (pol->'review'->>'reporter_min_account_days')::int)
               and (select count(*) from public.research_contributions rr where rr.author_user_id = c.reporter_id and rr.status = 'approved' and rr.deleted_at is null
                 and rr.origin in ('openweb','community_2029') and rr.created_at < now() - make_interval(hours => (pol->'review'->>'reporter_min_age_hours')::int)) >= (pol->'review'->>'reporter_min_messages')::int));
  if v_reporters >= (pol->'review'->>'reporters')::int and v_msgs >= (pol->'review'->>'reported_messages')::int then
    select count(*) into v_behaviour from public.community_account_events_v1 where user_id = v_author and kind in ('hold','reject_duplicate','cap_touch')
      -- a hold caused ONLY by 'coordinated_duplicate' is caused by OTHER accounts' text, not by this account's own behaviour (a seeder could plant it): it is not evidence
      and (kind <> 'hold' or reasons && array['link','long','low_diversity','fast_start','repeat_spread','review_state']::text[])
      and at > now() - make_interval(hours => (pol->'review'->>'report_window_hours')::int);
  end if;
  if v_reporters >= (pol->'review'->>'reporters')::int and v_msgs >= (pol->'review'->>'reported_messages')::int and v_behaviour >= (pol->'review'->>'report_corroborating_events')::int then
    s := public.community_standing_v1(v_author);
    if s.state in ('probation','trusted') then
      update public.community_account_standing_v1 set state = 'review', staff_releases_in_row = 0, updated_at = now() where user_id = v_author;
      perform public.community_trust_log_v1(v_author, 'report_escalation', new.message_id, array['reports_with_behaviour'], jsonb_build_object('reporters', v_reporters, 'messages', v_msgs, 'behaviour_events', v_behaviour));
    end if;
  end if;
  return new;
end $$;
revoke all on function public.community_report_escalation_v1() from public, anon, authenticated;
create trigger trg_community_report_escalation_v1 after insert on public.community_reports for each row execute function public.community_report_escalation_v1();

-- Privacy: a reply HELD by the gate must not notify its parent's author before review (the notification carries a body snippet). Scoped by a transaction-local marker set only by add_contribution; every other pending reply behaves exactly as before. community_2029 replies already return early for non-approved rows.
do $patch$
declare v_def text := pg_get_functiondef('public.notify_on_contribution()'::regprocedure); v_new text;
  a1 text := E'  if NEW.parent_id is not null and coalesce(NEW.status,\'\') not in (\'hidden\',\'rejected\') then';
begin
  if (length(v_def) - length(replace(v_def, a1, ''))) <> length(a1) then raise exception 'notify_on_contribution anchor is not unique'; end if;
  v_new := replace(v_def, a1, E'  if NEW.parent_id is not null and coalesce(NEW.status,\'\') not in (\'hidden\',\'rejected\') and coalesce(current_setting(\'community.account_hold\', true), \'\') <> \'1\' then');
  execute v_new;
end $patch$;

-- ---------------------------------------------------------------- v4: manual verification (admin) in the EXISTING trust state and the EXISTING users admin screen
-- The admin screen (AdminGateUsers2029) lists users by e-mail (admin_users_overview, unchanged); these calls add the verification column to that list and toggle it.
create function public.admin_set_community_verified_v1(p_email text, p_verified boolean, p_note text default null) returns jsonb
language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_uid uuid; v_admin uuid := auth.uid(); s public.community_account_standing_v1; v_n int; v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if v_admin is null or not exists (select 1 from public.users where id = v_admin and role = 'admin') then raise exception 'admin only' using errcode = 'P0001'; end if;
  if v_email = '' or p_verified is null then raise exception 'bad_request' using errcode = 'P0001'; end if;
  select count(*), min(id::text)::uuid into v_n, v_uid from public.users where lower(btrim(email)) = v_email;
  if v_n <> 1 then raise exception 'user_not_found' using errcode = 'P0001'; end if;
  perform pg_advisory_xact_lock(hashtextextended('community_trust:' || v_uid::text, 1821));
  s := public.community_standing_v1(v_uid);
  if p_verified and s.verified_at is null then
    update public.community_account_standing_v1 set verified_at = now(), verified_by = v_admin, verified_note = left(nullif(btrim(coalesce(p_note, '')), ''), 200), updated_at = now() where user_id = v_uid returning * into s;
    perform public.community_trust_log_v1(v_uid, 'staff_verify', null, '{}', jsonb_build_object('by', v_admin));
  elsif not p_verified and s.verified_at is not null then
    update public.community_account_standing_v1 set verified_at = null, verified_by = null, verified_note = null, updated_at = now() where user_id = v_uid returning * into s;
    perform public.community_trust_log_v1(v_uid, 'staff_unverify', null, '{}', jsonb_build_object('by', v_admin));
  end if;
  return jsonb_build_object('email', v_email, 'verified', s.verified_at is not null, 'verified_at', s.verified_at);
end $$;
revoke all on function public.admin_set_community_verified_v1(text, boolean, text) from public, anon;
grant execute on function public.admin_set_community_verified_v1(text, boolean, text) to authenticated;

-- the verified list for the admin users screen (admin only; e-mail is shown to admins by admin_users_overview already)
create function public.admin_community_verification_v1() returns jsonb
language plpgsql security definer stable set search_path = pg_catalog, public as $$
begin
  if auth.uid() is null or not exists (select 1 from public.users where id = auth.uid() and role = 'admin') then raise exception 'admin only' using errcode = 'P0001'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('email', lower(btrim(u.email)), 'verified_at', s.verified_at, 'note', s.verified_note) order by s.verified_at desc)
    from public.community_account_standing_v1 s join public.users u on u.id = s.user_id where s.verified_at is not null), '[]'::jsonb);
end $$;
revoke all on function public.admin_community_verification_v1() from public, anon;
grant execute on function public.admin_community_verification_v1() to authenticated;

-- the public mark (same pattern as community_staff_user_ids_v1 behind the «צוות» chip): the ids of the members an admin verified. Ids only: no e-mail, no note, no date, no admin id.
-- The set is hand-picked by admins; capped at 2000 for safety (a silent truncation beyond that: documented). Ordered by id so the order reveals nothing about when members were verified.
create function public.community_verified_user_ids_v1() returns uuid[]
language sql security definer stable set search_path = pg_catalog, public as $$
  select coalesce(array(select s.user_id from public.community_account_standing_v1 s where s.verified_at is not null order by s.user_id limit 2000), '{}'::uuid[])
$$;
revoke all on function public.community_verified_user_ids_v1() from public;
grant execute on function public.community_verified_user_ids_v1() to anon, authenticated;

-- Grants of the five replaced functions must be exactly what they were (CREATE OR REPLACE keeps them); the new internal functions are not callable by API roles.
do $acl$
declare r record;
begin
  for r in select b.sig, b.acl as before, p.proacl::text as after from _acl_before_v1 b join pg_proc p on p.oid = b.sig::regprocedure where b.acl is distinct from p.proacl::text loop
    raise exception 'ACL changed for %: % -> %', r.sig, r.before, r.after;
  end loop;
  if (select count(*) from _acl_before_v1) <> 5 then raise exception 'expected 5 replaced functions'; end if;
  for r in select p.oid::regprocedure::text as sig from pg_proc p where p.pronamespace = 'public'::regnamespace
           and p.proname in ('community_trust_policy_v1','community_text_norm_v1','community_link_text_v1','community_trust_log_v1','community_standing_v1','community_suspend_v1','community_trust_gate_v1','community_trust_record_v1','community_report_escalation_v1','community_account_events_append_only_v1')
           and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')) loop
    raise exception 'internal function exposed to API roles: %', r.sig;
  end loop;
  if has_table_privilege('anon', 'public.community_account_standing_v1', 'select') or has_table_privilege('authenticated', 'public.community_account_standing_v1', 'select')
     or has_table_privilege('anon', 'public.community_account_events_v1', 'select') or has_table_privilege('authenticated', 'public.community_account_events_v1', 'select') then
    raise exception 'state tables exposed to API roles';
  end if;
end $acl$;
commit;
