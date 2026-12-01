-- 337 | קוד לתרגול ולאישור. הטוען פותח עסקת SERIALIZABLE, נועל nodes ו-edges
-- במצב SHARE ROW EXCLUSIVE, וטוען ל-pg_temp.world337_zvi_preflight את תוצאת
-- WORLD337_ZVI_ATOMIC_PREFLIGHT.sql באותה עסקה. קבלה נשמרת לפני commit, והתוצאה מאומתת לאחריו.
set local time zone 'UTC';

create temporary table world337_zvi_receipt (
  value integer primary key,
  word_id uuid not null,
  node_id uuid not null unique,
  edge_id uuid not null unique,
  node_after jsonb not null,
  edge_after jsonb not null
) on commit preserve rows;

do $world337_zvi$
declare
  item record;
  word_node uuid;
  edge jsonb;
  node jsonb;
  all_existing boolean;
  edge_proof jsonb;
  node_proof jsonb;
  batch_key constant text := 'world_337_zvi_atomic_01';
begin
  if current_setting('transaction_isolation') <> 'serializable'
    or (select count(*) from pg_locks
        where pid=pg_backend_pid() and granted and mode='ShareRowExclusiveLock'
          and relation in('public.nodes'::regclass,'public.edges'::regclass)) <> 2
  then raise exception '337 Zvi: serializable graph lock required'; end if;

  if (select array_agg(value order by value) from pg_temp.world337_zvi_preflight)
      is distinct from array[18,310,620,686,1020]
    or (select sum(occurrences) from pg_temp.world337_zvi_preflight) is distinct from 8::numeric
    or (select sum(repeated_occurrences) from pg_temp.world337_zvi_preflight) is distinct from 3::numeric
    or exists (select 1 from pg_temp.world337_zvi_preflight where
        word_ok is not true or number_ok is not true or sources_ok is not true
        or prior_word_node is not null or visibility_tier is null or matching_word_nodes > 1
        or method is distinct from 'רגיל'
        or cardinality(sources) is distinct from occurrences::integer
        or cardinality(existing_findings) is distinct from occurrences::integer)
    or exists (select 1 from pg_temp.world337_zvi_preflight p join public.nodes n on n.id=p.number_node
        where public.fn_graph_space_is_public(n.metadata) is not true)
    or not exists (select 1 from public.gematria_methods where method_key='רגיל' and db_column='ragil'
      and version=1 and active and required_entitlement='public')
  then raise exception '337 Zvi: exact source, calculation or graph preflight changed'; end if;

  -- Row locks bind the captured serializable witness through commit.
  perform 1 from public.gematria_words w join pg_temp.world337_zvi_preflight p on p.word_id=w.id order by w.id for share of w;
  perform 1 from public.gematria_methods where method_key='רגיל' for share;
  perform 1 from public.research_objects r where r.id in (
    select unnest(p.existing_findings) from pg_temp.world337_zvi_preflight p
  ) order by r.id for share;
  perform 1 from public.channel_updates s where 'channel_updates:'||s.id in (
    select unnest(p.sources) from pg_temp.world337_zvi_preflight p
  ) order by s.id for share;

  select bool_and(matching_word_nodes=1) into all_existing from pg_temp.world337_zvi_preflight;
  if not all_existing and exists (select 1 from pg_temp.world337_zvi_preflight where not ready_for_link_approval)
    then raise exception '337 Zvi: partial batch or an unapproved identity'; end if;

  for item in select * from pg_temp.world337_zvi_preflight order by value loop
    node_proof := jsonb_build_object('space','core','source',batch_key,'value',item.value,
      'visibility_tier',item.visibility_tier);
    edge_proof := jsonb_build_object('space','core','source',batch_key,'method_key','רגיל',
      'method_version',1,'value',item.value,'scope','atomic_calculation',
      'source_ref',item.sources[1],'research_object_id',item.existing_findings[1],
      'source_occurrences',(select jsonb_agg(jsonb_build_object(
        'source_ref',item.sources[i],'research_object_id',item.existing_findings[i],
        'occurrence',case when i=1 then 'primary' else 'repeat' end) order by i)
        from generate_subscripts(item.sources,1) as positions(i)));
    if all_existing then
      select n.id into strict word_node from public.nodes n where n.type='entity'
        and n.identity_key='gw:'||item.word_id and n.label=item.phrase and n.is_active
        and n.metadata @> node_proof;
    else
      word_node := public.get_or_create_entity_node('entity',item.phrase,
        node_proof || jsonb_build_object('identity_key','gw:'||item.word_id));
      perform public.upsert_edge(item.number_node,word_node,'equals',edge_proof);
    end if;

    select to_jsonb(n) into strict node from public.nodes n where n.id=word_node;
    select to_jsonb(e) into strict edge from public.edges e where e.relation_type='equals'
      and ((e.from_node=item.number_node and e.to_node=word_node) or (e.from_node=word_node and e.to_node=item.number_node));
    if edge->>'from_node' is distinct from item.number_node::text or edge->>'to_node' is distinct from word_node::text
      or edge->'metadata' is distinct from edge_proof
      or node->>'identity_key' is distinct from 'gw:'||item.word_id
    then raise exception '337 Zvi: conflicting node or edge (%)',item.value; end if;

    if not all_existing then
      insert into pg_temp.world337_zvi_receipt(value,word_id,node_id,edge_id,node_after,edge_after)
        values (item.value,item.word_id,word_node,(edge->>'id')::uuid,node,edge);
    end if;
  end loop;
end;
$world337_zvi$;
