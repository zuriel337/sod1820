-- Review only. Execute as postgres only after separate authorization.
begin;
set local lock_timeout='3s';
do $$
begin
 if current_user <> 'postgres' or not exists (
 select 1 from pg_proc where oid='public.research_level_of(uuid)'::regprocedure
 and md5(pg_get_functiondef(oid))='9fec65f3d2fa69aee6ca952fb7337332'
 and proowner='postgres'::regrole and proacl::text='{postgres=X/postgres,anon=X/postgres,authenticated=X/postgres}')
 or exists(select from pg_proc where pronamespace='public'::regnamespace and proname in ('writer_rank_public_337','writer_rank_self_337'))
 then raise exception '337 baseline mismatch'; end if;
end $$;
create function public.writer_rank_self_337() returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,pg_temp as $$
declare u uuid := auth.uid(); r jsonb;
begin
 if u is null then return null; end if;
 r := public.research_level_of(u);
 return jsonb_build_object('level',r->'level','label',r->'label');
exception when others then return null;
end $$;
create function public.writer_rank_public_337(p_key text) returns jsonb
language plpgsql stable security definer set search_path=pg_catalog,pg_temp as $$
declare u uuid; r jsonb;
begin
 if p_key is null or length(p_key) not between 1 and 160 or p_key='me'
 or p_key ~ '[^[:alnum:]_א-ת-]' then return '{"state":"not_found"}'; end if;
 begin
 select c.user_id into strict u from public.contributors c
 where c.active and not c.locked and not c.building
 and c.dossier_settings->>'visibility'='public'
 and case when p_key ~ '^[0-9]+$' then c.code=p_key else c.slug=p_key end;
 exception when no_data_found or too_many_rows then return '{"state":"not_found"}';
 end;
 if u is null then return '{"state":"unlinked"}'; end if;
 r := public.research_level_of(u);
 return jsonb_build_object('state','ready','level',r->'level','label',r->'label');
exception when others then return '{"state":"unavailable"}';
end $$;
revoke execute on function public.research_level_of(uuid), public.writer_rank_self_337(), public.writer_rank_public_337(text) from public,anon,authenticated,service_role;
grant execute on function public.writer_rank_self_337() to authenticated;
grant execute on function public.writer_rank_public_337(text) to anon;
do $$
begin
 if exists(select from pg_proc p cross join (values ('anon'),('authenticated'),('service_role')) x(role_name)
 where p.pronamespace='public'::regnamespace and p.proname in ('research_level_of','writer_rank_self_337','writer_rank_public_337')
 and has_function_privilege(role_name::name,p.oid,'execute') <>
 ((role_name='anon' and p.proname='writer_rank_public_337') or (role_name='authenticated' and p.proname='writer_rank_self_337')))
 then raise exception '337 effective privilege mismatch'; end if;
end $$;
commit;
