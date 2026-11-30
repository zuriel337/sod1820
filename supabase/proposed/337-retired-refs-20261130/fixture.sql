-- Read-only export for the isolated rehearsal. It contains contract data only.
-- Save the single "fixture" JSON value locally. Keep this export outside Git.
with evidence(family,keep_history) as (values
  ('brand_spelling_law',false),
  ('worlds_color_law',false),
  ('logo_integrity_law',false),
  ('canonical_colors_law',false),
  ('legacy_content_protocol',false),
  ('deploy_on_request',false),
  ('ai_analyze_contract',false),
  ('experience_governance_foundation_v1_law',false),
  ('research_workspace_law',false),
  ('system_suggestions_law',false),
  ('sod1820_canonical_identity_law',false),
  ('content_translation_law',false),
  ('person_foundation_contract_law',false),
  ('research_intake_foundation_contract_law',false),
  ('raziel_companion_layer_law',false),
  ('site_flags_lock_law',false),
  ('golden_entity_law',false),
  ('ai_quota_law',true),
  ('big_number',false),
  ('canonical_methods_registry_law',false),
  ('convergence_explanation_law',true),
  ('convergence_single_trigger',true),
  ('cross_vs_convergence_criteria',false),
  ('engine_governance_registry_authority_law',false),
  ('essence_appendix',true),
  ('everything_additive_law',true),
  ('featured_cross_insight_law',true),
  ('foundation_closure_protocol_law',false),
  ('gematria_auto_registry_law',false),
  ('gematria_methods_catalog',true),
  ('messiah_frequency_in_every_person_law',true),
  ('never_silent_metatron_law',true),
  ('platform_tiers_law',false),
  ('raziel_full_answer_and_route_law',false),
  ('raziel_routing_law',false),
  ('reality_graph_law',false),
  ('research_gold_hints_law',false),
  ('research_object_identity_invariant_law',false),
  ('research_strategy_layer_law',false),
  ('research_two_pass_law',true),
  ('shitat_haechad_alef_law',false),
  ('truth_axes_foundation_law',false),
  ('unified_graph_law',true)
), selected as (
 select n.*, e.family is not null as exact from public.nodes n
 left join evidence e on e.family=n.rule_id
 where n.type='rule' and n.rule_id is not null and (n.is_active or e.keep_history)
)
select jsonb_build_object(
 'rows',(select jsonb_agg(case when exact then to_jsonb(s)-'exact' else jsonb_build_object(
   'type','rule','id',id,'label',rule_id,'rule_id',rule_id,'rule_version',rule_version,'is_active',is_active,
   'depends_on',depends_on,'metadata',jsonb_build_object('owner_routing',metadata->'owner_routing',
   'compaction_v1',metadata->'compaction_v1')) end order by rule_id,rule_version)
   from selected s),
 'pointers',(select jsonb_agg(jsonb_build_object('id',id,'slug',slug,'body',body) order by slug) from public.project_codex where slug in ('_index','branches_deploy')),
 'guard',(select pg_get_functiondef('public.fn_rule_compaction_integrity_guard_v1()'::regprocedure)),
 'triggers',(select jsonb_agg(pg_get_triggerdef(oid) order by tgname) from pg_trigger
   where tgrelid='public.nodes'::regclass and tgfoid='public.fn_rule_compaction_integrity_guard_v1()'::regprocedure),
 'views',(select jsonb_object_agg(viewname,definition) from pg_views where schemaname='public'
   and viewname in ('rules_active','rules_dependency_tree','rules_layer')),
 'codex',(select jsonb_agg(slug) from public.project_codex where slug in ('gematria_engine','numeric_rule_family_index','publishing_conventions'))
) as fixture;
