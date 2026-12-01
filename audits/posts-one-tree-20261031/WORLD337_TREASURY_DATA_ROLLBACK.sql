-- 337 | תרגול חזרה לחיבורי הפוסטים. הטוען מייבא את הקבלה המקורית
-- ל-pg_temp.world337_post_receipt בתוך עסקת SERIALIZABLE לפני טעינת הקובץ.
lock table public.nodes, public.edges, public.word_aliases in share row exclusive mode;
lock table public.gematria_words, public.research_objects, public.topic_cards, public.discoveries,
  public.hot_research_node_events, public.ti_demand_signals in share mode;

do $world337_posts_undo$
declare
  node_ids uuid[];
  edge_ids uuid[];
  removed integer;
begin
  if current_setting('transaction_isolation') <> 'serializable'
    or (select count(*) from pg_temp.world337_post_receipt) <> 25
    or (select count(*) from pg_temp.world337_post_receipt where graph_table='nodes') <> 9
    or (select count(*) from pg_temp.world337_post_receipt where graph_table='edges') <> 16
  then raise exception '337: original post graph receipt required'; end if;

  select array_agg(id) filter(where graph_table='nodes'),array_agg(id) filter(where graph_table='edges')
  into node_ids,edge_ids from pg_temp.world337_post_receipt;
  if exists (select 1 from pg_temp.world337_post_receipt r where
        r.row_after#>>'{metadata,source}' is distinct from 'world_337_batch_03'
        or r.row_after->>'id' is distinct from r.id::text)
    or exists (select 1 from pg_temp.world337_post_receipt r
        left join public.nodes n on n.id=r.id
        where r.graph_table='nodes' and (n.id is null or to_jsonb(n) is distinct from r.row_after
          or n.type not in ('post','entity','number')))
    or exists (select 1 from pg_temp.world337_post_receipt r
        left join public.edges e on e.id=r.id
        where r.graph_table='edges' and (e.id is null or to_jsonb(e) is distinct from r.row_after
          or e.relation_type not in ('equals','documents')))
    or exists (select 1 from public.edges where (from_node=any(node_ids) or to_node=any(node_ids)) and not (id=any(edge_ids)))
    or exists (select 1 from public.word_aliases where node_id=any(node_ids))
    or exists (select 1 from public.gematria_words where node_id=any(node_ids))
    or exists (select 1 from public.research_objects where promoted_node_id=any(node_ids))
    or exists (select 1 from public.topic_cards where node_id=any(node_ids))
    or exists (select 1 from public.discoveries where node_id=any(node_ids))
    or exists (select 1 from public.hot_research_node_events where node_id=any(node_ids))
    or exists (select 1 from public.ti_demand_signals where node_id=any(node_ids))
  then raise exception '337: post graph receipt drift or a new dependency'; end if;

  delete from public.edges where id=any(edge_ids);
  get diagnostics removed = row_count;
  if removed <> 16 then raise exception '337: post edge rollback count changed'; end if;

  delete from public.nodes where id=any(node_ids);
  get diagnostics removed = row_count;
  if removed <> 9 then raise exception '337: post node rollback count changed'; end if;
end;
$world337_posts_undo$;
