-- LOCAL THROWAWAY DATABASE ONLY. A stand-in for the parts of the production schema the lease functions touch. Everything below was read from the live project, read-only, on 4.12.2026:
-- the columns and CHECK constraints of public.work_log, its two unique partial indexes, RLS enabled (not forced), the table owner, the grants (authenticated: SELECT; service_role: all), and the
-- FOUR production triggers with their function bodies copied verbatim (work_log_dispatch_prepare, work_log_gpt_delivery_stop_v17, work_log_dispatch_after_write, work_log_dispatch_gpt_after_write).
-- The two functions those triggers may call (agent_dispatch_emit, agent_dispatch_emit_gpt) are REPLACED by recorders that write public.emit_log: a test can then prove that no lease row ever causes a dispatch.
-- NOT reproduced: pg_cron/pg_net jobs, other tables, the real agent_dispatch_* bodies. The same checks must run on a Supabase branch database (see README, step 2).
create role anon nologin; create role authenticated nologin; create role service_role nologin; create role authenticator noinherit nologin;
create table public.work_log (
  id uuid primary key default gen_random_uuid(), session_date date default current_date, topic text, numbers text[], what_we_did text, status text, open_threads text,
  created_at timestamptz default now(), archived boolean not null default false, superseded_by_id uuid references public.work_log(id) on delete set null, task_key text, from_actor text, to_actor text,
  assignment_mode text, assignment_scope text, primary_owner text, release_authorization_state text, parent_assignment_id uuid references public.work_log(id), dispatch_kind text, dispatch_state text,
  dispatch_context jsonb default '{}'::jsonb, dispatch_attempts integer default 0, dispatch_next_attempt_at timestamptz, dispatch_lease_owner text, dispatch_lease_expires_at timestamptz, dispatch_last_error text,
  dispatch_last_request_id bigint, dispatch_last_emitted_at timestamptz, dispatch_completed_at timestamptz, dispatch_session_id text, dispatch_session_url text, dispatch_response_at timestamptz,
  constraint work_log_assignment_mode_ck check (assignment_mode is null or assignment_mode in ('READ_ONLY','WRITE')),
  constraint work_log_dispatch_attempts_ck check (dispatch_attempts is null or (dispatch_attempts >= 0 and dispatch_attempts <= 20)),
  constraint work_log_dispatch_kind_ck check (dispatch_kind is null or dispatch_kind in ('ASSIGNMENT','RESULT_WAKE')),
  constraint work_log_dispatch_state_ck check (dispatch_state is null or dispatch_state in ('QUEUED','FIRE_REQUESTED','SESSION_STARTED','CLAIMED','RETRY_WAIT','DEFERRED','FAILED','CANCELLED','COMPLETED')),
  constraint work_log_from_actor_ck check (from_actor is null or from_actor in ('GPT','CLAUDE','ZURIEL')),
  constraint work_log_to_actor_ck check (to_actor is null or to_actor in ('GPT','CLAUDE','ZURIEL')),
  constraint work_log_no_self_supersede check (superseded_by_id is null or superseded_by_id <> id));
create index work_log_task_key_idx on public.work_log (task_key, created_at desc) where task_key is not null;
create index work_log_parent_assignment_idx on public.work_log (parent_assignment_id) where parent_assignment_id is not null;
create unique index work_log_assignment_idempotency_uidx on public.work_log (task_key, to_actor, dispatch_kind) where task_key is not null and to_actor is not null and dispatch_kind = 'ASSIGNMENT';
create unique index work_log_one_active_writer_scope_uidx on public.work_log (lower(assignment_scope)) where assignment_scope is not null and assignment_mode = 'WRITE' and dispatch_kind = 'ASSIGNMENT' and archived = false and superseded_by_id is null and coalesce(dispatch_state,'QUEUED') <> all (array['FAILED','CANCELLED','COMPLETED']);
alter table public.work_log enable row level security;
revoke all on public.work_log from public;
grant select on public.work_log to authenticated; grant all on public.work_log to service_role;
create table public.emit_log (n bigserial primary key, fn text, row_id uuid, at timestamptz default clock_timestamp());
create function public.agent_dispatch_emit(p_id uuid) returns void language sql as $$ insert into public.emit_log (fn, row_id) values ('agent_dispatch_emit', p_id) $$;
create function public.agent_dispatch_emit_gpt(p_id uuid) returns void language sql as $$ insert into public.emit_log (fn, row_id) values ('agent_dispatch_emit_gpt', p_id) $$;
CREATE OR REPLACE FUNCTION public.work_log_dispatch_after_write() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
begin
  if new.to_actor in ('GPT','CLAUDE') and new.dispatch_state in ('QUEUED','RETRY_WAIT') and coalesce(new.dispatch_next_attempt_at,now())<=now() then perform public.agent_dispatch_emit(new.id); end if; return null;
