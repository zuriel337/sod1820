-- PROPOSAL ONLY · 337 · 1bc01f3b-3dee-40dd-aee0-3a0b3af36e1e
-- Separate exact authorization required before execution. No migration runner.
begin;
set local lock_timeout = '3s';
do $package$
declare
  oldrow public.nodes%rowtype;
  src public.nodes%rowtype;
  cur public.nodes%rowtype;
  v record;
  next_text text;
  next_meta jsonb;
begin
  for v in select * from (values
    ('deploy_on_request',5,'d79db590-e8c0-4084-9211-74914daa9e2a'::uuid,
      '47a41b54f6d6b24baf6f312e4f3b134255f2ba6453e65c6219df1d0277b217a1',
      'de2311d0d76d4b80adb05e1b90ef025cb0d0ad7d0af496d534612e22d207d917',
      'c6ad6995902ef999b86e847217cdd36a68d3abbccb63dba01260ba4d3bd26eba',
      'Release v6 · explicit scoped package approval',
      $prefix$$prefix$),
    ('inter_agent_coordination_law',21,'e123675d-d09a-444b-aba5-e81950243729'::uuid,
      'f31dcc33d647d70cc975b705d3f7ffaf475d8faa084b8317bbd80119ddd6f62f',
      '85037d630f3e83920415e15b7da0732e556663e2d084bd6b2d5bd0714b9059c4',
      'bad27295b00e7dfe5bf82bac64c675eeb9d487a173d79280125421c01299082b',
      'Inter-Agent Coordination v22 · single manager and generated map order',
      $prefix$$prefix$)
  ) as p(k,base,id0,original,proposed,mhash,title,prefix) loop
    select * into strict oldrow from public.nodes where type='rule' and rule_id=v.k and is_active for update;
    select * into strict src from public.nodes where type='rule' and rule_id=v.k and rule_version=v.base and id=v.id0 for update;
    if oldrow.rule_version <> v.base+1
       or encode(sha256(convert_to(oldrow.description,'UTF8')),'hex') is distinct from v.proposed
       or encode(sha256(convert_to(src.description,'UTF8')),'hex') is distinct from v.original
       or encode(sha256(convert_to((src.metadata-'rule_guard')::text,'UTF8')),'hex') is distinct from v.mhash
       or exists(select from public.nodes where type='rule' and rule_id=v.k and rule_version>oldrow.rule_version)
       or oldrow.depends_on is distinct from src.depends_on
    then raise exception '337 contract drift %',v.k; end if;
    next_meta := (src.metadata-'rule_guard') || jsonb_build_object('release_package_337','work_log:1bc01f3b-3dee-40dd-aee0-3a0b3af36e1e','package_scope_only',true);
    if (oldrow.metadata-'rule_guard') is distinct from next_meta then raise exception '337 metadata drift %',v.k; end if;
    next_meta := src.metadata-'rule_guard';
    next_text := v.prefix||src.description;
    update public.nodes set is_active=false where id=oldrow.id and is_active;
    if not found then raise exception '337 inactive %',v.k; end if;
    insert into public.nodes(type,label,description,metadata,is_active,rule_id,rule_version,depends_on,supersedes_version,weight,hebrew_date,axis_theme,gallery_id,identity_key)
    values ('rule',src.label,next_text,next_meta,true,v.k,oldrow.rule_version+1,src.depends_on,oldrow.rule_version,src.weight,src.hebrew_date,src.axis_theme,src.gallery_id,src.identity_key);
    select * into strict cur from public.nodes where type='rule' and rule_id=v.k and is_active;
    if cur.rule_version<>oldrow.rule_version+1 or cur.supersedes_version is distinct from oldrow.rule_version
       or encode(sha256(convert_to(cur.description,'UTF8')),'hex') is distinct from v.original
       or (cur.metadata-'rule_guard') is distinct from next_meta then raise exception '337 verification failed %',v.k; end if;
  end loop;
end $package$;
commit;
