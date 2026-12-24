-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA. Independent of files 01 to 05.
-- File 6: the 66 missing links between a public topic and a number already written on its card. The topic, the number and the card all exist; only the link in
-- the one tree is missing (56 public cards; one draft card, with four numbers, is left out). No node, card, number or finding is created or changed.
-- The kind of link follows the existing rule of the tree: a card of one number "converges_on" it, a card of several numbers "contains" them.
-- The list is recomputed and must be exactly the approved one, by count and fingerprint.
begin;
set local lock_timeout = '5s';
do $run$
declare v_n int; v_h text; v_ids jsonb;
begin
  create temp table pick on commit drop as
    select distinct t.node_id, k.id as number_id, case when cardinality(t.numbers) = 1 then 'converges_on' else 'contains' end as rel
      from public.topic_cards t cross join lateral unnest(t.numbers) n join public.nodes k on k.type = 'number' and k.is_active and k.label = n::text
     where t.status = 'approved' and t.node_id is not null and exists (select 1 from public.topic_cards_public v where v.slug = t.slug)
       and not exists (select 1 from public.edges e where (e.from_node = t.node_id and e.to_node = k.id) or (e.from_node = k.id and e.to_node = t.node_id));
  select count(*), md5(string_agg(node_id::text || '>' || number_id::text, ',' order by node_id, number_id)) into v_n, v_h from pick;
  if v_n <> 66 or v_h <> 'c6276bb525eb33a8a78831b3701b6c66' then raise exception 'the missing links are not the approved list (% now)', v_n; end if;
  with w as (insert into public.edges(from_node, to_node, relation_type, metadata)
    select node_id, number_id, rel, jsonb_build_object('source', 'topic_cards.numbers', 'task', 'world-classification-337') from pick returning id)
  select jsonb_agg(id) into v_ids from w;
  insert into public.decision_ledger(decision_type, subject_type, subject_ref, candidate, domain, human_decision, human_reason, decided_by, status)
  values ('material_restore', 'research_material', 'links', jsonb_build_object('list', 'links', 'rows', v_n, 'fingerprint', v_h, 'at', now(), 'ids', v_ids),
          'reality_graph', 'approve', 'ZURIEL: links missing from the one tree', 'ZURIEL', 'executed');
end $run$;
commit;
