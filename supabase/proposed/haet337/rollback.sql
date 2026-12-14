-- Removes only this writer. Preserve existing notices, expiry and passive audit.
begin;
set local lock_timeout='3s';
set local search_path=pg_catalog,public;
do $guard$
begin
 if (select md5(prosrc) from pg_proc where oid='public.sys_haet_notice_v1(uuid,uuid,text,uuid,jsonb)'::regprocedure
     and not prosecdef and proconfig=array['search_path=pg_catalog']) is distinct from 'c0c7200fee9c38a0bbf2599fcb1fab0a'
 then raise exception 'haet_rollback_drift'; end if;
end $guard$;
drop function public.sys_haet_notice_v1(uuid,uuid,text,uuid,jsonb) restrict;
notify pgrst,'reload schema';
commit;
