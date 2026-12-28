-- PROPOSED, NOT APPLIED (foundation 21, ZURIEL 337). The person's display choices follow the account.
-- One owner: public.profiles. It already holds one private row per account (owner-only read), a display preference (hidden_widgets),
-- and is already part of export_my_data_v1 and delete_my_account. No new table and no new policy.
begin;
set local lock_timeout = '5s';

alter table public.profiles add column display jsonb not null default '{}'::jsonb;

-- Writes only the caller's own row, and only the choices that were sent: two devices that change two different choices both keep theirs.
create function public.set_my_display_v1(p_display jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  u uuid := auth.uid(); saved jsonb;
begin
  if u is null then raise exception 'DISPLAY_SIGN_IN_REQUIRED' using errcode = '42501'; end if;
  if jsonb_typeof(p_display) is distinct from 'object' then raise exception 'DISPLAY_INVALID' using errcode = '22023'; end if;
  if octet_length(p_display::text) > 1024 or exists (
    select 1 from jsonb_each(p_display) as choice(key, value)
    where choice.key !~ '^[a-z]{2,20}$'
       or jsonb_typeof(choice.value) not in ('string', 'boolean', 'number')
       or octet_length(choice.value::text) > 26
  ) then raise exception 'DISPLAY_INVALID' using errcode = '22023'; end if;
  insert into public.profiles as p (user_id, display) values (u, p_display)
    on conflict (user_id) do update set display = p.display || excluded.display
    returning p.display into saved;
  if octet_length(saved::text) > 2048 then raise exception 'DISPLAY_INVALID' using errcode = '22023'; end if;
  return saved;
end;
$function$;

revoke all on function public.set_my_display_v1(jsonb) from public, anon;
grant execute on function public.set_my_display_v1(jsonb) to authenticated, service_role;
commit;
