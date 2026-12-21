-- 337 · PROPOSAL ONLY. Separate explicit authority required. Not a migration.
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
    if live.rule_version is distinct from p.base + 0
       or live.supersedes_version is distinct from p.base + 0 - 1
       or encode(sha256(convert_to(src.description,'UTF8')),'hex') is distinct from p.original
       or encode(sha256(convert_to(live.description,'UTF8')),'hex') is distinct from p.original
       or encode(sha256(convert_to((src.metadata-'rule_guard')::text,'UTF8')),'hex') is distinct from p.meta_hash
       or (live.metadata-'rule_guard') is distinct from (src.metadata-'rule_guard')
       or live.depends_on is distinct from src.depends_on
       or live.id is distinct from p.source_id
       or exists(select from public.nodes where type='rule' and rule_id=p.k and rule_version>live.rule_version)
    then raise exception '337 contract drift %',p.k; end if;
    if p.k = 'deploy_on_request' then
      next_text := $header$[deploy_on_request v7 · EXTEND_EXISTING · 337 · אימות צמד חוקי האישור בלבד. שינוי גרסה או נוסח מחייב בדיקה ואישור חדשים.]
$header$ || replace(src.description, 'כשגרסאות v6 ו־inter_agent_coordination_law v22 פעילות יחד', 'כאשר deploy_on_request v7 ו־inter_agent_coordination_law v24 בלבד פעילים יחד בגיבובי SHA256 המדויקים שנבדקו ונקבעו בשער');
    else
      next_text := $header$[inter_agent_coordination_law v24 · EXTEND_EXISTING · 337 · אימות צמד חוקי האישור בלבד. שינוי גרסה או נוסח מחייב בדיקה ואישור חדשים.]
$header$ || replace(replace(src.description, 'רק כש־deploy_on_request v6 והוראות האכיפה התואמות פעילות', 'רק כאשר inter_agent_coordination_law v24 ו־deploy_on_request v7 בלבד פעילים יחד בגיבובי SHA256 המדויקים שנבדקו ונקבעו בשער והוראות האכיפה התואמות פעילות'),
        'חבילת האישור ב־§0.4 שהתייחסה ל־v22 חלה על הגרסה הפעילה של החוק.',
        'חבילת האישור ב־§0.4 חלה רק על הצמד המדויק שלעיל. כל גרסה אחרת מחייבת בדיקה ואישור חדשים.');
    end if;
    expected := p.proposed;
    if encode(sha256(convert_to(next_text,'UTF8')),'hex') is distinct from expected
    then raise exception '337 unexpected text %',p.k; end if;
    update public.nodes set is_active=false where id=live.id and is_active;
    if not found then raise exception '337 inactive %',p.k; end if;
    insert into public.nodes(type,label,description,metadata,is_active,rule_id,rule_version,depends_on,supersedes_version,weight,hebrew_date,axis_theme,gallery_id,identity_key)
    values ('rule',p.k||' v'||(live.rule_version+1)||' · 337 reviewed package pair',next_text,src.metadata-'rule_guard',true,p.k,live.rule_version+1,src.depends_on,live.rule_version,src.weight,src.hebrew_date,src.axis_theme,src.gallery_id,src.identity_key);
    select * into strict saved from public.nodes where type='rule' and rule_id=p.k and is_active;
    if saved.rule_version is distinct from live.rule_version+1 or saved.supersedes_version is distinct from live.rule_version
       or encode(sha256(convert_to(saved.description,'UTF8')),'hex') is distinct from expected
       or saved.depends_on is distinct from src.depends_on
       or (saved.metadata-'rule_guard') is distinct from (src.metadata-'rule_guard')
    then raise exception '337 verification failed %',p.k; end if;
  end loop;
end $pair$;
commit;
