-- Way back from law-v18.apply.sql. The rule guard does not let a retired version return, so v17's exact text comes back as v19. No row is deleted or rewritten.
begin;
set local lock_timeout='5s';
do $back$
declare v17 public.nodes%rowtype; v18 public.nodes%rowtype;
begin
  select * into v18 from public.nodes where type='rule' and rule_id='traffic_intelligence_law' and is_active for update;
  if v18.rule_version is distinct from 18 then raise exception 'the active version is not v18'; end if;
  select * into v17 from public.nodes where type='rule' and rule_id='traffic_intelligence_law' and rule_version=17;
  if md5(v17.description) is distinct from '77c623fb7798c6fc9e3eb6b734ba9b77' then raise exception 'v17 is not the text that was read'; end if;
  update public.nodes set is_active=false where id=v18.id;
  insert into public.nodes(type,label,description,metadata,is_active,rule_id,rule_version,supersedes_version,depends_on,weight)
  values ('rule',v17.label,v17.description,(v17.metadata - 'rule_guard') || jsonb_build_object('change','ROLLBACK_TO_V17','supersedes','v18'),
    true,'traffic_intelligence_law',19,18,v17.depends_on,v17.weight);
end $back$;
commit;
