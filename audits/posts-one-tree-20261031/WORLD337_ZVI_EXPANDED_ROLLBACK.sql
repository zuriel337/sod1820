-- 337 | חזרה מאושרת עבור אצווה אחת לפי הקבלה המקורית שלה.
lock table public.nodes, public.edges, public.word_aliases in share row exclusive mode;
lock table public.gematria_words, public.research_objects, public.topic_cards, public.discoveries,
  public.hot_research_node_events, public.ti_demand_signals in share mode;

do $zvi_expanded_undo$
declare
  batch text := current_setting('world337.zvi_batch');
  planned_count integer;
  node_ids uuid[];
  edge_ids uuid[];
  removed integer;
begin
  select count(*) into planned_count from pg_temp.world337_zvi_plan;
  if current_setting('transaction_isolation') <> 'serializable'
    or planned_count not between 1 and 25
    or (select count(*) from pg_temp.world337_zvi_expanded_receipt) <> planned_count
    or (select count(distinct word_id) from pg_temp.world337_zvi_expanded_receipt) <> planned_count
    or (select count(distinct node_id) from pg_temp.world337_zvi_expanded_receipt) <> planned_count
    or (select count(distinct edge_id) from pg_temp.world337_zvi_expanded_receipt) <> planned_count
    or (select count(*) from public.nodes where metadata->>'source'=batch) <> planned_count
    or (select count(*) from public.edges where metadata->>'source'=batch) <> planned_count
  then raise exception '337: original complete receipt required'; end if;

  select array_agg(node_id),array_agg(edge_id) into node_ids,edge_ids
  from pg_temp.world337_zvi_expanded_receipt;
  if exists (select 1 from pg_temp.world337_zvi_expanded_receipt r
    left join pg_temp.world337_zvi_plan m on m.word_id=r.word_id
    left join public.nodes n on n.id=r.node_id
    left join public.edges e on e.id=r.edge_id
    where m.word_id is null or n.id is null or e.id is null
      or to_jsonb(n) is distinct from r.node_after or to_jsonb(e) is distinct from r.edge_after
      or n.metadata->>'source' is distinct from batch or e.metadata->>'source' is distinct from batch
      or n.type is distinct from 'entity' or n.identity_key is distinct from 'gw:'||r.word_id
      or n.label is distinct from m.phrase or e.relation_type is distinct from 'equals'
      or e.from_node is distinct from m.number_id or e.to_node is distinct from r.node_id)
    or exists (select 1 from public.edges e where (e.from_node=any(node_ids) or e.to_node=any(node_ids))
      and not (e.id=any(edge_ids)))
    or exists (select 1 from public.word_aliases where node_id=any(node_ids))
    or exists (select 1 from public.gematria_words where node_id=any(node_ids))
    or exists (select 1 from public.research_objects where promoted_node_id=any(node_ids))
    or exists (select 1 from public.topic_cards where node_id=any(node_ids))
    or exists (select 1 from public.discoveries where node_id=any(node_ids))
    or exists (select 1 from public.hot_research_node_events where node_id=any(node_ids))
    or exists (select 1 from public.ti_demand_signals where node_id=any(node_ids))
  then raise exception '337: receipt drift or a new graph dependency'; end if;

  delete from public.edges where id=any(edge_ids);
  get diagnostics removed=row_count;
  if removed<>planned_count then raise exception '337: incorrect rollback edge count'; end if;

  delete from public.nodes where id=any(node_ids);
  get diagnostics removed=row_count;
  if removed<>planned_count then raise exception '337: incorrect rollback node count'; end if;
end;
$zvi_expanded_undo$;
