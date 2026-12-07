-- NOT RUN. Rollback procedures (verified as a rolled-back dry run on 2026-12-07 against fn_rule_compaction_integrity_guard_v1).
-- The original "update ... set is_active = true where rule_version = 4" rollback is REFUSED by the guard (retired rule re-activated without an owner-creation verdict).
-- Each rollback needs ZURIEL's explicit approval at the time. It is NOT pre-approved.

-- ===== Rollback A3 (ai_analyze_contract v5 -> v4) =====
-- Step 0 (approval record, written ONLY after ZURIEL approves the rollback; topic must name the rule):
--   insert into public.work_log (topic, what_we_did, status, task_key, from_actor, to_actor)
--   values ('337 · החזרת ai_analyze_contract ל-v4 (אישור ZURIEL)', '<approval wording + time>', 'ZURIEL_APPROVAL_RECORDED', 'AI_ANALYZE_CONTRACT_ROLLBACK_337', 'CLAUDE', 'ZURIEL') returning id;  -- => <WL_ID>
-- Step 1 (one transaction):
--   begin;
--   update public.nodes set is_active = false where type='rule' and rule_id='ai_analyze_contract' and rule_version=5;
--   update public.nodes n set is_active = true,
--     metadata = n.metadata || jsonb_build_object('owner_routing', (n.metadata->'owner_routing')
--                || jsonb_build_object('resolution','SUPERSEDE_EXISTING','human_gate','work_log:<WL_ID>'))
--    where type='rule' and rule_id='ai_analyze_contract' and rule_version=4;   -- do NOT strip metadata.rule_guard
--   select rule_version,is_active from public.nodes where type='rule' and rule_id='ai_analyze_contract' order by 1;  -- expect v4 true, v5 false
--   commit;

-- ===== Rollback A2 (ai_quota_law v4 -> no active version, the pre-A2 state) =====
--   update public.nodes set is_active = false where type='rule' and rule_id='ai_quota_law' and rule_version=4;
