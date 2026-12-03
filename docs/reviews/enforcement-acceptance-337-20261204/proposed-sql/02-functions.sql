-- PROPOSED, NOT APPLIED (337, 4.12.2026). Executable contract: scripts/lib/leaseLogWrite2029.mjs (same kinds, same refusals; test/lease-gaps-2029.test.mjs and test/lease-sql-parity-2029.test.mjs pin the match).
--
-- What these functions guarantee, and what they cannot:
--  * ATOMIC: every claim/takeover takes one advisory lock, then RE-READS the live claims (plpgsql runs each statement on a fresh snapshot in READ COMMITTED, so a claim committed by a
--    concurrent caller before the lock was released IS seen) and inserts only if nothing live overlaps. Two callers cannot both win. (A single `insert ... where not exists` would not
--    be enough: its snapshot is taken before the lock.)
--  * NARROW: the caller supplies a task key, an actor (CLAUDE or GPT: the only agent values work_log_from_actor_ck allows besides ZURIEL), a scope, a branch and a few flags. It never
--    supplies status, from_actor = ZURIEL, to_actor, or a free text that could pass for an approval; the function sets them. The four statuses below are the only ones that can be written.
--  * NO FORGED OWNERSHIP DECISION: no ZURIEL row, no ZURIEL_APPROVAL_RECORDED, no freeze key, text that imitates an approval (ZURIEL_APPROVAL_RECORDED, "ציטוט:", "סוג:", "תוקף עד:",
--    "אישור ... של ZURIEL") is refused. Only the holder (same task_key and actor) renews or releases its claim; a takeover needs a claim that the CLIENT PROVED lapsed.
--  * NOT PROVEN HERE: the proof of silence (the named branches checked against the remote) is client-side git evidence. The function checks the part the database can see (the log signal is
--    older than ttl + grace) and records the client's proof in the row; a client that lies leaves a signed trail, it is not prevented. A real concurrent test needs Postgres; see 99-negative-tests.sql.
create or replace function public.closure_lease_ttl() returns interval language sql immutable as $$ select interval '4 hours' $$;          -- experiment value: measured in report mode before it is fixed
create or replace function public.closure_lease_grace() returns interval language sql immutable as $$ select interval '30 minutes' $$;

-- the paths a row names, exactly as the gate's export reads them (WORKLOG_QUERY): assignment_scope, topic, what_we_did, open_threads
create or replace function public.closure_paths(p_text text) returns text[] language sql immutable as $$
  select coalesce(array_agg(distinct m[1]), '{}'::text[]) from regexp_matches(coalesce(p_text, ''),
    '((?:src|scripts|test|tests|docs|supabase|public-reading-deploy|api|qa|\.github|\.claude)/[A-Za-z0-9_.@/-]*[A-Za-z0-9_-]/?|(?:CLAUDE|AGENTS|AGENT_HANDOFF)\.md|vercel\.json|package\.json)', 'g') m
$$;
create or replace function public.closure_scopes_overlap(a text[], b text[]) returns boolean language sql immutable as $$
  select exists (select 1 from unnest(a) x, unnest(b) y
    where regexp_replace(x, '/+$', '') = regexp_replace(y, '/+$', '')
       or regexp_replace(x, '/+$', '') like regexp_replace(y, '/+$', '') || '/%'
       or regexp_replace(y, '/+$', '') like regexp_replace(x, '/+$', '') || '/%')
$$;

