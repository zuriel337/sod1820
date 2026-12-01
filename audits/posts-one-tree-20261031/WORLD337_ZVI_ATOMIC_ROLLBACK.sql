-- 337 | קוד לתרגול ולאישור. הטוען מייבא את קבלת ההחלה המקורית
-- ל-pg_temp.world337_zvi_receipt, באותה צורה שהוחזרה אחרי ההחלה.
set local time zone 'UTC';
lock table public.nodes, public.edges, public.word_aliases in share row exclusive mode;
-- These are soft references. Prevent new references between the check and deletion.
lock table public.research_objects, public.topic_cards, public.discoveries,
  public.hot_research_node_events, public.ti_demand_signals in share mode;

do $world337_zvi_undo$
declare
  node_ids uuid[];
  removed integer;
begin
  if current_setting('transaction_isolation') <> 'serializable'
    or (select array_agg(value order by value) from pg_temp.world337_zvi_receipt)
      is distinct from array[18,310,620,686,1020]
  then raise exception '337 Zvi: original five-row rollback receipt required'; end if;

  select array_agg(node_id) into node_ids from pg_temp.world337_zvi_receipt;
  if exists (select 1 from pg_temp.world337_zvi_receipt r
    left join public.nodes n on n.id=r.node_id
    left join public.edges e on e.id=r.edge_id
    where n.id is null or e.id is null or to_jsonb(n) is distinct from r.node_after
      or to_jsonb(e) is distinct from r.edge_after or n.type is distinct from 'entity'
      or n.identity_key is distinct from 'gw:'||r.word_id or e.to_node is distinct from n.id
      or e.relation_type is distinct from 'equals'
      or n.metadata->>'source' is distinct from 'world_337_zvi_atomic_01'
      or e.metadata->>'source' is distinct from 'world_337_zvi_atomic_01'
      or e.metadata->>'value' is distinct from r.value::text)
    or exists (select 1 from public.edges e where (e.from_node=any(node_ids) or e.to_node=any(node_ids))
      and not exists (select 1 from pg_temp.world337_zvi_receipt r where r.edge_id=e.id))
    or exists (select 1 from public.word_aliases w where w.node_id=any(node_ids))
    or exists (select 1 from public.gematria_words w where w.node_id=any(node_ids))
    or exists (select 1 from public.research_objects r where r.promoted_node_id=any(node_ids))
    or exists (select 1 from public.topic_cards t where t.node_id=any(node_ids))
    or exists (select 1 from public.discoveries d where d.node_id=any(node_ids))
    or exists (select 1 from public.hot_research_node_events h where h.node_id=any(node_ids))
    or exists (select 1 from public.ti_demand_signals s where s.node_id=any(node_ids))
  then raise exception '337 Zvi: rollback receipt drift or a new graph dependency'; end if;

  delete from public.edges e using pg_temp.world337_zvi_receipt r where e.id=r.edge_id;
  get diagnostics removed = row_count;
  if removed <> 5 then raise exception '337 Zvi: rollback edge count changed'; end if;

  delete from public.nodes n using pg_temp.world337_zvi_receipt r where n.id=r.node_id;
  get diagnostics removed = row_count;
  if removed <> 5 then raise exception '337 Zvi: rollback node count changed'; end if;
end;
$world337_zvi_undo$;
