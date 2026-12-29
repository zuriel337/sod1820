-- PROPOSED, not applied. The way back from platform_tiers_law v7: version 8 carries v6's exact text. History stays (v6 and v7 are kept, inactive).
begin;
do $v8$
declare v6 public.nodes%rowtype; v7 public.nodes%rowtype;
begin
  select * into v7 from public.nodes where type = 'rule' and rule_id = 'platform_tiers_law' and is_active for update;
  select * into v6 from public.nodes where type = 'rule' and rule_id = 'platform_tiers_law' and rule_version = 6;
  if v7.rule_version is distinct from 7 or md5(v7.description) <> '26c6793d1dbb74f18c8c3fda6dff69c7' then raise exception 'the active version is not the v7 this file undoes'; end if;
  if md5(v6.description) is distinct from 'd083e1438f293baa67fe0858224241ec' then raise exception 'v6 is not the recorded text'; end if;
  update public.nodes set is_active = false where id = v7.id;
  insert into public.nodes (type, label, description, metadata, is_active, rule_id, rule_version, depends_on, supersedes_version, weight)
  values ('rule', '👑 Access & Entitlement Foundation v8 — the text of v6', v6.description, v6.metadata - 'rule_guard', true, 'platform_tiers_law', 8, v6.depends_on, 7, v6.weight);
end $v8$;
commit;
