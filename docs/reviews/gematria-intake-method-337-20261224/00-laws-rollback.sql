-- 337 · undoes 00-laws by the rule tree's own way: the former text returns as the next version, in one transaction. No row is deleted or rewritten.
begin;
set local lock_timeout = '5s';
do $run$
declare r record; v_n int;
begin
  for r in select * from (values ('word_approval_required_law', 2, 1), ('gematria_auto_registry_law', 4, 3), ('writer_material_home_law', 9, 8)) x(rule, v, base) loop
    update public.nodes n set is_active = false where n.type = 'rule' and n.rule_id = r.rule and n.rule_version = r.v and n.is_active;
    get diagnostics v_n = row_count;
    if v_n <> 1 then raise exception '% v% is not active', r.rule, r.v; end if;
    insert into public.nodes(type, label, description, metadata, is_active, rule_id, rule_version, supersedes_version, depends_on, weight)
    select 'rule', b.label, b.description, (b.metadata - 'rule_guard') || jsonb_build_object('change', 'ROLLBACK_TO_V' || r.base), true, r.rule, r.v + 1, r.v, b.depends_on, b.weight
      from public.nodes b where b.type = 'rule' and b.rule_id = r.rule and b.rule_version = r.base;
  end loop;
end $run$;
commit;
