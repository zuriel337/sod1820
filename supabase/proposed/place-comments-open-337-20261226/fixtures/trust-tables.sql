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