-- Claims that are alive by the log + the pushes the caller reports ({"branch": "iso time"}). Internal: not executable by closure_gate_writer.
create or replace function public.closure_live_claims(p_activity jsonb default '{}'::jsonb)
returns table (id uuid, task_key text, from_actor text, session text, paths text[], branches text[], last_signal timestamptz, gen int, lapsed boolean)
language sql stable security definer set search_path = pg_catalog, public as $$
  with r as (select * from public.work_log w where w.archived = false and w.superseded_by_id is null and w.task_key is not null
               and w.task_key <> 'CLOSURE_GATE_FREEZE_337_20261201' and w.status <> 'ZURIEL_APPROVAL_RECORDED' and w.created_at > now() - interval '30 days'),
  l as (select distinct on (r.task_key, r.from_actor) r.* from r order by r.task_key, r.from_actor, r.created_at desc),
  c as (select l.id, l.task_key, l.from_actor, substring(l.what_we_did from 'session:\s*(\S+)') as session,
               public.closure_paths(concat_ws(E'\n', l.assignment_scope, l.topic, l.what_we_did, l.open_threads)) as paths,
               coalesce((select array_agg(distinct m[1]) from regexp_matches(concat_ws(E'\n', l.assignment_scope, l.topic, l.what_we_did, l.open_threads),
                  '((?:claude|codex|gpt|preview|release|perf|feat|fix)/[A-Za-z0-9_.-]+|ccr-[a-z0-9]{8}-[a-z0-9]{6}(?:-[A-Za-z0-9_-]+)?)', 'g') m), '{}'::text[]) as branches,
               l.created_at, nullif(substring(l.topic from '·\s*g(\d+)'), '')::int as gen
        from l where l.status ~* '(^|[^A-Za-z_])(IN_PROGRESS|BEFORE|CLAIM|WORKING)' and l.status !~* 'WITHDRAWN|COMPLETED|CLOSED|AFTER_DONE|DONE\y'
          and not exists (select 1 from public.work_log k where k.parent_assignment_id = l.id and k.created_at >= l.created_at and k.status ~ '^AFTER_.*(SCOPE_RELEASED|OWNERSHIP_RELEASED)'))
  select c.id, c.task_key, c.from_actor, c.session, c.paths, c.branches,
         greatest(c.created_at, coalesce((select max((p_activity ->> b)::timestamptz) from unnest(c.branches) b where p_activity ? b), c.created_at)) as last_signal, c.gen,
         greatest(c.created_at, coalesce((select max((p_activity ->> b)::timestamptz) from unnest(c.branches) b where p_activity ? b), c.created_at)) < now() - (public.closure_lease_ttl() + public.closure_lease_grace()) as lapsed
  from c
$$;

-- shared input checks (the refusals of leaseLogWrite2029.validateLogWrite)
create or replace function public.closure_lease_check(p_task_key text, p_actor text, p_scope text[], p_branch text, p_note text) returns void language plpgsql immutable as $$
declare p text; v_text text := coalesce(p_note, '') || E'\n' || coalesce(p_branch, '');
begin
  if p_actor is null or p_actor not in ('CLAUDE', 'GPT') then raise exception 'ACTOR_NOT_ALLOWED: only CLAUDE or GPT write lease rows; ZURIEL does not write through this path'; end if;
  if coalesce(p_task_key, '') = '' then raise exception 'BAD_SCOPE: no task key'; end if;
  if p_task_key = 'CLOSURE_GATE_FREEZE_337_20261201' then raise exception 'FREEZE_KEY: the freeze key is not written through this path'; end if;
  if p_scope is null or cardinality(p_scope) = 0 or cardinality(p_scope) > 50 then raise exception 'BAD_SCOPE: empty or too large a scope'; end if;
  foreach p in array p_scope loop
    if p !~ '^(?:(?:src|scripts|test|tests|docs|supabase|public-reading-deploy|api|qa|\.github|\.claude)/[A-Za-z0-9_.@/-]*|(?:CLAUDE|AGENTS|AGENT_HANDOFF)\.md|(?:vercel|package)\.json)$' or p like '%..%' then raise exception 'BAD_SCOPE: path outside the known scopes: %', left(p, 80); end if;
  end loop;
  if length(v_text) > 2000 then raise exception 'TOO_LARGE: free text over the limit'; end if;
  if v_text ~* 'ZURIEL_APPROVAL_RECORDED|(^|\n)\s*(ציטוט|סוג|תוקף עד)\s*:|אישור(\s+מפורש)?\s+של\s+ZURIEL|ZURIEL\s+(approved|אישר)' then
    raise exception 'APPROVAL_SHAPE: the text imitates an approval or a decision of ZURIEL; approvals are recorded only by ZURIEL';
  end if;
end $$;

