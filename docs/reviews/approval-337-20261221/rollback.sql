-- 337 · RECOVERY ONLY. Separate explicit authority required. Not a migration.
begin;
set local lock_timeout = '3s';
do $pair$
declare
  p record;
  src public.nodes%rowtype;
  live public.nodes%rowtype;
  saved public.nodes%rowtype;
  next_text text;
  expected text;
begin
  for p in select * from (values
    ('deploy_on_request', 6, '9fd335d7-7c1e-488a-aadd-f09099d1fd9b'::uuid,
     'de2311d0d76d4b80adb05e1b90ef025cb0d0ad7d0af496d534612e22d207d917',
     '683bc685d9422fb77cc56d05055658830b6a8da93e2975f356f5ef3ff306d143',
     '68ee5f058fd737f47b923c96c0697294d85fa129db40abda7e47eeb23fd53606'),
    ('inter_agent_coordination_law', 23, '234f90a5-fc40-418c-8dca-649d85dc8610'::uuid,
     'fd255d6f39add901ea9a83e7d535f926b27461a0518838f9f9192270a8750374',
     '552e126435fbdfe56b9121468b24d6ce70d6a07e094e4ce0ac0b87aa7c52f317',
     '4ab3acc9ad64ed956621e228fdafc8b6aac2a9e8a3faf4288c66defebe498300')
  ) as pins(k,base,source_id,original,proposed,meta_hash) loop
    select * into strict live from public.nodes where type='rule' and rule_id=p.k and is_active for update;
    select * into strict src from public.nodes where type='rule' and rule_id=p.k and rule_version=p.base and id=p.source_id for update;
    if live.rule_version is distinct from p.base + 1
       or live.supersedes_version is distinct from p.base + 1 - 1
       or encode(sha256(convert_to(src.description,'UTF8')),'hex') is distinct from p.original
       or encode(sha256(convert_to(live.description,'UTF8')),'hex') is distinct from p.proposed
       or encode(sha256(convert_to((src.metadata-'rule_guard')::text,'UTF8')),'hex') is distinct from p.meta_hash
       or (live.metadata-'rule_guard') is distinct from (src.metadata-'rule_guard')
       or live.depends_on is distinct from src.depends_on
       or src.is_active is distinct from false
       or exists(select from public.nodes where type='rule' and rule_id=p.k and rule_version>live.rule_version)
    then raise exception '337 contract drift %',p.k; end if;
    next_text := src.description;
    expected := p.original;
    if encode(sha256(convert_to(next_text,'UTF8')),'hex') is distinct from expected
    then raise exception '337 unexpected text %',p.k; end if;
    update public.nodes set is_active=false where id=live.id and is_active;
    if not found then raise exception '337 inactive %',p.k; end if;
    insert into public.nodes(type,label,description,metadata,is_active,rule_id,rule_version,depends_on,supersedes_version,weight,hebrew_date,axis_theme,gallery_id,identity_key)
    values ('rule',p.k||' v'||(live.rule_version+1)||' · 337 restore prior text',next_text,src.metadata-'rule_guard',true,p.k,live.rule_version+1,src.depends_on,live.rule_version,src.weight,src.hebrew_date,src.axis_theme,src.gallery_id,src.identity_key);
    select * into strict saved from public.nodes where type='rule' and rule_id=p.k and is_active;
    if saved.rule_version is distinct from live.rule_version+1 or saved.supersedes_version is distinct from live.rule_version
       or encode(sha256(convert_to(saved.description,'UTF8')),'hex') is distinct from expected
       or saved.depends_on is distinct from src.depends_on
       or (saved.metadata-'rule_guard') is distinct from (src.metadata-'rule_guard')
    then raise exception '337 verification failed %',p.k; end if;
  end loop;
end $pair$;
commit;
