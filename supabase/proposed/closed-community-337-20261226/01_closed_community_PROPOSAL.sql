-- PROPOSAL ONLY — NOT APPLIED. Needs ZURIEL's explicit approval (CLAUDE.md §0.4).
-- A closed community inside the palace: a registered account plus the community password, enforced by the server.
-- Nothing is deleted. Rollback: ROLLBACK_closed_community.sql
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.closed_communities(
  channel text primary key, title text not null, password_hash text, password_version int not null default 1);
create table if not exists public.closed_community_members(
  channel text not null references public.closed_communities(channel), user_id uuid not null,
  password_version int not null, joined_at timestamptz not null default now(), revoked_at timestamptz,
  primary key(channel, user_id));
create table if not exists public.closed_community_attempts(
  user_id uuid not null, channel text not null, at timestamptz not null default now());
alter table public.closed_communities enable row level security;
alter table public.closed_community_members enable row level security;
alter table public.closed_community_attempts enable row level security;
revoke all on public.closed_communities, public.closed_community_members, public.closed_community_attempts from anon, authenticated;

create or replace function public.closed_community_admin_v1() returns boolean
language sql stable security definer set search_path to 'public','pg_temp' as $$
  select exists(select 1 from public.users u where u.id = auth.uid() and u.role = 'admin') $$;

create or replace function public.closed_community_can_read_v1(p_channel text) returns boolean
language sql stable security definer set search_path to 'public','pg_temp' as $$
  select auth.uid() is not null and (public.closed_community_admin_v1() or exists(
    select 1 from public.closed_community_members m join public.closed_communities c on c.channel = m.channel
     where m.channel = p_channel and m.user_id = auth.uid() and m.revoked_at is null and m.password_version = c.password_version)) $$;

create or replace function public.closed_community_is_closed_v1(p_channel text) returns boolean
language sql stable security definer set search_path to 'public','pg_temp' as $$
  select exists(select 1 from public.closed_communities where channel = p_channel) $$;

create or replace function public.closed_community_set_password_v1(p_channel text, p_password text) returns void
language plpgsql security definer set search_path to 'public','extensions','pg_temp' as $$
begin
  if not public.closed_community_admin_v1() then raise exception 'forbidden' using errcode = '42501'; end if;
  if char_length(coalesce(p_password, '')) < 8 then raise exception 'password_too_short'; end if;
  update public.closed_communities set password_hash = crypt(p_password, gen_salt('bf', 10)),
    password_version = password_version + 1 where channel = p_channel;
end $$;

-- Five wrong tries in fifteen minutes stop the account. The answer is the same for a wrong password and an unknown community.
create or replace function public.closed_community_join_v1(p_channel text, p_password text) returns boolean
language plpgsql security definer set search_path to 'public','extensions','pg_temp' as $$
declare c record;
begin
  if auth.uid() is null then raise exception 'sign_in_required' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('closed_join:' || auth.uid()::text, 0));
  if (select count(*) from public.closed_community_attempts where user_id = auth.uid() and at > now() - interval '15 minutes') >= 5 then
    return false; end if;
  select * into c from public.closed_communities where channel = p_channel;
  if c.password_hash is null or c.password_hash <> crypt(coalesce(p_password, ''), c.password_hash) then
    insert into public.closed_community_attempts(user_id, channel) values (auth.uid(), p_channel);
    return false;
  end if;
  insert into public.closed_community_members(channel, user_id, password_version) values (p_channel, auth.uid(), c.password_version)
    on conflict (channel, user_id) do update set password_version = excluded.password_version, joined_at = now()
    where closed_community_members.revoked_at is null;
  return public.closed_community_can_read_v1(p_channel);
end $$;

-- The one reader of a closed community: messages, their original thread parent and whether there is media.
create or replace function public.closed_community_messages_v1(p_channel text, p_limit int default 30, p_before timestamptz default null, p_search text default null)
returns table(id uuid, body text, created_at timestamptz, parent_id uuid, has_media boolean)
language plpgsql stable security definer set search_path to 'public','pg_temp' as $$
begin
  if not public.closed_community_is_closed_v1(p_channel) or not public.closed_community_can_read_v1(p_channel) then
    raise exception 'forbidden' using errcode = '42501'; end if;
  return query
    select cu.id, cu.text, cu.created_at, par.id, cu.image_url is not null
      from public.channel_updates cu
      left join public.channel_update_group_proof pf on pf.update_id = cu.id
      left join public.channel_updates par on par.channel = cu.channel and par.ext_msg_id = pf.quoted_parent_ext_msg_id
     where cu.channel = p_channel and cu.status in ('intake', 'live') and cu.private_reason is null and pf.held_at is null
       and (p_before is null or cu.created_at < p_before)
       and (p_search is null or position(p_search in cu.text) > 0)
     order by cu.created_at desc, cu.id limit greatest(1, least(coalesce(p_limit, 30), 40));
end $$;

revoke all on function public.closed_community_admin_v1(), public.closed_community_can_read_v1(text), public.closed_community_is_closed_v1(text),
  public.closed_community_set_password_v1(text, text), public.closed_community_join_v1(text, text),
  public.closed_community_messages_v1(text, int, timestamptz, text) from public, anon;
grant execute on function public.closed_community_can_read_v1(text), public.closed_community_set_password_v1(text, text),
  public.closed_community_join_v1(text, text), public.closed_community_messages_v1(text, int, timestamptz, text) to authenticated;
grant execute on function public.closed_community_is_closed_v1(text), public.closed_community_can_read_v1(text) to anon, authenticated;

-- Nothing of a closed community is ever public: a stored row cannot become live or open to the public readers and gates.
-- (The automatic gematria gate and the World readers both require group_source_intake_public = true.)
create or replace function public.closed_community_seal_v1() returns trigger
language plpgsql security definer set search_path to 'public','pg_temp' as $$
begin
  if public.closed_community_is_closed_v1(new.channel) then
    new.group_source_intake_public := false;
    if new.status = 'live' then new.status := 'intake'; end if;
  end if;
  return new;
end $$;
drop trigger if exists zz_closed_community_seal on public.channel_updates;
create trigger zz_closed_community_seal before insert or update on public.channel_updates
  for each row execute function public.closed_community_seal_v1();

-- Second wall: even a row that slipped to live is not readable from the table by anyone who is not a member.
drop policy if exists cu_closed_community on public.channel_updates;
create policy cu_closed_community on public.channel_updates as restrictive for select
  using (not public.closed_community_is_closed_v1(channel) or public.closed_community_can_read_v1(channel));

-- Blaze 888 (ZURIEL 26.12.2026). The password is set afterwards by an admin, never in a file.
insert into public.closed_communities(channel, title) values ('blaze-888', 'בלייז 888') on conflict (channel) do nothing;
update public.channel_updates set group_source_intake_public = false where channel = 'blaze-888' and group_source_intake_public is true;
-- The standing publication permission does not apply inside a closed community.
update public.researcher_publish_grants set revoked_at = now() where channel = 'blaze-888' and revoked_at is null;
