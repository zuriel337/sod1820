-- Rollback of 01-journeys.sql. NOT APPLIED. Needs its own exact approval.
-- Deletes no journey and no revision. All new doors are closed, so nothing stays public.
-- If a journey was ever published, its address and publication marks stay in the closed tables (with the account-erasure trigger), so applying again restores the same addresses.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';
do $guard$ begin
  if to_regprocedure('public.fn_research_path_publish_v1(uuid,integer,text,text,boolean,boolean,boolean)') is null then raise exception 'journeys_14a: not applied'; end if;
end $guard$;

drop function public.fn_research_path_public_v1(text);
drop function public.fn_research_path_library_v1(text,integer,integer,text,text,text);
drop function public.fn_research_path_fork_public_v1(text,text,text);
drop function public.fn_research_path_moderate_v1(text,text,uuid);
drop function public.fn_research_path_hide_v1(uuid);
drop function public.fn_research_path_publish_v1(uuid,integer,text,text,boolean,boolean,boolean);
drop function public.fn_research_path_revisions_v1(uuid,integer,integer,integer);
drop function public.fn_research_path_list_v1(integer,integer);
drop function public.fn_research_path_restore_v1(uuid,integer,integer,text);
drop function public.fn_research_path_save_revision_v1(uuid,jsonb,integer,text,jsonb,jsonb);
drop function public.fn_research_path_write_v1(uuid,jsonb,integer,text,jsonb,jsonb);
drop function public.fn_research_path_unpublish_v1(uuid,jsonb);
drop function public.fn_research_path_look_v1(uuid,integer);
drop function public.fn_research_path_place_v1(jsonb);
drop function public.fn_research_path_public_open_v1();
drop function public.fn_research_path_reused_key_v1(uuid,jsonb);
delete from public.site_flags where key = 'lock_journeys';
update public.system_suggestions set status = 'rejected', decided_at = now(), decision_note = 'journeys_14a rollback'
 where detector = 'journey_library_request' and status in ('pending', 'later');

do $data$
begin
  if exists (select 1 from public.research_paths where public_slug is not null or publication_withheld_at is not null)
     or exists (select 1 from public.research_path_revisions where access_scope = 'public') then
    raise notice 'journeys_14a: addresses exist; columns, table check, indexes and the erasure trigger are kept';
  else
    drop trigger trg_research_paths_owner_detached on public.research_paths;
    drop function public.fn_research_path_owner_detached_v1();
    drop function public.fn_research_path_resolve_request_v1(uuid,text);
    drop function public.fn_research_path_public_steps_v1(jsonb);
    alter table public.research_path_revisions drop constraint research_path_revisions_public_ck;
    drop function public.fn_research_path_publishable_v1(jsonb,jsonb);
    drop function public.fn_research_path_life_trace_v1(jsonb);
    drop index public.research_path_revisions_one_public_uq, public.research_path_revisions_public_date_idx, public.research_path_revisions_public_steps_idx;
    alter table public.research_paths drop column public_slug, drop column publication_withheld_at;   -- also drops research_paths_public_slug_uq
  end if;
end
$data$;
notify pgrst, 'reload schema';
commit;
