-- Shared by apply.sql and rollback.sql. Must run in their single transaction.
set local timezone = 'UTC';
set local lock_timeout = '2s';
set local statement_timeout = '15s';
lock table public.nodes in share row exclusive mode;

do $package$
declare
  operation constant text := current_setting('sod337.operation');
  graph constant text := 'reality_graph_law';
  prior public.nodes%rowtype;
  origin public.nodes%rowtype;
  proposed public.nodes%rowtype;
  expected public.nodes%rowtype;
  item record;
  apply_id uuid;
  next_deps text[];
  baseline jsonb;
begin
  if operation not in ('apply','rollback') then raise exception 'unknown operation'; end if;
  if not exists (
    select 1 from pg_trigger t join pg_proc f on f.oid=t.tgfoid
    where t.tgrelid='public.nodes'::regclass and t.tgname='trg_rule_compaction_integrity_guard_v1'
      and t.tgenabled in ('O','A') and current_setting('session_replication_role')='origin'
      and f.oid='public.fn_rule_compaction_integrity_guard_v1()'::regprocedure
      and md5(f.prosrc)='4403bbdea96dae3901f290f68a92ed28'
  ) then raise exception 'expected active contract guard'; end if;
  if exists (
    select 1 from (values
      ('reality_graph_law',8,'acfd7ddb465e92f4a9c84fc1c308062d'),
      ('canonical_methods_registry_law',6,'adbed114eb0baedddb2218fd5c460dac')
    ) as target(rule_id,v,digest)
    where not exists (select 1 from public.nodes n where n.type='rule' and n.is_active
      and n.rule_id=target.rule_id and n.rule_version=target.v
      and n.metadata#>>'{owner_routing,canonical_owner}'=n.rule_id and md5(to_jsonb(n)::text)=target.digest)
  ) then raise exception 'target owner or version drift'; end if;
  if (select count(distinct rule_id) from public.nodes where type='rule'
      and rule_id in ('unified_graph_law','gematria_methods_catalog')) <> 2
    or exists (select 1 from public.nodes where type='rule' and is_active
      and rule_id in ('unified_graph_law','gematria_methods_catalog'))
    then raise exception 'retirement drift'; end if;

  for item in select * from (values
      ('cross_vs_convergence_criteria', 4, 'ced6283d-595c-4f07-abfa-1b8518f973e0'::uuid, 'cfacc2dd25b9e19cd544e0f1903c4d32', 'reality_graph_law', 'בעת ספירת ראיות להתכנסות, זהות הישות והקשר נלקחת מחוק גרף המציאות (reality_graph_law). הופעה נוספת של אותה ישות במשטח אחר אינה ראיה עצמאית.'),
      ('engine_governance_registry_authority_law', 1, 'ca3796f7-1b12-44ca-a3fd-f1bf3cfabb08'::uuid, '616b65c1e1f47fa611ec41636a363800', 'engine_governance_registry_authority_law', 'זהות השיטה ושלב מחזור החיים נבדקים ב־public.gematria_methods לפי canonical_methods_registry_law. רישום שיטה כשלעצמו אינו אישור לסריקה.'),
      ('gematria_auto_registry_law', 2, '737e53d8-0464-4058-b7f2-9753a2940b22'::uuid, '76c226ba654f879bcba8aa5f7910995c', 'project_codex.gematria_engine', 'בקליטת גימטריה, זהות הצומת והקשרים נקבעת לפי reality_graph_law. אימות הערך במנוע והחלטת פרסום נשארים בשערים הקיימים.'),
      ('research_object_identity_invariant_law', 2, 'e9cf65c7-49e4-4f59-b3d2-cc4960456b3e'::uuid, 'd6109fbb8a4622839a3530aca4bfc332', 'docs/research-studio-v1-contract.md', 'לצורך קישור ממצא לגרף, reality_graph_law קובע את זהות הישות. מפתח המקור והטענה הקנוניים נשמרים כפי שהוגדרו בחוזה זה.'),
      ('truth_axes_foundation_law', 3, 'af98045a-9ec8-4d7b-a1e9-d6ab93cacef1'::uuid, '595c5515631c99c996784b22bc38bac6', 'truth_axes_foundation_law', 'בעת הקרנת טענה למשטחים שונים, reality_graph_law קובע את זהות הישות המשותפת. זהות משותפת כשלעצמה אינה משנה אימות, ממשל או הרשאת פרסום.')
  ) as b(family,v,origin_id,digest,owner,routing_clause)
  loop
    select * into strict origin from public.nodes where id=item.origin_id;
    -- Reconstruct the original active bytes. Retirement may add only the guard's transaction mark.
    baseline := (to_jsonb(origin) || jsonb_build_object('is_active',true,'metadata',origin.metadata - 'rule_guard'));
    if md5(baseline::text) <> item.digest
       or origin.metadata#>>'{owner_routing,canonical_owner}' is distinct from item.owner
       or origin.metadata#>>'{compaction_v1,canonical_owner}' is distinct from item.owner
       then raise exception 'source or owner drift: %',item.family; end if;
    select * into strict prior from public.nodes where type='rule' and is_active and rule_id=item.family;
    if exists (select 1 from public.nodes where type='rule' and rule_id=item.family and rule_version>prior.rule_version)
      then raise exception 'newer history: %',item.family; end if;
    if item.family='engine_governance_registry_authority_law' then
      next_deps := array_remove(origin.depends_on,'gematria_methods_catalog');
    else
      next_deps := array_replace(origin.depends_on,'unified_graph_law',graph);
    end if;
    apply_id := md5('337-retired-refs-20261130/apply/'||item.family)::uuid;
    if operation='apply' then
      if prior.id<>origin.id or md5(to_jsonb(prior)::text)<>item.digest then
        raise exception 'apply requires exact original: %',item.family; end if;
      -- A new edge source -> graph closes a cycle iff graph already reaches source.
      -- The only added target is this one graph root. Removal cannot create a cycle.
      if item.family<>'engine_governance_registry_authority_law' and exists (
        with recursive reachable(rule_id) as (
          values(graph) union
          select d from reachable r join public.nodes n on n.rule_id=r.rule_id and n.type='rule' and n.is_active
          cross join lateral unnest(n.depends_on) d
        ) select 1 from reachable where rule_id=item.family
      ) then raise exception 'new cycle: %',item.family; end if;
    else
      expected := origin;
      expected.id := apply_id;
      expected.is_active := true;
      expected.metadata := expected.metadata-'rule_guard';
      expected.depends_on := next_deps;
      expected.description := origin.description || E'\n\n' || item.routing_clause;
      expected.rule_version := item.v+1;
      expected.supersedes_version := item.v;
      expected.created_at := prior.created_at;
      if to_jsonb(prior) is distinct from to_jsonb(expected) then
        raise exception 'rollback requires exact applied version: %',item.family; end if;
    end if;
    proposed := prior;
    proposed.id := case when operation='apply' then apply_id
      else md5('337-retired-refs-20261130/rollback/'||item.family)::uuid end;
    proposed.created_at := transaction_timestamp();
    proposed.rule_version := prior.rule_version+1;
    proposed.supersedes_version := prior.rule_version;
    proposed.depends_on := case when operation='apply' then next_deps else origin.depends_on end;
    proposed.description := case when operation='apply' then origin.description || E'\n\n' || item.routing_clause
      else origin.description end;
    proposed.metadata := proposed.metadata-'rule_guard';
    update public.nodes set is_active=false where id=prior.id and is_active;
    if not found then raise exception 'active predecessor disappeared: %',item.family; end if;
    insert into public.nodes select (proposed).* returning * into expected;
    if to_jsonb(expected) is distinct from to_jsonb(proposed) then
      raise exception 'unexpected write transformation: %',item.family; end if;
  end loop;
  if operation='apply' and exists (
    select 1 from public.nodes where type='rule' and is_active
      and depends_on && array['unified_graph_law','gematria_methods_catalog']
  ) then raise exception 'unexpected active reader of a retired target'; end if;
end
$package$;