create or replace function public.closure_claim_scope(p_task_key text, p_actor text, p_session text, p_scope text[], p_branch text, p_head text default null, p_generation int default 1, p_activity jsonb default '{}'::jsonb, p_note text default null)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_id uuid; v_held record;
begin
  perform public.closure_lease_check(p_task_key, p_actor, p_scope, p_branch, p_note);
  perform pg_advisory_xact_lock(hashtextextended('closure_gate_scope_claims', 0));
  select c.* into v_held from public.closure_live_claims(p_activity) c
   where not c.lapsed and not (c.task_key = p_task_key and c.from_actor = p_actor) and public.closure_scopes_overlap(c.paths, p_scope) order by c.last_signal desc limit 1;
  if found then raise exception 'SCOPE_HELD: held by %/% (claim %)', v_held.from_actor, v_held.task_key, left(v_held.id::text, 8); end if;
  insert into public.work_log (topic, what_we_did, status, task_key, from_actor, to_actor, assignment_mode, assignment_scope, primary_owner)
  values (left(format('337 · BEFORE · CLAIM · %s · g%s', p_task_key, p_generation), 160),
          format(E'תפיסת תחום פנוי במסגרת ההרשאה הקיימת של המשימה.\nsession: %s\nענף: %s%s\nתחום: %s%s', coalesce(p_session, '?'), coalesce(p_branch, '?'), case when p_head is null then '' else '@' || left(p_head, 10) end, array_to_string(p_scope, ', '), case when p_note is null then '' else E'\n' || p_note end),
          'BEFORE; CLAIM; IN_PROGRESS', p_task_key, p_actor, 'ZURIEL', 'WRITE', array_to_string(p_scope, ', '), p_actor)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'status', 'BEFORE; CLAIM; IN_PROGRESS', 'generation', p_generation);
end $$;

create or replace function public.closure_renew_scope(p_parent uuid, p_task_key text, p_actor text, p_session text, p_scope text[], p_branch text, p_head text default null, p_generation int default 1)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_p public.work_log; v_id uuid;
begin
  perform public.closure_lease_check(p_task_key, p_actor, p_scope, p_branch, null);
  select * into v_p from public.work_log where id = p_parent;
  if not found then raise exception 'NO_PARENT: renewal needs an existing claim'; end if;
  if v_p.task_key is distinct from p_task_key or v_p.from_actor is distinct from p_actor then raise exception 'NOT_HOLDER: only the holder renews its claim'; end if;
  insert into public.work_log (topic, what_we_did, status, task_key, from_actor, to_actor, assignment_mode, assignment_scope, primary_owner, parent_assignment_id)
  values (left(format('337 · חידוש חכירה · %s · g%s', p_task_key, p_generation), 160),
          format(E'סימן חיים של המחזיק. אינו שינוי בעלות ואינו מצב משימה.\nsession: %s\nענף: %s%s\nתחום: %s', coalesce(p_session, '?'), coalesce(p_branch, '?'), case when p_head is null then '' else '@' || left(p_head, 10) end, array_to_string(p_scope, ', ')),
          'IN_PROGRESS; HEARTBEAT', p_task_key, p_actor, 'ZURIEL', 'WRITE', array_to_string(p_scope, ', '), p_actor, p_parent)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'status', 'IN_PROGRESS; HEARTBEAT');
end $$;

-- Release is written only with a FINAL handoff (the gate's releaseDecision: block OK, no open contract, nothing unpushed); an interim handoff is a renewal. Releasing is not closing the task.
create or replace function public.closure_release_scope(p_parent uuid, p_task_key text, p_actor text, p_session text, p_scope text[], p_branch text, p_final_handoff boolean, p_head text default null, p_generation int default 1)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_p public.work_log; v_id uuid;
begin
  perform public.closure_lease_check(p_task_key, p_actor, p_scope, p_branch, null);
  select * into v_p from public.work_log where id = p_parent;
  if not found then raise exception 'NO_PARENT: release needs an existing claim'; end if;
  if v_p.task_key is distinct from p_task_key or v_p.from_actor is distinct from p_actor then raise exception 'NOT_HOLDER: only the holder releases its claim'; end if;
  if p_final_handoff is not true then raise exception 'FINAL_HANDOFF_REQUIRED: an interim handoff renews; the scope is released only with a final handoff'; end if;
  insert into public.work_log (topic, what_we_did, status, task_key, from_actor, to_actor, assignment_mode, assignment_scope, parent_assignment_id)
  values (left(format('337 · AFTER · שחרור תחום · %s · g%s', p_task_key, p_generation), 160),
          format(E'המסירה מסתיימת: התחום משוחרר אוטומטית. הענף והקומיטים נשמרו; הסגירה, המיזוג והפריסה נשארים בהחלטת ZURIEL.\nsession: %s\nענף: %s%s\nתחום: %s', coalesce(p_session, '?'), coalesce(p_branch, '?'), case when p_head is null then '' else '@' || left(p_head, 10) end, array_to_string(p_scope, ', ')),
          'AFTER_SCOPE_RELEASED; PASSIVE_HANDOFF', p_task_key, p_actor, 'ZURIEL', null, array_to_string(p_scope, ', '), p_parent)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'status', 'AFTER_SCOPE_RELEASED; PASSIVE_HANDOFF');
