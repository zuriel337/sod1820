-- Read-only export for the isolated rehearsal. It contains contract data only.
-- Save the single "fixture" JSON value locally. Keep this export outside Git.
with selected as (
 select n.*, n.rule_id in ('cross_vs_convergence_criteria','gematria_auto_registry_law',
   'research_object_identity_invariant_law','truth_axes_foundation_law','engine_governance_registry_authority_law',
   'unified_graph_law','gematria_methods_catalog','reality_graph_law','canonical_methods_registry_law') as exact
 from public.nodes n where n.type='rule' and n.rule_id is not null
)
select jsonb_build_object(
 'rows',(select jsonb_agg(case when exact then to_jsonb(s)-'exact' else jsonb_build_object(
   'type','rule','id',id,'label',rule_id,'rule_id',rule_id,'rule_version',rule_version,'is_active',is_active,
   'depends_on',depends_on,'metadata',jsonb_build_object('owner_routing',metadata->'owner_routing',
   'compaction_v1',metadata->'compaction_v1')) end order by rule_id,rule_version)
   from selected s where is_active or (exact and rule_id in ('unified_graph_law','gematria_methods_catalog'))),
 'guard',(select pg_get_functiondef('public.fn_rule_compaction_integrity_guard_v1()'::regprocedure)),
 'triggers',(select jsonb_agg(pg_get_triggerdef(oid) order by tgname) from pg_trigger
   where tgrelid='public.nodes'::regclass and tgfoid='public.fn_rule_compaction_integrity_guard_v1()'::regprocedure),
 'views',(select jsonb_object_agg(viewname,definition) from pg_views where schemaname='public'
   and viewname in ('rules_active','rules_dependency_tree')),
 'codex',(select jsonb_agg(slug) from public.project_codex where slug='gematria_engine')
) as fixture;
