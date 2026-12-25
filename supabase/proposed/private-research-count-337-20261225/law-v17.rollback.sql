-- Undoes law-v17.sql the rule tree's own way: the v16 text returns as v18, in one transaction. v16 and v17 stay as history.
begin;
set local lock_timeout = '5s';
do $run$
declare v_n int;
begin
  update public.nodes set is_active = false where type = 'rule' and rule_id = 'traffic_intelligence_law' and rule_version = 17 and is_active;
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'traffic_intelligence_law v17 is not active'; end if;
  insert into public.nodes(type, label, description, metadata, is_active, rule_id, rule_version, supersedes_version, depends_on, weight)
  select 'rule', b.label, b.description, (b.metadata - 'rule_guard') || jsonb_build_object('change', 'ROLLBACK_TO_V16'), true, b.rule_id, 18, 17, b.depends_on, b.weight
    from public.nodes b where b.id = '28aac23b-27f1-4f3f-a24f-11831eede1a5' and md5(b.description) = 'e16c77f864eb32c15bb740e304311fc5';
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'drift: v16 is not the approved text'; end if;
end $run$;
commit;
