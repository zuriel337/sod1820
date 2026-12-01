-- 337 | Isolated review. Undo only rows listed in the original cohort receipt.
lock table public.nodes, public.edges, public.word_aliases in share row exclusive mode;
lock table public.gematria_words, public.research_objects, public.research_candidates,
  public.research_contributions, public.topic_cards, public.discoveries,
  public.hot_research_node_events, public.ti_demand_signals, public.decision_ledger in share mode;

do $undo_zvi_research$
declare
  batch text := current_setting('world337.zvi_research_batch');
  planned integer;
  new_nodes integer;
  node_ids uuid[];
  edge_ids uuid[];
  removed integer;
begin
  select count(*),count(*) filter (where entity_id is null) into planned,new_nodes
  from pg_temp.world337_zvi_research_plan;
  if batch !~ '^world_337_zvi_research_[0-9]{2}$' or current_setting('transaction_isolation') <> 'serializable'
    or planned not between 1 and 25
    or (select count(*) from pg_temp.world337_zvi_research_receipt) <> planned
    or (select count(distinct word_id) from pg_temp.world337_zvi_research_receipt) <> planned
    or (select count(distinct node_id) from pg_temp.world337_zvi_research_receipt) <> planned
    or (select count(distinct edge_id) from pg_temp.world337_zvi_research_receipt) <> planned
    or (select count(*) from public.edges where metadata->>'source'=batch) <> planned
    or (select count(*) from public.nodes where metadata->>'source'=batch) <> new_nodes
  then raise exception '337: complete original receipt required'; end if;

  select coalesce(array_agg(node_id) filter (where created_node),'{}'),array_agg(edge_id) into node_ids,edge_ids
  from pg_temp.world337_zvi_research_receipt;
  if cardinality(node_ids)<>new_nodes or exists (select 1 from pg_temp.world337_zvi_research_receipt r
    left join pg_temp.world337_zvi_research_plan p on p.word_id=r.word_id
    left join public.nodes n on n.id=r.node_id
    left join public.edges e on e.id=r.edge_id
    where p.word_id is null or n.id is null or e.id is null
      or r.created_node is distinct from (p.entity_id is null)
      or (r.created_node and n.metadata->>'source' is distinct from batch)
      or (not r.created_node and n.id is distinct from p.entity_id)
      or to_jsonb(n) is distinct from r.node_after or to_jsonb(e) is distinct from r.edge_after
      or n.type is distinct from 'entity' or n.identity_key is distinct from 'gw:'||r.word_id
      or n.label is distinct from p.phrase or e.relation_type is distinct from 'equals'
      or e.metadata->>'source' is distinct from batch or e.from_node is distinct from p.number_id or e.to_node is distinct from r.node_id)
    or exists (select 1 from public.edges where (from_node=any(node_ids) or to_node=any(node_ids)) and not (id=any(edge_ids)))
    or exists (select 1 from public.word_aliases where node_id=any(node_ids))
    or exists (select 1 from public.gematria_words where node_id=any(node_ids))
    or exists (select 1 from public.research_objects where promoted_node_id=any(node_ids))
    or exists (select 1 from public.research_candidates where node_id=any(node_ids))
    or exists (select 1 from public.research_contributions where graph_node_id=any(node_ids))
    or exists (select 1 from public.topic_cards where node_id=any(node_ids))
    or exists (select 1 from public.discoveries where node_id=any(node_ids))
    or exists (select 1 from public.hot_research_node_events where node_id=any(node_ids))
    or exists (select 1 from public.ti_demand_signals where node_id=any(node_ids))
    or exists (select 1 from public.decision_ledger l where l.subject_type in ('node','edge','relation')
      and l.subject_ref in (select id::text from unnest(node_ids||edge_ids) id))
  then raise exception '337: receipt drift or a new graph dependency'; end if;

  delete from public.edges where id=any(edge_ids);
  get diagnostics removed=row_count;
  if removed<>planned then raise exception '337: incorrect rollback edge count'; end if;
  delete from public.nodes where id=any(node_ids);
  get diagnostics removed=row_count;
  if removed<>new_nodes then raise exception '337: incorrect rollback node count'; end if;
end;
$undo_zvi_research$;
