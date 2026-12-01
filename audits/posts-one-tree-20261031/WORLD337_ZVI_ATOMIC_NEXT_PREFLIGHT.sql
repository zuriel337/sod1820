-- 337 | אצוות המשך של צבי, קריאה בלבד. אינה חלק מחמשת החיבורים הממתינים לאישור סופי.
with reviewed(value, phrase, word_id, number_node, source_id, finding_id, source_digest) as (
  values
    (68,'חכם','49a4da93-751c-4b7e-86f3-567f3859128f'::uuid,'d3a5a1ee-0e62-4f1f-b507-f6ab517929dc'::uuid,
      'd50965ea-23b4-4fc2-a83e-7c9464d03e9a'::uuid,'a90fd846-a986-482d-8dab-693256c4cbb2'::uuid,'323c46a5eef69caa5a85f7af6aa5b00dce83f43ca21879baa2545b1093369101'),
    (76,'מזבח הזהב','4c3a548a-fd59-458c-aedd-386565c3201a','2d466c49-31ef-48d0-8e70-df87ddd62b7a',
      'd1243b76-228f-4f8e-9c6c-672a2ec4c838','3dbc40fd-e4d3-478f-946a-c48b962bc942','233379a1ad4e056d79b8e5f656539474850c04720337f7453ab6dab33b45aa63'),
    (232,'יברך','f40de093-b829-40b0-b840-407f286ab28d','b337f1e5-952f-4aed-9684-b2624f4ebc56',
      '205f8fed-8851-4dcb-9af0-10901bb9d43e','29512cd7-510e-4d69-840d-341085be6d76','ae41380a89b1306e7ab2a2396d4a343c2bef8471ffd9ea1c4755e2060eefbe23'),
    (378,'יקח נא מעט מים','d935e42c-dd70-487a-a86c-72b38e0a6f38','87e55742-c2d5-4881-b360-1f8d63f72df2',
      'da0fd602-2b99-46e6-b2f1-976a4f3cd453','e1a8c3d2-db3e-4793-b7bd-e079a99aa3bf','968f218453efde35dd6ae5848ef9dddcab8390d654a01ecf6b169a67579e5705'),
    (760,'עצרת','a6a77178-4c7d-42ca-9a54-8093314a90d1','0c1ec9c3-571c-467e-967d-d92f5a70747b',
      'd1243b76-228f-4f8e-9c6c-672a2ec4c838','dfdd0bdc-4d60-4f4d-abec-f1dee76098f0','233379a1ad4e056d79b8e5f656539474850c04720337f7453ab6dab33b45aa63')
), checked as (
  select a.*,
    'רגיל'::text as method,
    w.visibility_tier,
    coalesce(w.phrase=a.phrase and w.ragil=a.value and w.is_verified and w.is_published and w.is_encrypted is not true
      and w.node_id is null and w.visibility_tier is not null
      and (select count(*) from public.gematria_words g where g.phrase=a.phrase
        and g.is_verified and g.is_published and g.is_encrypted is not true)=1, false) as word_ok,
    coalesce(n.type='number' and n.label=a.value::text and n.is_active and coalesce(n.metadata->>'space','core')='core'
      and (select count(*) from public.nodes g where g.type='number'
        and (g.label=a.value::text or g.metadata->>'value'=a.value::text))=1
      and not exists (select 1 from public.nodes g where g.type='entity'
        and (g.label=a.phrase or g.identity_key='gw:'||a.word_id)), false) as graph_ok,
    coalesce(u.status='live' and lower(u.channel)<>'or-geula' and (u.expires_at is null or u.expires_at>now())
      and u.contributor_id='c66f0464-0928-490e-be9b-66d8a87e7fc8'
      and encode(sha256(convert_to(u.text,'UTF8')),'hex')=a.source_digest
      and exists (select 1 from regexp_split_to_table(u.text,E'\n') as src(line)
        where position(a.phrase in src.line)>0 and src.line ~ ('(^|[^0-9])'||a.value||'([^0-9]|$)')), false) as source_ok,
    coalesce(r.source_ref='channel_updates:'||a.source_id and r.value=a.value
      and r.privacy_scope='public' and r.status in ('approved','canonical') and r.engine_verified
      and coalesce(r.meta#>>'{ext,personal_scope,scope}',r.meta#>>'{personal_scope,scope}',r.meta->>'personal_scope','')<>'person_only'
      and r.engine_detail->a.phrase->>'רגיל'=a.value::text, false) as finding_ok
  from reviewed a
  left join public.gematria_words w on w.id=a.word_id
  left join public.nodes n on n.id=a.number_node
  left join public.channel_updates u on u.id=a.source_id
  left join public.research_objects r on r.id=a.finding_id
)
select checked.*,
  word_ok and graph_ok and source_ok and finding_ok and exists (
    select 1 from public.gematria_methods where method_key='רגיל' and db_column='ragil'
      and version=1 and active and required_entitlement='public'
  ) as ready_for_rehearsal
from checked
order by value;
