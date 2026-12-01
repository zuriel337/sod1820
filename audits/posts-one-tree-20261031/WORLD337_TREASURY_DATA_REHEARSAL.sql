-- 337 | בדיקת חיבור של שלוש רשומות מקור לעץ הקיים. הרצה מקומית בלבד.
-- ההרצה מסתיימת ב־ROLLBACK. האצווה משתמשת בזהויות הגרף wp ו-gw.
-- רשומות הביטויים נקראות לאימות בלבד, כדי לשמור על פלט הבדים הקיים.
begin isolation level serializable;
set local lock_timeout = '3s';
set local statement_timeout = '15s';
lock table public.nodes, public.edges in share row exclusive mode;

create temp table batch337_posts (
  post_id integer primary key,
  wp_id integer not null,
  source_digest text not null,
  node_id uuid
) on commit drop;

insert into batch337_posts(post_id,wp_id,source_digest) values
  (5018,36960,'e8f87c0e33066aec187b5594191e2586dec3ee9d48493f377fbc6bf67626a7a4'),
  (5078,37015,'24703154c0c2e8e3c6f4c507ce9835eee2b22b435ff5b3f6adf7aa3cc76bc834'),
  (5084,37021,'e741e85234d9134ab003b842740ea5e26abd9b96554eb824ae3c87737e2ec170');

create temp table batch337_words (
  word_id uuid primary key,
  phrase text not null,
  node_id uuid
) on commit drop;

insert into batch337_words(word_id,phrase) values
  ('589ecc76-8930-4529-bb9c-ed9d33830a51','מפתח לגן'),
  ('20e03df2-8f40-41c1-ab91-a06a1e991f53','תורה'),
  ('d80a6754-6491-40ee-b0c5-cdd76bac4f57','תורת הרמז'),
  ('c38edc6e-86e4-4af1-9818-4555dc33d934','הישועה תתגלה'),
  ('4a56171b-881f-4d91-b5ed-25ceb711b621','עולם הפוך ראיתי'),
  ('534f0035-0617-4036-9a57-f58692b3164e','משיח'),
  ('f78fc374-31a9-492c-b1fc-820d49c460ea','פנים חדשות');

create temp table batch337_calculations (
  phrase text not null,
  method text not null,
  db_column text not null,
  value integer not null,
  primary key (phrase, method)
) on commit drop;

insert into batch337_calculations values
  ('מפתח לגן','רגיל','ragil',611), ('תורה','רגיל','ragil',611),
  ('מפתח לגן','מילוי','miluy',1258), ('תורת הרמז','רגיל','ragil',1258),
  ('תורת הרמז','מילוי דמילוי','miluy_demiluy',3148), ('הישועה תתגלה','מילוי דמילוי','miluy_demiluy',3148),
  ('עולם הפוך ראיתי','רגיל','ragil',878), ('משיח','מילוי','miluy',878),
  ('פנים חדשות','רגיל','ragil',898);

create temp table batch337_passages (
  post_id integer not null,
  value integer not null,
  anchor_prefix text not null,
  anchor_suffix text not null,
  primary key(post_id,value)
) on commit drop;

-- Each locator identifies a reviewed passage with all calculations of that value.
insert into batch337_passages values
  (5018,611,'post-legacy','69'), (5018,1258,'post-legacy','69'), (5018,3148,'post-legacy','69'),
  (5018,878,'post-legacy','65'),
  (5078,611,'post-legacy','23'), (5078,1258,'post-legacy','25'), (5078,3148,'post-legacy','27'),
  (5084,898,'post-passage','birkat-panim');

create temp table batch337_numbers (value integer primary key, node_id uuid) on commit drop;
insert into batch337_numbers(value) select distinct value from batch337_calculations;

create temp table world337_post_receipt (
  graph_table text not null check (graph_table in ('nodes','edges')),
  id uuid not null,
  row_after jsonb not null,
  primary key(graph_table,id)
) on commit preserve rows;

do $batch$
declare
  item record;
  found_id uuid;
  identity text;
  prior_count integer;
  prior_tagged_nodes uuid[];
  prior_tagged_edges uuid[];
