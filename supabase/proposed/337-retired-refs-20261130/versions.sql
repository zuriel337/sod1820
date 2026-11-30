-- Same guarded history-preserving transition for both packages and both directions.
lock table public.nodes in share row exclusive mode;

do $package$
declare
  operation constant text := current_setting('sod337.operation');
  batch constant text := current_setting('sod337.batch');
  prefix constant text := case batch when 'a' then '337-retired-refs-20261130/'
                                      else '337-retired-refs-20261130/'||batch||'/' end;
  prior public.nodes%rowtype;
  origin public.nodes%rowtype;
  proposed public.nodes%rowtype;
  expected public.nodes%rowtype;
  item record;
  apply_id uuid;
  next_deps text[];
  baseline jsonb;
  installed public.nodes%rowtype;
  marker record;
begin
  if batch not in ('a','b','c','d') or operation not in ('apply','rollback') then raise exception 'unknown operation'; end if;
  if (select count(*) from pg_temp.ref_changes) <> (case batch when 'a' then 5 when 'b' then 8 when 'c' then 2 else 5 end)
     or (select count(*) from pg_temp.ref_changes c, lateral jsonb_object_keys(c.replacements) k)
       <> (case batch when 'a' then 5 when 'b' then 11 when 'c' then 2 else 9 end) then raise exception 'incomplete package'; end if;
  if not exists (
    select 1 from pg_trigger t join pg_proc f on f.oid=t.tgfoid
    where t.tgrelid='public.nodes'::regclass and t.tgname='trg_rule_compaction_integrity_guard_v1'
      and t.tgenabled in ('O','A') and current_setting('session_replication_role')='origin'
      and f.oid='public.fn_rule_compaction_integrity_guard_v1()'::regprocedure
      and md5(f.prosrc)='4403bbdea96dae3901f290f68a92ed28'
  ) then raise exception 'expected active contract guard'; end if;
  for marker in select * from (values
    ('b','research_gold_hints_law'),('c','big_number'),('d','experience_governance_foundation_v1_law')
  ) m(stage,family) loop
    if marker.stage>batch and operation='rollback' and exists (
      select from public.nodes where id=md5('337-retired-refs-20261130/'||marker.stage||'/apply/'||marker.family)::uuid
    ) and not exists (
      select from public.nodes where id=md5('337-retired-refs-20261130/'||marker.stage||'/rollback/'||marker.family)::uuid
    ) then raise exception 'rollback requires exact applied order'; end if;
    if marker.stage<batch and not exists (
      select from public.nodes where is_active and id=md5('337-retired-refs-20261130/'||marker.stage||'/apply/'||marker.family)::uuid
    ) then raise exception 'missing preceding package: %',marker.stage; end if;
  end loop;
  for item in select * from pg_temp.ref_targets loop
    select * into origin from public.nodes where id=item.id and type='rule' and rule_id=item.family;
    if not found then raise exception 'target owner or version drift'; end if;
    baseline := to_jsonb(origin)||jsonb_build_object('is_active',true,'metadata',origin.metadata-'rule_guard');
    if item.ignore_created then baseline := baseline-'created_at'; end if;
    if md5(baseline::text)<>item.digest or not exists (
      select from public.nodes n where n.type='rule' and n.rule_id=item.family and n.is_active
        and (n.id=item.id or (operation='rollback' and pg_temp.ref_restored(item.id,n.id,batch)))
    ) then raise exception 'target owner or version drift'; end if;
  end loop;
  if batch in ('a','b','c') and exists (
    select from pg_temp.ref_changes c cross join lateral jsonb_object_keys(c.replacements) old(family)
    where not exists (select from public.nodes n where n.type='rule' and n.rule_id=old.family)
       or exists (select from public.nodes n where n.type='rule' and n.rule_id=old.family and n.is_active)
  ) then raise exception 'retirement drift'; end if;
  if batch='c' and exists (
    select from (values
      ('53b3cd70-9bc2-4c99-882c-12e3bae21689'::uuid,'essence_appendix',1,'5ce9a4c379c958b251c20a53581155a8'),
      ('358b2186-27b2-4f70-a1ab-4e360aaff004'::uuid,'messiah_frequency_in_every_person_law',3,'e0f71457b161b63425e58c6e4aa91042')
    ) a(id,family,v,digest) where not exists (select from public.nodes n
      where n.id=a.id and n.type='rule' and not n.is_active and n.rule_id=a.family
        and n.rule_version=a.v and md5(n.description)=a.digest)
  ) then raise exception 'archived source mismatch'; end if;

  for item in select * from pg_temp.ref_changes order by seq loop
    select * into origin from public.nodes where id=item.origin_id;
    if not found then raise exception 'missing exact package predecessor: %',item.family; end if;
    baseline := to_jsonb(origin) || jsonb_build_object('is_active',true,'metadata',origin.metadata-'rule_guard');
    if item.ignore_created then baseline := baseline-'created_at'; end if;
    if md5(baseline::text) <> item.digest or origin.rule_id is distinct from item.family
       or origin.rule_version is distinct from item.v
       or origin.metadata#>>'{owner_routing,canonical_owner}' is distinct from item.owner
       or origin.metadata#>>'{compaction_v1,canonical_owner}' is distinct from item.owner
       then raise exception 'source or owner drift: %',item.family; end if;
    select * into strict prior from public.nodes where type='rule' and rule_id=item.family and is_active;
    if exists (select from public.nodes where type='rule' and rule_id=item.family and rule_version>prior.rule_version)
      then raise exception 'newer history: %',item.family; end if;
    if exists (select from jsonb_object_keys(item.replacements) k where
      (select count(*) from unnest(origin.depends_on) d where d=k)<>1)
      then raise exception 'incorrect source dependencies: %',item.family; end if;
    select array(select dest from (
      select ord,case when item.replacements ? dep then item.replacements->>dep else dep end as dest
      from unnest(origin.depends_on) with ordinality u(dep,ord)
    ) routed where dest is not null order by ord) into next_deps;
    if cardinality(next_deps)<>(select count(distinct dep) from unnest(next_deps) dep) then
      raise exception 'duplicate dependency: %',item.family; end if;
    apply_id := md5(prefix||'apply/'||item.family)::uuid;
    if operation='apply' then
      if prior.id<>origin.id or prior.metadata ? 'rule_guard' then
        raise exception 'apply requires exact original: %',item.family; end if;
    else
      expected := origin;
      expected.id := apply_id;
      expected.rule_version := item.v+1;
      expected.supersedes_version := item.v;
      select * into installed from public.nodes where id=apply_id;
      if not found or (batch='a' and not item.followed_by_b and prior.id<>apply_id)
         or not pg_temp.ref_restored(apply_id,prior.id,batch) then
        raise exception 'rollback requires exact applied version: %',item.family; end if;
      expected.is_active := true;
      expected.metadata := expected.metadata-'rule_guard';
      expected.depends_on := next_deps;
      expected.description := origin.description || E'\n\n' || item.routing_clause;
      expected.created_at := installed.created_at;
      installed.is_active := true;
      installed.metadata := installed.metadata-'rule_guard';
      if to_jsonb(installed) is distinct from to_jsonb(expected) or pg_temp.ref_payload(prior) is distinct from pg_temp.ref_payload(expected) then
        raise exception 'rollback requires exact applied version: %',item.family; end if;
    end if;
    proposed := prior;
    proposed.id := md5(prefix||operation||'/'||item.family)::uuid;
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
  if batch='d' and operation='apply' and exists (
    with recursive edges(src,dst) as (select n.rule_id,d from public.nodes n, lateral unnest(n.depends_on) d
      where n.type='rule' and n.is_active), reach(src,dst) as (select * from edges union
      select r.src,e.dst from reach r join edges e on e.src=r.dst)
    select from reach where src=dst
  ) then raise exception 'remaining hard dependency cycle'; end if;
  if operation='apply' then
    if batch<>'d' and exists (select from pg_temp.ref_changes c, lateral jsonb_object_keys(c.replacements) k
      join public.nodes n on n.type='rule' and n.is_active and k=any(n.depends_on))
      then raise exception 'unexpected active reader of a retired target'; end if;
    -- Test newly added edges against the final active graph, including interactions within this transaction.
    if exists (
      with recursive added(src,dst) as (
        select c.family,r.value from pg_temp.ref_changes c cross join lateral jsonb_each_text(c.replacements) r
        where r.value is not null
      ), reach(src,dst) as (
        select * from added union
        select r.src,d from reach r join public.nodes n on n.rule_id=r.dst and n.type='rule' and n.is_active
        cross join lateral unnest(n.depends_on) d
      ) select from reach where src=dst
    ) then raise exception 'new dependency cycle'; end if;
  end if;
end
$package$;
