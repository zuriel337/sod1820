-- PROPOSAL ONLY. Not applied. Needs ZURIEL's exact approval (CLAUDE.md §0.4) and traffic_intelligence_law v19.
-- Opt-in live activity stream for the living palace (ZURIEL 2.1.2027; 12fd4ceb, 444bad07, a8fc54b2).
-- Nothing here reads search_log, events or any history. Nothing is open until enable.sql is run as a separate step.
-- A participant is anonymous to every viewer; the server keeps the account id privately so its owner can remove items.
begin;

do $guard$
begin
  if to_regprocedure('public.els_text_looks_sensitive(text)') is null or to_regprocedure('public.rd_is_admin()') is null
     or to_regclass('public.community_account_standing_v1') is null or to_regclass('public.contributors') is null
     or to_regclass('public.gematria_words') is null or to_regclass('public.users') is null
     or to_regclass('public.topic_cards_public') is null then
    raise exception 'living palace: a dependency is missing';
  end if;
end $guard$;

create table if not exists public.live_participation_config (
  id boolean primary key default true check (id),
  enabled boolean not null default false,
  phrase_mode text not null default 'filtered' check (phrase_mode in ('filtered', 'published_only')),
  window_hours integer not null default 24 check (window_hours between 1 and 168),
  per_hour integer not null default 30 check (per_hour between 1 and 600),
  min_gap_seconds integer not null default 10 check (min_gap_seconds between 0 and 3600),
  max_length integer not null default 60 check (max_length between 1 and 120),
  books jsonb not null default '{}'::jsonb check (jsonb_typeof(books) = 'object') -- address -> public title; only these books may be shared
);
insert into public.live_participation_config (id) values (true) on conflict (id) do nothing;

-- Terms that may never be shown (a protected family name, for example). The values are loaded outside the repository.
create table if not exists public.live_participation_blocked_terms (term text primary key check (btrim(term) <> ''));

create table if not exists public.live_participation_consent (
  user_id uuid primary key references public.users(id) on delete cascade,
  mode text not null check (mode in ('name', 'anonymous')),
  active boolean not null,
  consent_version integer not null,
  joined_at timestamptz not null default now(),
  stopped_at timestamptz
);

create table if not exists public.live_participation_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  action text not null check (action in ('calculator_compute', 'number_open', 'cipher_search', 'hall_run', 'book_open', 'topic_open')),
  room text not null check (room in ('calculator', 'number', 'els', 'heichal', 'books', 'topic')),
  label text,
  masked boolean not null default false,
  number integer,
  ref text,
  shown_name text,
  created_at timestamptz not null default now(),
  removed_at timestamptz,
  removed_by text check (removed_by in ('self', 'admin'))
);
create index if not exists live_participation_items_recent on public.live_participation_items (created_at desc) where removed_at is null;
create index if not exists live_participation_items_room on public.live_participation_items (room, created_at desc) where removed_at is null;
create index if not exists live_participation_items_owner on public.live_participation_items (user_id, created_at desc);

-- No client reads or writes a table directly: everything goes through the functions below.
alter table public.live_participation_config enable row level security;
alter table public.live_participation_blocked_terms enable row level security;
alter table public.live_participation_consent enable row level security;
alter table public.live_participation_items enable row level security;
revoke all on public.live_participation_config, public.live_participation_blocked_terms,
  public.live_participation_consent, public.live_participation_items from public, anon, authenticated;

-- One spelling for comparison: no points or invisible marks, no punctuation or spaces, final letters as regular letters.
create or replace function public.live_participation_plain(p_text text)
returns text language sql immutable set search_path = pg_catalog, public as $$
  select translate(regexp_replace(lower(coalesce(p_text, '')), '[^א-תa-z0-9]', '', 'g'), 'ךםןףץ', 'כמנפצ');
$$;

-- Doubt counts as personal.
create or replace function public.live_participation_is_personal(p_text text, p_max integer)
returns boolean language sql stable security definer set search_path = pg_catalog, public as $$
  select char_length(p_text) > p_max
      or array_length(regexp_split_to_array(p_text, '\s+'), 1) > 8
      or public.els_text_looks_sensitive(p_text)
      or regexp_replace(p_text, '[^0-9]', '', 'g') ~ '[0-9]{6,}'
      or p_text ~ '\d{1,2}\s*[./-]\s*\d{1,2}\s*[./-]\s*\d{2,4}'
      or p_text ~ '\d{4}-\d{2}-\d{2}'
      or p_text ~ '(^|\s)(רחוב|רח''|שדרות|שכונת|דירה|כניסה|ת\.ז|ת"ז|תעודת זהות|טלפון|נייד|פלאפון|מייל|כתובת|סיסמה|סיסמא)(\s|:|$)'
      or exists (select 1 from public.live_participation_blocked_terms b
                 where public.live_participation_plain(b.term) <> ''
                   and position(public.live_participation_plain(b.term) in public.live_participation_plain(p_text)) > 0);
