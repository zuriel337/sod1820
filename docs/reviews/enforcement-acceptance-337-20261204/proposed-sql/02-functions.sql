-- PROPOSED, NOT APPLIED (337, 4.12.2026 · v2). Executable contract: scripts/lib/leaseLogWrite2029.mjs (same refusals; test/lease-gaps-2029.test.mjs and test/lease-sql-parity-2029.test.mjs pin the match).
--
-- What these functions guarantee, and what they cannot (the review brief has the full threat model):
--  * IDENTITY IS VERIFIED BY THE SERVER, NOT SUPPLIED BY THE CALLER. The caller's actor and session are read from the JWT claims that PostgREST verified and exposed (`request.jwt.claims`:
--    closure_actor, closure_session) and from the `role` the request runs as. No entry point takes an actor or a session as a parameter. A holder is (task_key, actor, session): two sessions of
--    CLAUDE are two holders, even on the same task_key. Who may mint a token with such claims is ZURIEL's process (the JWT secret is never in this repository).
--  * ATOMIC: every writer takes ONE advisory lock, then re-reads in a fresh snapshot (plpgsql runs each statement on its own snapshot in READ COMMITTED), then decides, then inserts. Two callers
--    cannot both win a scope, and a renewal cannot slip in between a takeover's check and its insert. created_at is taken AFTER the lock (clock_timestamp()), so row time follows lock order.
--  * OLD HOLDER IS REFUSED SERVER-SIDE: renew and release re-check, under the lock, that the lease is still the holder's tenure: not taken over (SUPERSEDED), not released (RELEASED), not lost to
--    another holder (LEASE_LOST). The same check is readable without writing (closure_assert_holder) for hooks.
--  * LAPSE IS PROVEN BY THE SERVER. Silence in the log is computed from the rows, by the database clock. Silence in git is computed by closure_remote_head (an optional second file with its own
--    approval: the database asks the repository, read-only); the caller supplies NO activity and NO proof. If the remote cannot be read, or no verifier is installed, the answer is
--    REMOTE_UNVERIFIABLE and nothing opens: missing information blocks. A claim whose silence the server cannot prove is never taken over.
--  * NARROW: the row is built by the function (status is one of four constants, to_actor = ZURIEL, no free text in an approval shape). No ZURIEL row, no ZURIEL_APPROVAL_RECORDED, no freeze key.
--    Release needs a FINAL handoff row of the same holder already in the log (the canonical writer's AFTER), not a flag.
--  * NOT PREVENTED: git writes (a stale session can still push; the hook and the gate report it, the server cannot see git); work that never reached the log or the remote (rescue plan only);
--    anyone with service_role or the owner role (they can write any row: that is ZURIEL's infrastructure, outside this threat model); rows written by other writers are not serialized by this lock.
create or replace function public.closure_lease_ttl() returns interval language sql immutable set search_path = pg_catalog, pg_temp as $$ select interval '4 hours' $$;          -- experiment value: measured in report mode before it is fixed
create or replace function public.closure_lease_grace() returns interval language sql immutable set search_path = pg_catalog, pg_temp as $$ select interval '30 minutes' $$;
create or replace function public.closure_continue_quiet() returns interval language sql immutable set search_path = pg_catalog, pg_temp as $$ select interval '60 minutes' $$;   -- continuation window (same actor, new session): experiment value

-- the paths a row names, exactly as the gate's export reads them (WORKLOG_QUERY): assignment_scope, topic, what_we_did, open_threads
create or replace function public.closure_paths(p_text text) returns text[] language sql immutable set search_path = pg_catalog, pg_temp as $$
  select coalesce(array_agg(distinct m[1]), '{}'::text[]) from regexp_matches(coalesce(p_text, ''),
    '((?:src|scripts|test|tests|docs|supabase|public-reading-deploy|api|qa|\.github|\.claude)/[A-Za-z0-9_.@/-]*[A-Za-z0-9_-]/?|(?:CLAUDE|AGENTS|AGENT_HANDOFF)\.md|vercel\.json|package\.json)', 'g') m
$$;
create or replace function public.closure_branches(p_text text) returns text[] language sql immutable set search_path = pg_catalog, pg_temp as $$
  select coalesce(array_agg(distinct m[1]), '{}'::text[]) from regexp_matches(coalesce(p_text, ''),
    '((?:claude|codex|gpt|preview|release|perf|feat|fix)/[A-Za-z0-9_.-]+|ccr-[a-z0-9]{8}-[a-z0-9]{6}(?:-[A-Za-z0-9_-]+)?)', 'g') m
$$;
create or replace function public.closure_scopes_overlap(a text[], b text[]) returns boolean language sql immutable set search_path = pg_catalog, pg_temp as $$
  select exists (select 1 from unnest(a) x, unnest(b) y
    where regexp_replace(x, '/+$', '') = regexp_replace(y, '/+$', '')
       or regexp_replace(x, '/+$', '') like regexp_replace(y, '/+$', '') || '/%'
       or regexp_replace(y, '/+$', '') like regexp_replace(x, '/+$', '') || '/%')
$$;

-- THE VERIFIED IDENTITY. PostgREST sets the role (`SET LOCAL ROLE`) and the verified claims; a request that did not come through a token minted for this role has neither.
create or replace function public.closure_caller(out actor text, out session text) language plpgsql stable security definer set search_path = pg_catalog, pg_temp as $$
declare c jsonb;
begin
  begin c := nullif(current_setting('request.jwt.claims', true), '')::jsonb; exception when others then c := null; end;
  if c is null or current_setting('role', true) is distinct from 'closure_gate_writer' or c ->> 'role' is distinct from 'closure_gate_writer' then
    raise exception 'IDENTITY_UNVERIFIED: no verified closure_gate_writer token on this request';
  end if;
  actor := c ->> 'closure_actor'; session := c ->> 'closure_session';
  if actor is null or actor not in ('CLAUDE', 'GPT') then raise exception 'ACTOR_NOT_ALLOWED: the token names % (only CLAUDE or GPT write lease rows; ZURIEL does not write through this path)', left(coalesce(actor, 'nothing'), 20); end if;
  if session is null or session !~ '^[A-Za-z0-9_.:-]{8,100}$' then raise exception 'IDENTITY_UNVERIFIED: the token carries no usable session identity'; end if;
end $$;

-- THE SERVER-SIDE REMOTE VERIFIER. The default refuses (nothing can be proven): installing the real one is a separate approval (04-remote-verifier.sql: database -> repository, read-only).
-- Returns {"exists": bool, "sha": text, "committed_at": timestamptz-text}. Raises REMOTE_UNVERIFIABLE when it cannot tell.
create or replace function public.closure_remote_head(p_branch text) returns jsonb language plpgsql volatile security definer set search_path = pg_catalog, pg_temp as $$
begin
  raise exception 'REMOTE_UNVERIFIABLE: no remote verifier is installed; silence in git cannot be proven, so nothing opens';
end $$;

-- Open holders as the gate reads them (CLAIM_RE on the holder's latest row), one per (task_key, actor, session); a row with no session joins no session (unattributed = its own holder '').
create or replace function public.closure_holders()
returns table (lease_id uuid, latest_id uuid, task_key text, actor text, session text, gen int, paths text[], branches text[], started_at timestamptz, last_signal timestamptz, superseded_by uuid, lapsed boolean)
language sql volatile security definer set search_path = pg_catalog, pg_temp as $$
  with r as (
    select w.*, coalesce(nullif(w.dispatch_session_id, ''), substring(concat_ws(E'\n', w.what_we_did, w.topic) from '(?:סשן|session)\s*:\s*(\S+)'), '') as sess
    from public.work_log w
    where w.archived = false and w.superseded_by_id is null and w.task_key is not null and w.from_actor in ('CLAUDE', 'GPT')
      and w.task_key <> 'CLOSURE_GATE_FREEZE_337_20261201' and w.status <> 'ZURIEL_APPROVAL_RECORDED' and w.created_at > now() - interval '30 days'),
  l as (select distinct on (r.task_key, r.from_actor, r.sess) r.* from r order by r.task_key, r.from_actor, r.sess, r.created_at desc, r.id desc),
  o as (select l.* from l where l.status ~* '(^|[^A-Za-z_])(IN_PROGRESS|BEFORE|CLAIM|WORKING)' and l.status !~* 'WITHDRAWN|COMPLETED|CLOSED|AFTER_DONE|DONE\y'),
  s as (select o.*, (select x.id from r x where x.task_key = o.task_key and x.from_actor = o.from_actor and x.sess = o.sess and x.status like 'BEFORE; CLAIM%' order by x.created_at desc, x.id desc limit 1) as start_id from o)
  select coalesce(s.start_id, s.id), s.id, s.task_key, s.from_actor, nullif(s.sess, ''),
         coalesce((select coalesce((x.dispatch_context #>> '{lease,gen}')::int, nullif(substring(x.topic from '·\s*g(\d+)'), '')::int) from r x where x.id = s.start_id), 1),
         public.closure_paths(concat_ws(E'\n', s.assignment_scope, s.topic, s.what_we_did, s.open_threads)),
         public.closure_branches((select string_agg(concat_ws(E'\n', x.assignment_scope, x.topic, x.what_we_did, x.open_threads, x.dispatch_context #>> '{lease,branch}'), E'\n')
                                  from r x where x.task_key = s.task_key and x.from_actor = s.from_actor and x.sess = s.sess and x.created_at >= coalesce((select y.created_at from r y where y.id = s.start_id), s.created_at))),
         coalesce((select x.created_at from r x where x.id = s.start_id), s.created_at), s.created_at,
         (select t.id from public.work_log t where t.parent_assignment_id = coalesce(s.start_id, s.id) and t.status = 'BEFORE; CLAIM; IN_PROGRESS; TAKEOVER' and t.archived = false order by t.created_at limit 1),
         s.created_at < clock_timestamp() - (public.closure_lease_ttl() + public.closure_lease_grace())
  from s
$$;

-- shared input checks (the refusals of leaseLogWrite2029.validateLogWrite); identity is checked separately by closure_caller
create or replace function public.closure_lease_check(p_task_key text, p_scope text[], p_branch text, p_note text) returns void language plpgsql immutable set search_path = pg_catalog, pg_temp as $$
declare p text; v_text text := coalesce(p_note, '') || E'\n' || coalesce(p_branch, '');
begin
  if coalesce(p_task_key, '') = '' or p_task_key !~ '^[A-Za-z0-9_.:-]{1,120}$' then raise exception 'BAD_SCOPE: no usable task key'; end if;
  if p_task_key = 'CLOSURE_GATE_FREEZE_337_20261201' then raise exception 'FREEZE_KEY: the freeze key is not written through this path'; end if;
  if p_scope is not null then
    if cardinality(p_scope) = 0 or cardinality(p_scope) > 50 then raise exception 'BAD_SCOPE: empty or too large a scope'; end if;
    foreach p in array p_scope loop
      if p !~ '^(?:(?:src|scripts|test|tests|docs|supabase|public-reading-deploy|api|qa|\.github|\.claude)/[A-Za-z0-9_.@/-]*|(?:CLAUDE|AGENTS|AGENT_HANDOFF)\.md|(?:vercel|package)\.json)$' or p like '%..%' then raise exception 'BAD_SCOPE: path outside the known scopes: %', left(p, 80); end if;
    end loop;
  end if;
  if p_branch is null or p_branch !~ '^(?:(?:claude|codex|gpt|preview|release|perf|feat|fix)/[A-Za-z0-9_.-]{1,120}|ccr-[a-z0-9]{8}-[a-z0-9]{6}(?:-[A-Za-z0-9_-]{1,100})?)$' then raise exception 'BAD_BRANCH: a lease names the branch its work is pushed to'; end if;
  if length(v_text) > 2000 then raise exception 'TOO_LARGE: free text over the limit'; end if;
  if v_text ~* 'ZURIEL_APPROVAL_RECORDED|(^|\n)\s*(ציטוט|סוג|תוקף עד)\s*:|אישור(\s+מפורש)?\s+של\s+ZURIEL|ZURIEL\s+(approved|אישר)' then
    raise exception 'APPROVAL_SHAPE: the text imitates an approval or a decision of ZURIEL; approvals are recorded only by ZURIEL';
  end if;
end $$;

create or replace function public.closure_lock() returns void language sql volatile set search_path = pg_catalog, pg_temp as $$ select pg_advisory_xact_lock(hashtextextended('closure_gate_scope_claims', 0)) $$;

-- CLAIM: a free scope. A scope held by someone alive is SCOPE_HELD; a scope held by a lapsed (log-silent) holder is not free either: it is taken over with proof, never claimed around.
create or replace function public.closure_claim_scope(p_task_key text, p_scope text[], p_branch text, p_head text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare me record; v_id uuid; v_other record;
begin
  select * into me from public.closure_caller();
  perform public.closure_lease_check(p_task_key, p_scope, p_branch, p_note);
  if p_scope is null then raise exception 'BAD_SCOPE: empty scope'; end if;
  perform public.closure_lock();
  select h.* into v_other from public.closure_holders() h where h.superseded_by is null and h.task_key = p_task_key and h.actor = me.actor and h.session is not distinct from me.session limit 1;
  if found then raise exception 'ALREADY_HELD: this session already holds a lease (%): renew it, or release it after a final handoff', left(v_other.lease_id::text, 8); end if;
  select h.* into v_other from public.closure_holders() h
   where h.superseded_by is null and not (h.task_key = p_task_key and h.actor = me.actor and h.session is not distinct from me.session) and public.closure_scopes_overlap(h.paths, p_scope)
   order by h.lapsed, h.last_signal desc limit 1;
  if found then
    if v_other.lapsed then raise exception 'SCOPE_LAPSED_USE_TAKEOVER: the scope is held by a holder silent in the log (lease %): taking it over needs proof, a new claim does not', left(v_other.lease_id::text, 8); end if;
    raise exception 'SCOPE_HELD: held by %/% (lease %)', v_other.actor, v_other.task_key, left(v_other.lease_id::text, 8);
  end if;
  insert into public.work_log (created_at, topic, what_we_did, status, task_key, from_actor, to_actor, assignment_mode, assignment_scope, primary_owner, dispatch_session_id, dispatch_context)
  values (clock_timestamp(), left(format('337 · BEFORE · CLAIM · %s · g1', p_task_key), 160),
          format(E'תפיסת תחום פנוי במסגרת ההרשאה הקיימת של המשימה.\nsession: %s\nענף: %s%s\nתחום: %s%s', me.session, p_branch, case when p_head is null then '' else '@' || left(p_head, 10) end, array_to_string(p_scope, ', '), case when p_note is null then '' else E'\n' || p_note end),
          'BEFORE; CLAIM; IN_PROGRESS', p_task_key, me.actor, 'ZURIEL', 'WRITE', array_to_string(p_scope, ', '), me.actor, me.session,
          jsonb_build_object('lease', jsonb_build_object('gen', 1, 'branch', p_branch, 'head', p_head, 'kind', 'claim')))
  returning id into v_id;
  return jsonb_build_object('lease', v_id, 'status', 'BEFORE; CLAIM; IN_PROGRESS', 'generation', 1);
end $$;

-- the one place that says whether a lease is still its caller's: used by renew, release and the read-only assert
create or replace function public.closure_judge(p_lease uuid, i_actor text, i_session text) returns jsonb language plpgsql volatile security definer set search_path = pg_catalog, pg_temp as $$
declare w public.work_log; h record; v_other record; v_sup uuid;
begin
  select * into w from public.work_log where id = p_lease and archived = false and superseded_by_id is null;
  if not found or w.status not like 'BEFORE; CLAIM%' then return jsonb_build_object('state', 'NO_LEASE'); end if;
  if w.from_actor is distinct from i_actor or coalesce(nullif(w.dispatch_session_id, ''), substring(concat_ws(E'\n', w.what_we_did, w.topic) from '(?:סשן|session)\s*:\s*(\S+)'), '') is distinct from i_session then
    return jsonb_build_object('state', 'NOT_HOLDER'); end if;
  select t.id into v_sup from public.work_log t where t.parent_assignment_id = p_lease and t.status = 'BEFORE; CLAIM; IN_PROGRESS; TAKEOVER' and t.archived = false order by t.created_at limit 1;
  if v_sup is not null then return jsonb_build_object('state', 'SUPERSEDED', 'by', left(v_sup::text, 8)); end if;
  select * into h from public.closure_holders() x where x.lease_id = p_lease;
  if not found then return jsonb_build_object('state', 'RELEASED'); end if;
  select * into v_other from public.closure_holders() x where x.lease_id <> p_lease and x.superseded_by is null and public.closure_scopes_overlap(x.paths, h.paths) limit 1;
  if h.lapsed and found then return jsonb_build_object('state', 'LEASE_LOST', 'gen', h.gen); end if;
  return jsonb_build_object('state', case when h.lapsed then 'PAST_TTL' else 'STILL_MINE' end, 'gen', h.gen, 'task_key', h.task_key, 'paths', to_jsonb(h.paths), 'branches', to_jsonb(h.branches), 'last_signal', h.last_signal);
end $$;

create or replace function public.closure_assert_holder(p_lease uuid) returns jsonb language plpgsql volatile security definer set search_path = pg_catalog, pg_temp as $$
declare me record; v jsonb;
begin
  select * into me from public.closure_caller();
  perform pg_advisory_xact_lock_shared(hashtextextended('closure_gate_scope_claims', 0));
  v := public.closure_judge(p_lease, me.actor, me.session);
  return v - 'paths' - 'branches';
end $$;

create or replace function public.closure_renew_scope(p_lease uuid, p_branch text, p_head text default null)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare me record; v jsonb; w public.work_log; v_id uuid;
begin
  select * into me from public.closure_caller();
  perform public.closure_lock();
  v := public.closure_judge(p_lease, me.actor, me.session);
  if v ->> 'state' not in ('STILL_MINE', 'PAST_TTL') then raise exception '%: the lease is not this session''s to renew (%)', v ->> 'state', v::text; end if;
  perform public.closure_lease_check((select task_key from public.work_log where id = p_lease), null, p_branch, null);
  select * into w from public.work_log where id = p_lease;
  insert into public.work_log (created_at, topic, what_we_did, status, task_key, from_actor, to_actor, assignment_mode, assignment_scope, primary_owner, parent_assignment_id, dispatch_session_id, dispatch_context)
  values (clock_timestamp(), left(format('337 · חידוש חכירה · %s · g%s', w.task_key, v ->> 'gen'), 160),
          format(E'סימן חיים של המחזיק. אינו שינוי בעלות ואינו מצב משימה.\nsession: %s\nענף: %s%s\nתחום: %s', me.session, p_branch, case when p_head is null then '' else '@' || left(p_head, 10) end, w.assignment_scope),
          'IN_PROGRESS; HEARTBEAT', w.task_key, me.actor, 'ZURIEL', 'WRITE', w.assignment_scope, me.actor, p_lease, me.session,
          jsonb_build_object('lease', jsonb_build_object('gen', (v ->> 'gen')::int, 'branch', p_branch, 'head', p_head, 'kind', 'renew', 'was', v ->> 'state')))
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'status', 'IN_PROGRESS; HEARTBEAT', 'was', v ->> 'state');
end $$;

-- RELEASE: only with a FINAL handoff already in the log: an AFTER row (not an AFTER_SCOPE_RELEASED row) of the same holder, written after the lease began. Releasing is not closing the task.
create or replace function public.closure_release_scope(p_lease uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare me record; v jsonb; w public.work_log; v_id uuid;
begin
  select * into me from public.closure_caller();
  perform public.closure_lock();
  v := public.closure_judge(p_lease, me.actor, me.session);
  if v ->> 'state' not in ('STILL_MINE', 'PAST_TTL') then raise exception '%: the lease is not this session''s to release (%)', v ->> 'state', v::text; end if;
  select * into w from public.work_log where id = p_lease;
  if not exists (select 1 from public.work_log a where a.task_key = w.task_key and a.from_actor = me.actor and a.archived = false and a.superseded_by_id is null and a.created_at >= w.created_at
                   and a.status ~ '^AFTER' and a.status !~ '^AFTER_SCOPE_RELEASED' and (a.dispatch_session_id is null or a.dispatch_session_id = me.session)) then
    raise exception 'FINAL_HANDOFF_REQUIRED: no final handoff (AFTER) of this holder is in the log after the lease began; an interim handoff renews, it does not release';
  end if;
  insert into public.work_log (created_at, topic, what_we_did, status, task_key, from_actor, to_actor, assignment_mode, assignment_scope, parent_assignment_id, dispatch_session_id, dispatch_context)
  values (clock_timestamp(), left(format('337 · AFTER · שחרור תחום · %s · g%s', w.task_key, v ->> 'gen'), 160),
          format(E'המסירה מסתיימת: התחום משוחרר אוטומטית. הענף והקומיטים נשמרו; הסגירה, המיזוג והפריסה נשארים בהחלטת ZURIEL.\nsession: %s\nתחום: %s', me.session, w.assignment_scope),
          'AFTER_SCOPE_RELEASED; PASSIVE_HANDOFF', w.task_key, me.actor, 'ZURIEL', null, w.assignment_scope, p_lease, me.session,
          jsonb_build_object('lease', jsonb_build_object('gen', (v ->> 'gen')::int, 'kind', 'release')))
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'status', 'AFTER_SCOPE_RELEASED; PASSIVE_HANDOFF');
end $$;

-- TAKEOVER of a holder silent in the log (database clock) AND silent in git (the server's own verifier, per named branch). The caller supplies no proof. The new tenure keeps the lapsed scope and
-- the generation moves up; the old holder is SUPERSEDED from this row on (its renew and release are refused under the same lock).
create or replace function public.closure_takeover_scope(p_lapsed uuid, p_task_key text, p_branch text, p_head text default null, p_note text default null)
returns jsonb language plpgsql security definer set search_path = pg_catalog, pg_temp as $$
declare me record; old record; v_other record; v_id uuid; v_b text; v_rh jsonb; v_ev jsonb := '[]'::jsonb; v_cut timestamptz; v_kind text := 'takeover';
begin
  select * into me from public.closure_caller();
  perform public.closure_lease_check(p_task_key, null, p_branch, p_note);
  perform public.closure_lock();
  select * into old from public.closure_holders() x where x.lease_id = p_lapsed;
  if not found then
    if exists (select 1 from public.work_log t where t.parent_assignment_id = p_lapsed and t.status = 'BEFORE; CLAIM; IN_PROGRESS; TAKEOVER' and t.archived = false) then raise exception 'SUPERSEDED: this lease was already taken over'; end if;
    raise exception 'NO_LEASE: the named lease is not an open one';
  end if;
  if old.superseded_by is not null then raise exception 'SUPERSEDED: this lease was already taken over'; end if;
  if old.task_key = p_task_key and old.actor = me.actor and old.session is not distinct from me.session then raise exception 'NOT_HOLDER: a takeover is of someone else''s lease; a holder renews'; end if;
  -- CONTINUATION (ZURIEL 4.12.2026): the SAME actor, from another session, may continue after closure_continue_quiet() of silence (log by the database clock, git by the server's verifier below)
  -- without waiting for ttl + grace. Another actor never may. Everything else about the takeover is unchanged: same lock, same fence (the old holder is SUPERSEDED from this row on).
  if not old.lapsed then
    if old.actor = me.actor and clock_timestamp() - old.last_signal >= public.closure_continue_quiet() then v_kind := 'continuation';
    else raise exception 'NOT_LAPSED: the lease is alive in the log (last signal %)%', old.last_signal, case when old.actor = me.actor then ' (same actor: continuation opens after the quiet window)' else ' (only the same actor may continue before the lease runs out)' end; end if;
  end if;
  if cardinality(old.branches) = 0 then raise exception 'REMOTE_UNVERIFIABLE: the lapsed claim names no branch, so silence in git cannot be checked'; end if;
  v_cut := clock_timestamp() - case when v_kind = 'continuation' then public.closure_continue_quiet() else public.closure_lease_ttl() + public.closure_lease_grace() end;
  foreach v_b in array old.branches loop
    v_rh := public.closure_remote_head(v_b);             -- raises REMOTE_UNVERIFIABLE: nothing opens on missing information
    if v_rh is null or v_rh ->> 'exists' is null then raise exception 'REMOTE_UNVERIFIABLE: no answer for branch %', v_b; end if;
    if (v_rh ->> 'exists')::boolean and (v_rh ->> 'committed_at')::timestamptz >= v_cut then raise exception 'NOT_LAPSED: branch % has a commit newer than the lease window (%)', v_b, v_rh ->> 'committed_at'; end if;
    v_ev := v_ev || jsonb_build_array(jsonb_build_object('branch', v_b) || v_rh);
  end loop;
  select x.* into v_other from public.closure_holders() x where x.lease_id <> p_lapsed and x.superseded_by is null and public.closure_scopes_overlap(x.paths, old.paths) limit 1;
  if found then raise exception 'SCOPE_HELD: another holder overlaps the lapsed scope: %/% (lease %)', v_other.actor, v_other.task_key, left(v_other.lease_id::text, 8); end if;
  insert into public.work_log (created_at, topic, what_we_did, status, task_key, from_actor, to_actor, assignment_mode, assignment_scope, primary_owner, parent_assignment_id, dispatch_session_id, dispatch_context)
  values (clock_timestamp(), left(format('337 · takeover · %s · g%s ← %s', p_task_key, old.gen + 1, left(p_lapsed::text, 8)), 160),
          format(E'החכירה של %s/%s (שורה %s) %s. ההמשכה היא מהענף שלו ואינה סוגרת, מאשרת או מוחקת דבר.\nsession: %s\nענף: %s%s\nתחום: %s\nהוכחת היעדר פעילות (נבדקה בשרת): %s',
                 old.actor, old.task_key, left(p_lapsed::text, 8), case when v_kind = 'continuation' then 'שקטה (המשכה של אותו סוכן מסשן חדש)' else 'פקעה' end, me.session, p_branch, case when p_head is null then '' else '@' || left(p_head, 10) end, array_to_string(old.paths, ', '), v_ev::text),
          'BEFORE; CLAIM; IN_PROGRESS; TAKEOVER', p_task_key, me.actor, 'ZURIEL', 'WRITE', array_to_string(old.paths, ', '), me.actor, p_lapsed, me.session,
          jsonb_build_object('lease', jsonb_build_object('gen', old.gen + 1, 'prev', p_lapsed, 'branch', p_branch, 'head', p_head, 'kind', v_kind, 'server_proof', v_ev)))
  returning id into v_id;
  return jsonb_build_object('lease', v_id, 'status', 'BEFORE; CLAIM; IN_PROGRESS; TAKEOVER', 'generation', old.gen + 1, 'kind', v_kind);
end $$;

-- Execution: nobody by default (Supabase also grants new functions to anon, authenticated and service_role through default privileges: they are revoked by name), the narrow role only the five entry points.
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'closure\_%' loop
    execute format('revoke all on function %s from public', f.sig);
    if exists (select 1 from pg_roles where rolname = 'anon') then execute format('revoke all on function %s from anon', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then execute format('revoke all on function %s from authenticated', f.sig); end if;
    if exists (select 1 from pg_roles where rolname = 'service_role') then execute format('revoke all on function %s from service_role', f.sig); end if;
  end loop;
end $$;
grant execute on function public.closure_claim_scope(text, text[], text, text, text), public.closure_renew_scope(uuid, text, text), public.closure_release_scope(uuid),
  public.closure_takeover_scope(uuid, text, text, text, text), public.closure_assert_holder(uuid) to closure_gate_writer;
