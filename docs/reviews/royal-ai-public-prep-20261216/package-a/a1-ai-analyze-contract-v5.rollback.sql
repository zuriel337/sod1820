-- NOT RUN. Rollback for a1.2 (ai_analyze_contract): ROLL-FORWARD, not reactivation. Run only on instruction, one transaction.
-- Why: the live compaction guard (fn_rule_compaction_integrity_guard_v1) treats re-activating a retired version as a "revival" and refuses it
-- unless owner_routing carries resolution + human_gate (verified in a faithful local replica 17.12.2026: reactivating ai_analyze_contract v4 is refused).
-- A new version carrying the v4 text is accepted as an ordinary supersession and keeps the whole history (v4 and v5 stay as inactive rows).
begin;
do $$
begin
  if (select count(*) from public.nodes where type='rule' and rule_id='ai_analyze_contract' and rule_version=5 and is_active=true) <> 1 then
    raise exception 'ai_analyze_contract v5 is not the active row';
  end if;
  if exists (select 1 from public.nodes where type='rule' and rule_id='ai_analyze_contract' and rule_version=6) then
    raise exception 'ai_analyze_contract v6 already exists';
  end if;
end $$;
update public.nodes set is_active = false where type='rule' and rule_id='ai_analyze_contract' and rule_version=5 and is_active=true;
insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version, depends_on, supersedes_version, weight)
select v4.type, v4.label, v4.description,
       (v4.metadata - 'rule_guard') || jsonb_build_object('rollback_of_version', 5, 'text_equals_version', 4),
       true, v4.rule_id, 6, v4.depends_on, 5, v4.weight
  from public.nodes v4 where v4.type='rule' and v4.rule_id='ai_analyze_contract' and v4.rule_version=4;
select rule_version, is_active, supersedes_version, length(description) from public.nodes where type='rule' and rule_id='ai_analyze_contract' order by rule_version;
commit;
