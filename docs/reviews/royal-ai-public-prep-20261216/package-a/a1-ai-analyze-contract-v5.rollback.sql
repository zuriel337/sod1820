-- NOT RUN. Rollback for a1.2: reactivate ai_analyze_contract v4 (inactive v5 stays as history). Run only on instruction, one transaction.
begin;
do $$
begin
  if (select count(*) from public.nodes where type='rule' and rule_id='ai_analyze_contract' and rule_version=5 and is_active=true) <> 1 then
    raise exception 'ai_analyze_contract v5 is not the active row';
  end if;
end $$;
update public.nodes set is_active = false where type='rule' and rule_id='ai_analyze_contract' and rule_version=5;
update public.nodes set is_active = true  where type='rule' and rule_id='ai_analyze_contract' and rule_version=4;
select rule_version, is_active, length(description) from public.nodes where type='rule' and rule_id='ai_analyze_contract' order by rule_version;
commit;