$$;

-- The public name the site already shows for this account. Never the private full name.
create or replace function public.live_participation_public_name(p_uid uuid)
returns text language plpgsql stable security definer set search_path = pg_catalog, public as $$
declare n text;
begin
  select coalesce(
    (select nullif(btrim(c.display_name), '') from public.contributors c
       where c.user_id = p_uid and coalesce(btrim(c.display_name), '') <> '' order by c.created_at limit 1),
    (select nullif(btrim(u.display_name), '') from public.users u where u.id = p_uid)) into n;
  if n is null or public.live_participation_is_personal(n, 40) then return null; end if;
  return n;
end $$;

-- Open only when switched on and the protected terms are loaded.
create or replace function public.live_participation_open()
returns boolean language sql stable security definer set search_path = pg_catalog, public as $$
  select coalesce((select enabled from public.live_participation_config where id), false)
     and exists (select 1 from public.live_participation_blocked_terms);
$$;

create or replace function public.live_participation_state_v1()
returns jsonb language sql stable security definer set search_path = pg_catalog, public as $$
  select jsonb_build_object(
    'open', public.live_participation_open(),
    'consent_version', 1,
    'joined', coalesce((select active from public.live_participation_consent where user_id = auth.uid()), false),
    'mode', (select mode from public.live_participation_consent where user_id = auth.uid() and active),
    'public_name', case when auth.uid() is null then null else public.live_participation_public_name(auth.uid()) end);
$$;

create or replace function public.live_participation_join_v1(p_mode text, p_consent_version integer)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'sign_in_required' using errcode = '42501'; end if;
  if not public.live_participation_open() then raise exception 'closed'; end if;
  if p_consent_version is distinct from 1 then raise exception 'consent_version'; end if;
  if p_mode is null or p_mode not in ('name', 'anonymous') then raise exception 'mode'; end if;
  if p_mode = 'name' and public.live_participation_public_name(uid) is null then raise exception 'no_public_name'; end if;
  insert into public.live_participation_consent (user_id, mode, active, consent_version, joined_at, stopped_at)
  values (uid, p_mode, true, p_consent_version, now(), null)
  on conflict (user_id) do update set mode = excluded.mode, active = true, consent_version = excluded.consent_version,
    joined_at = case when live_participation_consent.active then live_participation_consent.joined_at else now() end, stopped_at = null;
  -- Choosing anonymity also takes the name off what was already shown.
  if p_mode = 'anonymous' then update public.live_participation_items set shown_name = null where user_id = uid; end if;
  return public.live_participation_state_v1();
end $$;

create or replace function public.live_participation_stop_v1(p_hide_past boolean default true)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'sign_in_required' using errcode = '42501'; end if;
  update public.live_participation_consent set active = false, stopped_at = now() where user_id = uid;
  if coalesce(p_hide_past, true) then
    update public.live_participation_items set removed_at = now(), removed_by = 'self' where user_id = uid and removed_at is null;
  end if;
  return public.live_participation_state_v1();
end $$;

-- One completed action. p_private is the "private research" switch: when it is on, nothing is kept.
create or replace function public.live_participation_publish_v1(
  p_action text, p_text text default null, p_number integer default null, p_ref text default null, p_private boolean default false)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare uid uuid := auth.uid(); cfg public.live_participation_config; c public.live_participation_consent;
  t text; v_room text; v_label text; v_masked boolean := false; v_number integer; v_ref text; v_id uuid;