end $function$;
CREATE OR REPLACE FUNCTION public.work_log_dispatch_gpt_after_write() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
begin
  if new.to_actor='GPT' and new.dispatch_kind='RESULT_WAKE' and coalesce(new.assignment_mode,'READ_ONLY')='READ_ONLY' and new.dispatch_state in ('QUEUED','RETRY_WAIT') and coalesce(new.dispatch_next_attempt_at,now()) <= now() then perform public.agent_dispatch_emit_gpt(new.id); end if;
  return null;
end;
$function$;
CREATE OR REPLACE FUNCTION public.work_log_dispatch_prepare() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
declare
  v_match text[];
  v_claimable boolean;
begin
  if tg_op='INSERT' then
    if new.task_key is null then
      v_match:=regexp_match(coalesce(new.topic,''),'task=([^ ]+)');
      if v_match is not null then new.task_key:=v_match[1]; end if;
    end if;
    if new.from_actor is null then
      v_match:=regexp_match(coalesce(new.topic,''),'(^| )FROM=(GPT|CLAUDE|ZURIEL)( |$)');
      if v_match is not null then new.from_actor:=v_match[2]; end if;
    end if;
    if new.to_actor is null then
      v_match:=regexp_match(coalesce(new.topic,''),'(^| )TO=(GPT|CLAUDE)( |$)');
      if v_match is not null then new.to_actor:=v_match[2]; end if;
    end if;
    if new.assignment_scope is null and new.task_key is not null then new.assignment_scope:=new.task_key; end if;
    if new.assignment_mode is not null then new.assignment_mode:=upper(new.assignment_mode);
    elsif coalesce(new.status,'') ~* '(READ_ONLY|SPECIALIST|CHALLENGE)' then new.assignment_mode:='READ_ONLY';
    elsif coalesce(new.status,'') ~* '(CLAIMED_WRITE|WRITE_SCOPE|ASSIGNED_WRITE)' then new.assignment_mode:='WRITE'; end if;
    v_claimable:=coalesce(new.status,'') ~* '(QUEUED|ASSIGNED|ACK_REQUIRED|WAITING_SPECIALIST)';
    if new.dispatch_kind is null and new.task_key is not null and new.to_actor in ('GPT','CLAUDE') and v_claimable then new.dispatch_kind:='ASSIGNMENT'; end if;
    if new.dispatch_kind='ASSIGNMENT' and new.assignment_mode is null then new.assignment_mode:='READ_ONLY'; end if;
  else
    if new.assignment_mode is not null then new.assignment_mode:=upper(new.assignment_mode); end if;
  end if;
  if new.dispatch_kind in ('ASSIGNMENT','RESULT_WAKE') and new.to_actor in ('GPT','CLAUDE') and new.dispatch_state is null then
    new.dispatch_state:='QUEUED';
    new.dispatch_next_attempt_at:=coalesce(new.dispatch_next_attempt_at,now());
  end if;
  new.dispatch_context:=coalesce(new.dispatch_context,'{}'::jsonb);
  new.dispatch_attempts:=coalesce(new.dispatch_attempts,0);
  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.work_log_gpt_delivery_stop_v17() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $function$
BEGIN
 IF NEW.to_actor='GPT' AND (TG_OP='INSERT' OR NEW.dispatch_state IN ('QUEUED','RETRY_WAIT')) THEN
  NEW.dispatch_context:=coalesce(NEW.dispatch_context,'{}'::jsonb)||jsonb_build_object('original_to_actor','GPT','delivery_disabled_by','ZURIEL_V17','gpt_ack_required',false);
  NEW.to_actor:='ZURIEL';
  NEW.dispatch_kind:=NULL;
  NEW.dispatch_state:=NULL;
  NEW.dispatch_next_attempt_at:=NULL;
  NEW.dispatch_last_error:='GPT_DELIVERY_DISABLED_BY_ZURIEL_V17_PASSIVE_REPORT';
 END IF;
 RETURN NEW;
END $function$;
CREATE TRIGGER trg_work_log_dispatch_00_gpt_event AFTER INSERT OR UPDATE OF dispatch_state, dispatch_next_attempt_at ON public.work_log FOR EACH ROW EXECUTE FUNCTION work_log_dispatch_gpt_after_write();
CREATE TRIGGER trg_work_log_dispatch_event AFTER INSERT OR UPDATE OF dispatch_state, dispatch_next_attempt_at ON public.work_log FOR EACH ROW EXECUTE FUNCTION work_log_dispatch_after_write();
CREATE TRIGGER trg_work_log_dispatch_prepare BEFORE INSERT OR UPDATE ON public.work_log FOR EACH ROW EXECUTE FUNCTION work_log_dispatch_prepare();
CREATE TRIGGER trg_work_log_zz_gpt_delivery_stop_v17 BEFORE INSERT OR UPDATE ON public.work_log FOR EACH ROW EXECUTE FUNCTION work_log_gpt_delivery_stop_v17();