begin
  -- Serialize reviewed inputs through commit without modifying their rows.
  perform 1 from public.posts p join batch337_posts b on b.post_id=p.id order by p.id for share of p;
  perform 1 from public.gematria_words g join batch337_words b on b.word_id=g.id order by g.id for share of g;
  perform 1 from public.gematria_methods m where m.method_key in (
    select c.method from batch337_calculations c
  ) order by m.method_key for share of m;

  -- Validate the complete fixed manifest before the first graph write.
  if exists (
    select 1
    from batch337_posts b left join public.posts p on p.id=b.post_id
    where p.id is null or p.wp_id is distinct from b.wp_id
      or p.home_hidden is distinct from false or coalesce(p.source,'') not in ('ai','sod1820','source_document')
      or coalesce(p.tags,'{}'::text[]) && array['טיוטה','פורום']
      or encode(sha256(convert_to(p.content,'UTF8')),'hex') is distinct from b.source_digest
  ) then raise exception '337: public source or source snapshot changed'; end if;

  if exists (
    select 1 from batch337_calculations c
    join batch337_words b using(phrase)
    left join public.gematria_words g on g.id=b.word_id
    where g.id is null or g.phrase is distinct from c.phrase
      or g.is_verified is distinct from true or g.is_published is distinct from true
      or g.is_encrypted is true or to_jsonb(g)->>c.db_column is distinct from c.value::text
      or (select count(*) from public.gematria_words duplicate where duplicate.phrase=c.phrase
          and duplicate.is_verified and duplicate.is_published and duplicate.is_encrypted is not true) <> 1
      or not exists (
        select 1 from public.gematria_methods m where m.method_key=c.method and m.db_column=c.db_column
          and m.version=1 and m.active and m.required_entitlement='public'
      )
  ) then raise exception '337: canonical calculation, identity or method changed'; end if;

  select coalesce(array_agg(id),'{}') into prior_tagged_nodes
  from public.nodes where metadata->>'source'='world_337_batch_03';
  select coalesce(array_agg(id),'{}') into prior_tagged_edges
  from public.edges where metadata->>'source'='world_337_batch_03';

  for item in select b.*,p.title,p.slug from batch337_posts b join public.posts p on p.id=b.post_id order by b.post_id loop
    identity := 'wp:' || item.wp_id;
    select count(*),(array_agg(n.id))[1] into prior_count,found_id
    from public.nodes n where n.type='post' and
      (n.identity_key=identity or n.metadata->>'post_id'=item.post_id::text
        or n.metadata->>'post_wp_id'=item.wp_id::text or n.label=item.title);
    if prior_count>1 or (found_id is not null and not exists (
      select 1 from public.nodes n where n.id=found_id and n.is_active and n.identity_key=identity
        and public.fn_graph_space_is_public(n.metadata)
        and n.metadata->>'post_id'=item.post_id::text and n.metadata->>'slug'=item.slug
    )) then raise exception '337: conflicting post node (%)',item.post_id; end if;
    if found_id is null then
      found_id := public.get_or_create_entity_node('post',item.title,
        jsonb_build_object('identity_key',identity,'post_id',item.post_id,'post_wp_id',item.wp_id,
          'slug',item.slug,'source_kind','post','source','world_337_batch_03'));
    end if;
    update batch337_posts set node_id=found_id where post_id=item.post_id;
  end loop;

  for item in select b.*,g.node_id as prior_node,g.ragil,g.visibility_tier
    from batch337_words b join public.gematria_words g on g.id=b.word_id order by b.word_id loop
    identity := 'gw:' || item.word_id;
    select count(*),(array_agg(n.id))[1] into prior_count,found_id
    from public.nodes n where n.type='entity' and (n.identity_key=identity or n.label=item.phrase);
    if prior_count>1 or (found_id is not null and not exists (
      select 1 from public.nodes n where n.id=found_id and n.is_active and n.identity_key=identity and n.label=item.phrase
        and public.fn_graph_space_is_public(n.metadata)
    )) or (item.prior_node is not null and item.prior_node is distinct from found_id)
    then raise exception '337: conflicting expression node (%)',item.word_id; end if;
    if found_id is null then
      found_id := public.get_or_create_entity_node('entity',item.phrase,
        jsonb_build_object('identity_key',identity,'value',item.ragil,'visibility_tier',item.visibility_tier,
          'source','world_337_batch_03'));
    end if;
    update batch337_words set node_id=found_id where word_id=item.word_id;
  end loop;

  for item in select value from batch337_numbers order by value loop
    select count(*),(array_agg(n.id))[1] into prior_count,found_id
    from public.nodes n where n.type='number' and (n.label=item.value::text or n.metadata->>'value'=item.value::text);
    if prior_count>1 or (found_id is not null and not exists (
      select 1 from public.nodes n where n.id=found_id and n.is_active
        and n.label=item.value::text and coalesce(n.metadata->>'value',n.label)=item.value::text
        and public.fn_graph_space_is_public(n.metadata)
    )) then raise exception '337: conflicting number node (%)',item.value; end if;
    if found_id is null then
      found_id := public.get_or_create_entity_node('number',item.value::text,
        jsonb_build_object('value',item.value,'source','world_337_batch_03'));
    end if;
    update batch337_numbers set node_id=found_id where value=item.value;
  end loop;

  for item in select n.node_id as number_node,w.node_id as word_node,c.method,c.value
    from batch337_calculations c join batch337_words w using(phrase) join batch337_numbers n using(value) loop
    select count(*) into prior_count from public.edges e where e.relation_type='equals'
      and ((e.from_node=item.number_node and e.to_node=item.word_node) or (e.from_node=item.word_node and e.to_node=item.number_node));
    if prior_count>1 or exists (
      select 1 from public.edges e where e.relation_type='equals' and
        ((e.from_node=item.number_node and e.to_node=item.word_node) or (e.from_node=item.word_node and e.to_node=item.number_node))
        and (coalesce(e.metadata->>'method_key',item.method)<>item.method
          or not public.fn_graph_space_is_public(e.metadata))
    ) then raise exception '337: conflicting equals edge (%)',item.value; end if;
    if prior_count=0 then
      perform public.upsert_edge(item.number_node,item.word_node,'equals',
        jsonb_build_object('method_key',item.method,'value',item.value,'source','world_337_batch_03'));
    end if;
  end loop;

  for item in
    select b.node_id as post_node,n.node_id as number_node,p.post_id,p.value,
      jsonb_build_object('source','world_337_batch_03','post_id',p.post_id,'value',p.value,
        'source_ref','posts:'||p.post_id,'source_digest',b.source_digest,
        'source_locator','#'||p.anchor_prefix||'-'||b.source_digest||'-'||p.anchor_suffix,
        'calculations', jsonb_agg(jsonb_build_object('word_id',w.word_id,'method_key',c.method,
          'observed_method_version',1,'value',p.value) order by w.word_id,c.method)) as proof
    from batch337_passages p join batch337_posts b using(post_id) join batch337_numbers n using(value)
    join batch337_calculations c using(value) join batch337_words w using(phrase)
    group by b.node_id,n.node_id,p.post_id,p.value,b.source_digest,p.anchor_prefix,p.anchor_suffix
  loop
    select count(*) into prior_count from public.edges e where e.relation_type in ('documents','mentions')
      and ((e.from_node=item.post_node and e.to_node=item.number_node) or (e.from_node=item.number_node and e.to_node=item.post_node));
    if prior_count>1 or (prior_count=1 and not exists (
      select 1 from public.edges e where e.relation_type='documents' and e.from_node=item.post_node
        and e.to_node=item.number_node and e.metadata @> item.proof
        and public.fn_graph_space_is_public(e.metadata)
    )) then raise exception '337: source edge needs reconciliation (% / %)',item.post_id,item.value; end if;
    if prior_count=0 then
      perform public.upsert_edge(item.post_node,item.number_node,'documents',item.proof);
    end if;
  end loop;

  insert into pg_temp.world337_post_receipt
  select 'nodes',n.id,to_jsonb(n) from public.nodes n
  where n.metadata->>'source'='world_337_batch_03' and not (n.id=any(prior_tagged_nodes))
  union all
  select 'edges',e.id,to_jsonb(e) from public.edges e
  where e.metadata->>'source'='world_337_batch_03' and not (e.id=any(prior_tagged_edges));

  if (select count(*) from batch337_passages p
      join batch337_posts b using(post_id) join batch337_numbers n using(value)
      join public.edges e on e.from_node=b.node_id and e.to_node=n.node_id and e.relation_type='documents') <> 8
    or (select sum(jsonb_array_length(e.metadata->'calculations')) from batch337_passages p
      join batch337_posts b using(post_id) join batch337_numbers n using(value)
      join public.edges e on e.from_node=b.node_id and e.to_node=n.node_id and e.relation_type='documents') <> 15
  then raise exception '337: exact post paths or occurrences changed'; end if;

  raise notice '337: new nodes %, new edges %',
    (select count(*) from pg_temp.world337_post_receipt where graph_table='nodes'),
    (select count(*) from pg_temp.world337_post_receipt where graph_table='edges');
end;
$batch$;

select count(*) as expression_identities from batch337_words where node_id is not null;
select count(*) as verified_calculations from batch337_calculations;
select count(*) as precise_post_number_paths, sum(jsonb_array_length(e.metadata->'calculations')) as calculation_appearances
from batch337_passages p join batch337_posts b using(post_id) join batch337_numbers n using(value)
join public.edges e on e.from_node=b.node_id and e.to_node=n.node_id and e.relation_type='documents';
select graph_table,id,row_after from pg_temp.world337_post_receipt order by graph_table,id;

rollback;
