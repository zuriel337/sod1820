-- 337 | הגדרות ההחלה פועלות בעסקה מבודדת עם מניפסט קפוא.
lock table public.nodes, public.edges in share row exclusive mode;
lock table public.gematria_blocklist in share mode;

create temp table world337_zvi_expanded_receipt (
  word_id uuid primary key,
  node_id uuid not null unique,
  edge_id uuid not null unique,
  node_after jsonb not null,
  edge_after jsonb not null
) on commit preserve rows;

do $zvi_expanded$
declare
  batch text := current_setting('world337.zvi_batch');
  planned_count integer;
  existing_count integer;
  matching_count integer;
  item record;
  word_node uuid;
  node_snapshot jsonb;
  edge_snapshot jsonb;
  node_proof jsonb;
  edge_proof jsonb;
begin
  select count(*) into planned_count from pg_temp.world337_zvi_plan;
  if current_setting('transaction_isolation') <> 'serializable'
    or planned_count not between 1 and 25
    or (select count(distinct word_id) from pg_temp.world337_zvi_plan) <> planned_count
    or (select sum(jsonb_array_length(sources)) from pg_temp.world337_zvi_plan) not between planned_count and 65
  then raise exception '337: invalid reviewed Zvi cohort'; end if;

  perform 1 from public.gematria_words w join pg_temp.world337_zvi_plan m on m.word_id=w.id
    order by w.id for share of w;
  perform 1 from public.gematria_methods where method_key='רגיל' for share;
  perform 1 from public.research_objects r where r.id in
    (select f.id from pg_temp.world337_zvi_plan m cross join lateral jsonb_to_recordset(m.findings) f(id uuid))
    order by r.id for share;
  perform 1 from public.channel_updates u where u.id in
    (select substr(s.ref,17)::uuid from pg_temp.world337_zvi_plan m cross join lateral jsonb_to_recordset(m.sources) s(ref text))
    order by u.id for share;

  if not exists (select 1 from public.gematria_methods where method_key='רגיל' and db_column='ragil'
      and version=1 and active and required_entitlement='public')
    or exists (
      select 1 from pg_temp.world337_zvi_plan m
      left join public.gematria_words w on w.id=m.word_id
      left join public.nodes n on n.id=m.number_id
      where w.id is null or w.phrase is distinct from m.phrase or w.ragil is distinct from m.value
        or w.node_id is not null or w.is_published is not true or w.is_verified is not true or w.is_encrypted is true
        or w.visibility_tier is distinct from m.visibility_tier
        or public.gematria_public_word_eligible(w.id) is not true
        or (select count(*) from public.gematria_words d where d.phrase=m.phrase
          and d.is_published and d.is_verified and d.is_encrypted is not true) <> 1
        or n.id is null or n.type<>'number' or n.label is distinct from m.value::text or n.is_active is not true
        or public.fn_graph_space_is_public(n.metadata) is not true
        or (select count(*) from public.nodes d where d.type='number'
          and (d.label=m.value::text or d.metadata->>'value'=m.value::text)) <> 1
    )
    or exists (
      select 1 from pg_temp.world337_zvi_plan m
      cross join lateral jsonb_to_recordset(m.findings) f(id uuid,ref text,sha text,base_ref text)
      left join public.research_objects r on r.id=f.id
      where r.id is null or r.kind not in ('fact','observation') or r.terms is distinct from array[m.phrase]
        or r.value is distinct from m.value or r.source_ref is distinct from f.ref
        or split_part(r.source_ref,'#',1) is distinct from f.base_ref
        or r.status is distinct from 'approved' or r.privacy_scope is distinct from 'public'
        or r.promoted_node_id is not null or r.engine_verified is not true
        or encode(sha256(convert_to(jsonb_build_array(r.kind,r.value,r.terms,r.source_ref,r.engine_detail,r.meta)::text,'UTF8')),'hex')
          is distinct from f.sha
    )
    or exists (
      select 1 from pg_temp.world337_zvi_plan m
      cross join lateral jsonb_to_recordset(m.sources) s(ref text,sha text)
      left join public.channel_updates u on u.id=substr(s.ref,17)::uuid
      where u.id is null or u.contributor_id is distinct from 'c66f0464-0928-490e-be9b-66d8a87e7fc8'::uuid
        or u.status is distinct from 'live' or u.page_only is not false or coalesce(lower(u.channel),'or-geula')='or-geula'
        or u.expires_at<=clock_timestamp()
        or encode(sha256(convert_to(u.text,'UTF8')),'hex') is distinct from s.sha
        or not exists (select 1 from regexp_split_to_table(u.text,E'\n') l(line)
          where l.line ~ ('(^|[^א-תA-Za-z0-9])'||m.phrase||
            '["''״׳.;:[:blank:]]*(=|ב?גימטרי[אה])["''״׳.;:[:blank:]]*'||m.value||'([^0-9]|$)')
            and l.line !~ '(מילוי|בריבוע|בקטן|בגדול|סידורי|אתב"ש|אתבש|אלבם|קדמי|אנגרמ|חילופי אותיות)')
    )
  then raise exception '337: calculation, source, publication or target drifted'; end if;

  select count(*) into existing_count from public.nodes where metadata->>'source'=batch;
  if existing_count not in (0,planned_count)
    or (select count(*) from public.edges where metadata->>'source'=batch) <> existing_count
  then raise exception '337: partial cohort or a conflicting receipt'; end if;

  for item in select * from pg_temp.world337_zvi_plan order by word_id loop
    select count(*),(array_agg(id))[1] into strict matching_count,word_node
    from public.nodes where type='entity' and (label=item.phrase or identity_key='gw:'||item.word_id);
    if matching_count <> (case when existing_count=0 then 0 else 1 end) then
      raise exception '337: conflicting word identity %',item.word_id;
    end if;

    node_proof := jsonb_build_object('source',batch,'space','core','value',item.value,'visibility_tier',item.visibility_tier);
    with occurrences as (
      select s.ref, array_agg(f.id order by f.id) as finding_ids,
        jsonb_agg(jsonb_build_object('research_object_id',f.id,'finding_source_ref',f.ref) order by f.id) as assertions
      from jsonb_to_recordset(item.sources) s(ref text)
      join jsonb_to_recordset(item.findings) f(id uuid,ref text,base_ref text) on f.base_ref=s.ref
      group by s.ref
    ), numbered as (
      select *, row_number() over(order by ref) as position from occurrences
    )
    select jsonb_build_object('source',batch,'space','core','method_key','רגיל','method_version',1,
      'value',item.value,'scope','atomic_calculation','source_ref',min(ref),
      'research_object_id',(array_agg(finding_ids[1] order by position))[1],
      'source_occurrences',jsonb_agg(jsonb_build_object('source_ref',ref,'research_object_id',finding_ids[1],
        'assertions',assertions,'occurrence',case when position=1 then 'primary' else 'repeat' end) order by position))
    into edge_proof from numbered
    having count(*)=jsonb_array_length(item.sources);
    if edge_proof is null then raise exception '337: missing exact occurrence for %',item.word_id; end if;

    if existing_count=0 then
      word_node := public.get_or_create_entity_node('entity',item.phrase,
        node_proof || jsonb_build_object('identity_key','gw:'||item.word_id));
      perform public.upsert_edge(item.number_id,word_node,'equals',edge_proof);
    end if;
    select to_jsonb(n) into strict node_snapshot from public.nodes n where n.id=word_node
      and n.type='entity' and n.label=item.phrase and n.identity_key='gw:'||item.word_id and n.is_active
      and n.metadata @> node_proof;
    select to_jsonb(e) into strict edge_snapshot from public.edges e where e.relation_type='equals'
      and ((e.from_node=item.number_id and e.to_node=word_node) or (e.from_node=word_node and e.to_node=item.number_id));
    if edge_snapshot->>'from_node' is distinct from item.number_id::text
      or edge_snapshot->>'to_node' is distinct from word_node::text
      or edge_snapshot->'metadata' is distinct from edge_proof
    then raise exception '337: conflicting graph link for %',item.word_id; end if;
    if existing_count=0 then
      insert into pg_temp.world337_zvi_expanded_receipt
        values (item.word_id,word_node,(edge_snapshot->>'id')::uuid,node_snapshot,edge_snapshot);
    end if;
  end loop;

  if (select count(*) from pg_temp.world337_zvi_expanded_receipt)
      <> (case when existing_count=0 then (select count(*) from pg_temp.world337_zvi_plan) else 0 end)
    or exists (select 1 from pg_stat_xact_user_tables where schemaname='public'
      and relname in ('gematria_words','gematria_methods','research_objects','channel_updates','bidim')
      and n_tup_ins+n_tup_upd+n_tup_del>0)
  then raise exception '337: changed receipt count or source write'; end if;
end;
$zvi_expanded$;

select coalesce(jsonb_agg(to_jsonb(r) order by word_id),'[]') as receipt
from pg_temp.world337_zvi_expanded_receipt r;
