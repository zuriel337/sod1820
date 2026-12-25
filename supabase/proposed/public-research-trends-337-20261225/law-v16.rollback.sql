-- PROPOSAL ONLY. Undoes law-v16.sql the rule tree's own way: the v15 text returns as v17, in one transaction. v15 and v16 stay as history. Run after rollback.sql.
begin;
set local lock_timeout = '5s';
do $run$
declare v_n int;
begin
  update public.nodes set is_active = false where type = 'rule' and rule_id = 'traffic_intelligence_law' and rule_version = 16 and is_active;
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'traffic_intelligence_law v16 is not active'; end if;
  insert into public.nodes(type, label, description, metadata, is_active, rule_id, rule_version, supersedes_version, depends_on, weight)
  select 'rule', b.label, b.description, (b.metadata - 'rule_guard') || jsonb_build_object('change', 'ROLLBACK_TO_V15'), true, b.rule_id, 17, 16, b.depends_on, b.weight
    from public.nodes b where b.id = 'ca89f7e8-8f83-44d6-8b49-28c82ff43853' and md5(b.description) = '46a80ab6f4d26a42ae647d3d6f80d81b';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'drift: v15 is not the approved text'; end if;
end $run$;
commit;
