-- 337 | Isolated review only until the exact cohort is approved separately.
-- Only new graph rows. Existing entities, evidence and publication state are left intact.
lock table public.nodes, public.edges in share row exclusive mode;
lock table public.gematria_blocklist in share mode;

create temp table world337_zvi_research_receipt (
  word_id uuid primary key,
  node_id uuid not null unique,
  edge_id uuid not null unique,
  created_node boolean not null,
  node_after jsonb not null,
  edge_after jsonb not null
) on commit drop;

do $apply_zvi_research$
declare
  batch text := current_setting('world337.zvi_research_batch');
  planned integer;
  new_nodes integer;
  existing integer;
  item record;
  word_node uuid;
  node_snapshot jsonb;
  edge_snapshot jsonb;
  node_proof jsonb;
  edge_proof jsonb;
begin
  select count(*), count(*) filter (where entity_id is null) into planned,new_nodes
  from pg_temp.world337_zvi_research_plan;
  if batch !~ '^world_337_zvi_research_[0-9]{2}$' or current_setting('transaction_isolation') <> 'serializable'
    or planned not between 1 and 25
    or (select count(distinct word_id) from pg_temp.world337_zvi_research_plan) <> planned
    or (select count(distinct phrase) from pg_temp.world337_zvi_research_plan) <> planned
    or (select sum(jsonb_array_length(sources)) from pg_temp.world337_zvi_research_plan) not between planned and 65
    or exists (select 1 from pg_temp.world337_zvi_research_plan
      where value < 0 or value in (566,1237) or nullif(phrase,'') is null
        or jsonb_array_length(findings)=0 or jsonb_array_length(sources)=0)
  then raise exception '337: invalid reviewed cohort'; end if;

  perform 1 from public.gematria_words w join pg_temp.world337_zvi_research_plan p on w.id=p.word_id order by w.id for share of w;
  perform 1 from public.gematria_methods where method_key='רגיל' for share;
  perform 1 from public.research_objects f where f.id in (select x.id from pg_temp.world337_zvi_research_plan p
    cross join lateral jsonb_to_recordset(p.findings) x(id uuid)) order by f.id for share;
  perform 1 from public.channel_updates s where s.id in (select substr(x.ref,17)::uuid from pg_temp.world337_zvi_research_plan p
    cross join lateral jsonb_to_recordset(p.sources) x(ref text)) order by s.id for share;

  if not exists (select 1 from public.gematria_methods where method_key='רגיל' and db_column='ragil'
      and version=1 and active and required_entitlement='public')
    or exists (select 1 from pg_temp.world337_zvi_research_plan p
      left join public.gematria_words w on w.id=p.word_id
      left join public.nodes n on n.id=p.number_id
      where w.id is null or w.phrase is distinct from p.phrase or w.ragil is distinct from p.value
        or w.visibility_tier is distinct from p.visibility_tier or w.node_id is distinct from p.word_link
        or public.gematria_public_word_eligible(w.id) is not true
        or (select count(*) from public.gematria_words g where g.phrase=p.phrase
          and g.is_published and g.is_verified and g.is_encrypted is not true) <> 1
        or n.id is null or n.type<>'number' or n.label is distinct from p.value::text or n.is_active is not true
        or public.fn_graph_space_is_public(n.metadata) is not true
        or (select count(*) from public.nodes g where g.type='number'
          and (g.label=p.value::text or g.metadata->>'value'=p.value::text)) <> 1)
    or exists (select 1 from pg_temp.world337_zvi_research_plan p
      cross join lateral jsonb_to_recordset(p.findings) x(id uuid,ref text,base_ref text,sha text)
      left join public.research_objects f on f.id=x.id
      where f.id is null or f.status is distinct from 'approved' or f.privacy_scope is distinct from 'public'
        or f.engine_verified is not true or f.promoted_node_id is not null or f.contributor is distinct from 'צבי (OPOC)'
        or f.source_ref is distinct from x.ref or split_part(f.source_ref,'#',1) is distinct from x.base_ref
        or encode(sha256(convert_to(jsonb_build_array(f.kind,f.value,f.terms,f.source_ref,
            f.engine_detail,f.meta,f.relates,f.statement,f.contributor)::text,'UTF8')),'hex') is distinct from x.sha)
    or exists (select 1 from pg_temp.world337_zvi_research_plan p
      cross join lateral jsonb_to_recordset(p.sources) x(ref text,sha text,credit text,line integer,"lineEnd" integer)
      left join public.channel_updates s on s.id=substr(x.ref,17)::uuid
      where s.id is null or x.ref is distinct from 'channel_updates:'||s.id
        or s.contributor_id is distinct from 'c66f0464-0928-490e-be9b-66d8a87e7fc8'::uuid
        or s.status is distinct from 'live' or s.page_only is not false or s.expires_at is not null
        or coalesce(s.channel,'') not in ('torat-haremez','main') or s.credit is distinct from x.credit
        or x.line is null or x.line < 1 or coalesce(x."lineEnd",x.line)<x.line
        or coalesce(x."lineEnd",x.line)>cardinality(string_to_array(s.text,E'\n'))
        or encode(sha256(convert_to(s.text,'UTF8')),'hex') is distinct from x.sha)
  then raise exception '337: exact evidence, attribution, publication or target drifted'; end if;

  select count(*) into existing from public.edges where metadata->>'source'=batch;
  if existing not in (0,planned) or (select count(*) from public.nodes where metadata->>'source'=batch)
    <> (case when existing=0 then 0 else new_nodes end)
  then raise exception '337: partial cohort or mixed receipt'; end if;

  for item in select * from pg_temp.world337_zvi_research_plan order by word_id loop
    if (select count(*) from public.nodes where (type in ('entity','phrase','word') and label=item.phrase)
         or identity_key='gw:'||item.word_id) <> (case when item.entity_id is null and existing=0 then 0 else 1 end)
    then raise exception '337: conflicting expression identity %',item.word_id; end if;

    if item.entity_id is null and existing=0 then
      node_proof := jsonb_build_object('source',batch,'space','core','value',item.value,'visibility_tier',item.visibility_tier);
      word_node := public.get_or_create_entity_node('entity',item.phrase,node_proof || jsonb_build_object('identity_key','gw:'||item.word_id));
    elsif item.entity_id is null then
      select id into strict word_node from public.nodes where identity_key='gw:'||item.word_id and metadata->>'source'=batch;
    else
      word_node := item.entity_id;
    end if;
    select to_jsonb(n) into strict node_snapshot from public.nodes n where n.id=word_node and n.type='entity'
      and n.label=item.phrase and n.identity_key='gw:'||item.word_id and n.is_active
      and public.fn_graph_space_is_public(n.metadata);

    with source_proofs as (
      select s.ref, array_agg(f.id order by f.id) as finding_ids,
        jsonb_agg(jsonb_build_object('research_object_id',f.id,'finding_source_ref',f.ref) order by f.id) as assertions
      from jsonb_to_recordset(item.sources) s(ref text)
      join jsonb_to_recordset(item.findings) f(id uuid,ref text,base_ref text) on f.base_ref=s.ref
      group by s.ref
    ), numbered as (
      select *,row_number() over(order by ref) as position from source_proofs
    )
    select jsonb_build_object('source',batch,'space','core','scope','atomic_calculation','method_key','רגיל','method_version',1,
      'value',item.value,'source_ref',min(ref),'research_object_id',(array_agg(finding_ids[1] order by position))[1],
      'source_occurrences',jsonb_agg(jsonb_build_object('source_ref',ref,'research_object_id',finding_ids[1],
        'assertions',assertions,'occurrence',case when position=1 then 'primary' else 'repeat' end) order by position))
    into edge_proof from numbered
    having count(*)=jsonb_array_length(item.sources);
    if edge_proof is null then raise exception '337: missing exact finding at a source'; end if;

    if existing=0 then
      if exists (select 1 from public.edges where relation_type='equals'
        and ((from_node=item.number_id and to_node=word_node) or (from_node=word_node and to_node=item.number_id)))
      then raise exception '337: existing graph connection %',item.word_id; end if;
      perform public.upsert_edge(item.number_id,word_node,'equals',edge_proof);
    end if;
    select to_jsonb(e) into strict edge_snapshot from public.edges e where e.relation_type='equals'
      and ((e.from_node=item.number_id and e.to_node=word_node) or (e.from_node=word_node and e.to_node=item.number_id));
    if edge_snapshot->>'from_node' is distinct from item.number_id::text or edge_snapshot->>'to_node' is distinct from word_node::text
      or edge_snapshot->'metadata' is distinct from edge_proof
    then raise exception '337: graph connection drifted %',item.word_id; end if;
    if existing=0 then
      insert into pg_temp.world337_zvi_research_receipt
        values (item.word_id,word_node,(edge_snapshot->>'id')::uuid,item.entity_id is null,node_snapshot,edge_snapshot);
    end if;
  end loop;

  if (select count(*) from pg_temp.world337_zvi_research_receipt) <> (case when existing=0 then planned else 0 end)
    or exists (select 1 from pg_stat_xact_user_tables where schemaname='public'
      and ((relname in ('gematria_words','gematria_methods','research_objects','channel_updates','bidim') and n_tup_ins+n_tup_upd+n_tup_del>0)
        or (relname in ('nodes','edges') and n_tup_upd+n_tup_del>0)))
  then raise exception '337: unexpected receipt count or write outside the new graph rows'; end if;
end;
$apply_zvi_research$;

select coalesce(jsonb_agg(to_jsonb(r) order by word_id),'[]') as receipt from pg_temp.world337_zvi_research_receipt r;
