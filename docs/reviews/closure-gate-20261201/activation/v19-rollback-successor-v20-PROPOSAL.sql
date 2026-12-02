-- PROPOSAL ONLY: NOT APPLIED, NOT RUN AGAINST PRODUCTION (2.12.2026). ROLLBACK OF v19 BY A SUCCESSOR VERSION. A data change to the canonical law table:
-- needs ZURIEL's explicit approval of this exact file, and only makes sense AFTER v19 was applied.
-- Why a successor and not a reactivation of v18: the live guard (trg_rule_compaction_integrity_guard_v1, function md5 90b5917b1412be02f66d1f805241018c)
-- treats re-activating a retired row as a REVIVAL and refuses it without owner_routing.resolution AND an owner_routing.human_gate that resolves to a
-- work_log row naming the rule; v18 carries resolution RESOLVED and no human_gate. The only accepted revival rewrites the retired v18 metadata, so it is not used.
-- This file: v19 is retired and v20 is inserted in the SAME transaction (a supersession, not a revival). v20 carries the v18 body byte for byte, copies the v19
-- metadata minus rule_guard (the guard refuses an INSERT that carries it), and records that it supersedes v19. Nothing is deleted; v17, v18, v19 stay as history.
-- Proved only in the isolated drill v19-rollback-drill-realpg.sh against the live guard; never run in production.
begin;
do $$
begin
  if (select count(*) from public.nodes where type='rule' and rule_id='inter_agent_coordination_law' and is_active and rule_version=19) <> 1 then
    raise exception 'v19 is not the single active row: stop';
  end if;
  if exists (select 1 from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=20) then
    raise exception 'v20 already exists: stop';
  end if;
  if (select count(*) from public.nodes where type='rule' and rule_id='inter_agent_coordination_law' and rule_version=18 and not is_active
        and md5(description)='0ce1688c34a59353b42c2e1b53322c78') <> 1 then
    raise exception 'v18 is not the retired row with the expected body: stop';
  end if;
end $$;
update public.nodes set is_active=false where type='rule' and rule_id='inter_agent_coordination_law' and rule_version=19 and is_active;
insert into public.nodes (type,label,description,metadata,is_active,rule_id,rule_version,depends_on,supersedes_version,weight)
select v19.type,
       'Inter-Agent Coordination v20 — successor that restores the v18 text (rollback of v19)',
       v18.description,
       (v19.metadata - 'rule_guard') || jsonb_build_object('v20_rollback_of_v19', jsonb_build_object('restores_description_of_version',18,'no_new_system',true)),
       true, v19.rule_id, 20, v19.depends_on, 19, v19.weight
  from public.nodes v19 join public.nodes v18 on v18.rule_id=v19.rule_id and v18.rule_version=18
 where v19.type='rule' and v19.rule_id='inter_agent_coordination_law' and v19.rule_version=19;
do $$
begin
  if (select count(*) from public.nodes where rule_id='inter_agent_coordination_law' and is_active) <> 1
     or (select rule_version from public.nodes where rule_id='inter_agent_coordination_law' and is_active) <> 20
     or (select md5(description) from public.nodes where rule_id='inter_agent_coordination_law' and rule_version=20) <> '0ce1688c34a59353b42c2e1b53322c78' then
    raise exception 'v20 check failed: nothing is committed';
  end if;
end $$;
commit;