begin
  if uid is null then return jsonb_build_object('published', false, 'reason', 'sign_in'); end if;
  if coalesce(p_private, true) then return jsonb_build_object('published', false, 'reason', 'private'); end if;
  if not public.live_participation_open() then return jsonb_build_object('published', false, 'reason', 'closed'); end if;
  -- The lock serializes one account, so the limits hold under parallel calls.
  select * into c from public.live_participation_consent where user_id = uid for update;
  if not found or not c.active then return jsonb_build_object('published', false, 'reason', 'not_joined'); end if;
  if exists (select 1 from public.community_account_standing_v1 s
             where s.user_id = uid and s.state = 'suspended' and coalesce(s.suspended_until, 'infinity') > now()) then
    return jsonb_build_object('published', false, 'reason', 'suspended');
  end if;
  select * into cfg from public.live_participation_config where id;

  v_room := case p_action when 'calculator_compute' then 'calculator' when 'number_open' then 'number' when 'cipher_search' then 'els'
    when 'hall_run' then 'heichal' when 'book_open' then 'books' when 'topic_open' then 'topic' end;
  if v_room is null then return jsonb_build_object('published', false, 'reason', 'action'); end if;

  if p_action in ('calculator_compute', 'cipher_search', 'hall_run') then
    t := btrim(regexp_replace(coalesce(p_text, ''), '\s+', ' ', 'g'));
    if t = '' or t !~ '[א-תA-Za-z0-9]' then return jsonb_build_object('published', false, 'reason', 'empty'); end if;
    if public.live_participation_is_personal(t, cfg.max_length) then v_masked := true;
    elsif cfg.phrase_mode = 'published_only' and not exists (
      select 1 from public.gematria_words g where g.phrase = t and g.is_published and g.is_verified) then v_masked := true;
    else v_label := t; end if;
  elsif p_action = 'number_open' then
    if p_number is null or p_number not between 1 and 9999999 then return jsonb_build_object('published', false, 'reason', 'number'); end if;
    v_number := p_number;
  else
    -- A book or a topic is shared only when it is public; the title shown comes from the server, never from the browser.
    if p_action = 'topic_open' then
      select t2.title into v_label from public.topic_cards_public t2 where t2.slug = p_ref limit 1;
    else
      v_label := cfg.books ->> p_ref;
    end if;
    if v_label is null then return jsonb_build_object('published', false, 'reason', 'ref'); end if;
    v_ref := p_ref;
  end if;

  if (select count(*) from public.live_participation_items where user_id = uid and created_at > now() - interval '1 hour') >= cfg.per_hour
     or exists (select 1 from public.live_participation_items where user_id = uid and created_at > now() - make_interval(secs => cfg.min_gap_seconds)) then
    return jsonb_build_object('published', false, 'reason', 'rate');
  end if;
  if exists (select 1 from public.live_participation_items i where i.user_id = uid and i.action = p_action and not v_masked
             and i.label is not distinct from v_label and i.number is not distinct from v_number and i.ref is not distinct from v_ref
             and i.removed_at is null and i.created_at > now() - interval '10 minutes') then
    return jsonb_build_object('published', false, 'reason', 'repeat');
  end if;

  insert into public.live_participation_items (user_id, action, room, label, masked, number, ref, shown_name)
  values (uid, p_action, v_room, v_label, v_masked, v_number, v_ref,
          case when c.mode = 'name' then public.live_participation_public_name(uid) end)
  returning id into v_id;
  return jsonb_build_object('published', true, 'id', v_id, 'masked', v_masked);
end $$;

-- The stream. No account id ever leaves. Times are to the minute, so two anonymous items are harder to tie together.
create or replace function public.live_participation_feed_v1(p_room text default null, p_limit integer default 30, p_before timestamptz default null)
returns table (id uuid, action text, room text, label text, masked boolean, number integer, ref text, shown_name text, at timestamptz, mine boolean)
language sql stable security definer set search_path = pg_catalog, public as $$
  select i.id, i.action, i.room, i.label, i.masked, i.number, i.ref, i.shown_name, date_trunc('minute', i.created_at),
         coalesce(i.user_id = auth.uid(), false)
  from public.live_participation_items i, public.live_participation_config cfg
  where cfg.id and public.live_participation_open()
    and i.removed_at is null
    and i.created_at > now() - make_interval(hours => cfg.window_hours)
    and (p_room is null or i.room = p_room)
    and (p_before is null or date_trunc('minute', i.created_at) < p_before)
    -- A term blocked after it was published hides the item.
    and (i.label is null or not public.live_participation_is_personal(i.label, cfg.max_length))
  order by i.created_at desc
  limit least(greatest(coalesce(p_limit, 30), 1), 100);
$$;

create or replace function public.live_participation_remove_v1(p_id uuid)
returns boolean language plpgsql security definer set search_path = pg_catalog, public as $$
declare uid uuid := auth.uid(); n integer;
begin
  if uid is null then raise exception 'sign_in_required' using errcode = '42501'; end if;
  update public.live_participation_items set removed_at = now(), removed_by = case when user_id = uid then 'self' else 'admin' end
  where id = p_id and removed_at is null and (user_id = uid or public.rd_is_admin());
  get diagnostics n = row_count;
  return n = 1;
end $$;

revoke all on function public.live_participation_plain(text), public.live_participation_is_personal(text, integer),
  public.live_participation_public_name(uuid), public.live_participation_open(), public.live_participation_state_v1(),
  public.live_participation_join_v1(text, integer), public.live_participation_stop_v1(boolean),
  public.live_participation_publish_v1(text, text, integer, text, boolean), public.live_participation_feed_v1(text, integer, timestamptz),
  public.live_participation_remove_v1(uuid) from public, anon, authenticated;
grant execute on function public.live_participation_state_v1(), public.live_participation_feed_v1(text, integer, timestamptz) to anon, authenticated;
grant execute on function public.live_participation_join_v1(text, integer), public.live_participation_stop_v1(boolean),
  public.live_participation_publish_v1(text, text, integer, text, boolean), public.live_participation_remove_v1(uuid) to authenticated;

commit;