end $$;

-- Takeover of a LAPSED claim. The database checks the log part (older than ttl + grace); the client's proof about the branches (every named branch checked against the remote) is required and recorded.
-- A claim whose silence is not proven (UNKNOWN) is refused: missing information never opens a scope.
create or replace function public.closure_takeover_scope(p_lapsed uuid, p_task_key text, p_actor text, p_session text, p_scope text[], p_branch text, p_proof jsonb, p_head text default null, p_activity jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare v_old record; v_id uuid; v_held record; v_gen int;
begin
  perform public.closure_lease_check(p_task_key, p_actor, p_scope, p_branch, null);
  perform pg_advisory_xact_lock(hashtextextended('closure_gate_scope_claims', 0));
  select * into v_old from public.closure_live_claims(p_activity) where id = p_lapsed;
  if not found then raise exception 'NO_PARENT: the named claim is not an active claim'; end if;
  if v_old.task_key = p_task_key and v_old.from_actor = p_actor then raise exception 'NOT_HOLDER: a takeover is of someone else''s claim; a holder renews'; end if;
  if not v_old.lapsed then raise exception 'NOT_LAPSED: the claim is alive by the log or a push'; end if;
  if exists (select 1 from unnest(v_old.branches) b where not (coalesce(p_proof -> 'verified_branches', '[]'::jsonb) ? b) and not (coalesce(p_proof -> 'absent_branches', '[]'::jsonb) ? b)) then
    raise exception 'NOT_LAPSED: silence is not proven: a named branch was not verified against the remote';
  end if;
  select c.* into v_held from public.closure_live_claims(p_activity) c where not c.lapsed and c.id <> p_lapsed and not (c.task_key = p_task_key and c.from_actor = p_actor) and public.closure_scopes_overlap(c.paths, p_scope) limit 1;
  if found then raise exception 'SCOPE_HELD: another live holder: %/%', v_held.from_actor, v_held.task_key; end if;
  v_gen := coalesce(v_old.gen, 0) + 1;
  insert into public.work_log (topic, what_we_did, status, task_key, from_actor, to_actor, assignment_mode, assignment_scope, primary_owner, parent_assignment_id)
  values (left(format('337 · takeover · %s · g%s ← %s', p_task_key, v_gen, left(p_lapsed::text, 8)), 160),
          format(E'החכירה של %s/%s (שורה %s) פקעה. התפיסה ממשיכה מהענף שלו ואינה סוגרת, מאשרת או מוחקת דבר.\nsession: %s\nענף: %s%s\nתחום: %s\nהוכחת היעדר פעילות (מהלקוח): %s',
                 v_old.from_actor, v_old.task_key, left(p_lapsed::text, 8), coalesce(p_session, '?'), coalesce(p_branch, '?'), case when p_head is null then '' else '@' || left(p_head, 10) end, array_to_string(p_scope, ', '), p_proof::text),
          'BEFORE; CLAIM; IN_PROGRESS; TAKEOVER', p_task_key, p_actor, 'ZURIEL', 'WRITE', array_to_string(p_scope, ', '), p_actor, p_lapsed)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'status', 'BEFORE; CLAIM; IN_PROGRESS; TAKEOVER', 'generation', v_gen);
end $$;

-- Only the four entry points are executable by the narrow role; the helpers are not.
revoke all on function public.closure_live_claims(jsonb), public.closure_lease_check(text, text, text[], text, text) from public;
revoke all on function public.closure_claim_scope(text, text, text, text[], text, text, int, jsonb, text), public.closure_renew_scope(uuid, text, text, text, text[], text, text, int),
  public.closure_release_scope(uuid, text, text, text, text[], text, boolean, text, int), public.closure_takeover_scope(uuid, text, text, text, text[], text, jsonb, text, jsonb) from public;
grant execute on function public.closure_claim_scope(text, text, text, text[], text, text, int, jsonb, text), public.closure_renew_scope(uuid, text, text, text, text[], text, text, int),
  public.closure_release_scope(uuid, text, text, text, text[], text, boolean, text, int), public.closure_takeover_scope(uuid, text, text, text, text[], text, jsonb, text, jsonb) to closure_gate_writer;
