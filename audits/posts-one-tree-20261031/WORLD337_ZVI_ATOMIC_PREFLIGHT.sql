-- 337 | בדיקת קריאה בלבד לחמישה חישובים אטומיים של צבי.
-- מזהי הממצאים והמקורות נשמרים. אין שינוי במסד או בהרשאות.
with calculations(value, phrase, word_id, number_node) as (
  values
    (18, 'חי', '5a343354-bcf8-4b9a-bb53-3789a55e798d'::uuid, '69ba76c5-0faf-42bc-b63f-57ab3f456390'::uuid),
    (310, 'כרמים', 'a5ce8f9d-c87e-408f-b63a-d60e6822b2de', 'a0d329fb-e527-4b16-a361-a2c476a8b840'),
    (620, 'עשרים', '2b89e7da-6a50-47ba-9ec1-856abe00f2f6', 'acf58e09-87a5-47f7-896e-f24e66f0c9c7'),
    (686, 'ובחרת בחיים', '5f06801a-3216-4a73-a313-42339fa9c475', '0954a967-290c-4777-b993-9e16ee071cdb'),
    (1020, 'השגחה פרטית', '47b9757f-1bea-48c3-b0b5-c9e117da0d9c', '28103654-e01c-46c2-a64c-dd5a08075ff9')
), sources(source_id, source_digest, occurrence) as (
  values
    ('0aa06aeb-08c9-479b-8479-1e17a763d9f3'::uuid, '78896407cd3465d14adcba1f50aad32a6cbe9db3ca42f6aecc4eedcf95d12aa0', 'primary'),
    ('a5eb3b6c-2a03-4970-8a6d-333eee7446fd', 'b0aa4689206159cec6908d28a532496db2942d2738e12c84bdd24df516c3690e', 'repeat'),
    ('b0d16169-e7a8-424a-984f-9c7435d12594', '538bd2abe3159412349a131332318742978ec19f803c2e5a915985b346c981d1', 'primary'),
    ('beb34cf8-de31-413e-af6e-73efabceda24', 'b9622661a084c819fc599b8a37b976eb5b8539999ec54a143007242bfadc5cdc', 'repeat'),
    ('8ec5ff12-ec22-493c-9611-9738355c00e8', '0d9e1eeb8d5f4bef306d60cc72b0fa93d95717319acc0d5ea652b46ad53e4ee9', 'primary'),
    ('94be5c72-3042-4c61-8fe7-134ce57b3edc', '85a841e172bb2f48c4864bb27db5bdffcacd2958e89f64e1d20e7b5e7f930a67', 'primary')
), claims(value, source_id, finding_id, source_suffix, proof) as (
  values
    (18, '0aa06aeb-08c9-479b-8479-1e17a763d9f3'::uuid, '38ac8d16-9bee-4292-97c6-b02b0eee8cf6'::uuid, '#batch003:auto-regular', 'claim'),
    (18, 'a5eb3b6c-2a03-4970-8a6d-333eee7446fd', '6487bd9b-6b3a-49d2-b1d8-ac8e4457658d', '#batch003:auto-regular', 'claim'),
    (310, 'b0d16169-e7a8-424a-984f-9c7435d12594', '1035fa36-8a32-441d-8672-e36e89f857f1', '', 'method_value'),
    (310, 'beb34cf8-de31-413e-af6e-73efabceda24', '1d9997ba-844e-4828-8dd4-529464b3cdd9', '', 'method_value'),
    (620, 'b0d16169-e7a8-424a-984f-9c7435d12594', 'f613a512-de1c-4d3c-b52e-095894b22ab8', '', 'method_value'),
    (620, 'beb34cf8-de31-413e-af6e-73efabceda24', '0d10051c-00dd-4c1c-99c7-4c1403eb5f98', '', 'method_value'),
    (686, '8ec5ff12-ec22-493c-9611-9738355c00e8', '67350db7-c72c-4e60-9a22-9b98f7aace6c', '#batch003:auto-regular', 'claim'),
    (1020, '94be5c72-3042-4c61-8fe7-134ce57b3edc', '2860d1b5-8701-4d4e-afa1-e74c8955a4f4', '#a0', 'computed')
), proof_by_claim as (
  select c.value, c.finding_id, s.source_id, s.occurrence,
    coalesce(u.status='live'
      and lower(u.channel)<>'or-geula'
      and (u.expires_at is null or u.expires_at>now())
      and u.contributor_id='c66f0464-0928-490e-be9b-66d8a87e7fc8'::uuid
      and encode(sha256(convert_to(u.text,'UTF8')),'hex')=s.source_digest
      and r.source_ref='channel_updates:'||s.source_id||c.source_suffix
      and r.privacy_scope='public' and r.status='approved' and r.engine_verified
      and r.promoted_node_id is null
      and coalesce(r.meta#>>'{ext,personal_scope,scope}',r.meta#>>'{personal_scope,scope}',r.meta->>'personal_scope','')<>'person_only'
      and case c.proof
        when 'claim' then r.engine_detail @> jsonb_build_object('method','ragil','verification_state','match','claims',
          jsonb_build_array(jsonb_build_object('expression',a.phrase,'state','match','engine_value',a.value,'claimed_value',a.value)))
        when 'method_value' then r.value=a.value and r.engine_detail @> jsonb_build_object('method','רגיל',
          'verified_via','public.fn_method_value','verification_state','match','claimed_expression',a.phrase,'engine_result',a.value)
        when 'computed' then r.value=a.value and r.engine_detail @> jsonb_build_object('method','רגיל','computed',a.value)
      end, false) as verified
  from claims c
  join sources s using(source_id)
  join calculations a using(value)
  left join public.channel_updates u on u.id=s.source_id
  left join public.research_objects r on r.id=c.finding_id
), checks as (
  select a.value, a.phrase, a.word_id, a.number_node, w.node_id as prior_word_node, w.visibility_tier,
    coalesce(w.id=a.word_id and w.phrase=a.phrase and w.ragil=a.value and w.is_verified
      and w.is_published and w.is_encrypted is not true
      and (select count(*) from public.gematria_words g where g.phrase=a.phrase and g.is_verified
        and g.is_published and g.is_encrypted is not true)=1, false) as word_ok,
    coalesce(n.id=a.number_node and n.type='number' and n.label=a.value::text and n.is_active
      and (select count(*) from public.nodes g where g.type='number' and
        (g.label=a.value::text or g.metadata->>'value'=a.value::text))=1, false) as number_ok,
    (select count(*) from public.nodes g where g.type='entity'
      and (g.identity_key='gw:'||a.word_id or g.label=a.phrase)) as matching_word_nodes
  from calculations a
  left join public.gematria_words w on w.id=a.word_id
  left join public.nodes n on n.id=a.number_node
)
select k.*, 'רגיל'::text as method,
  bool_and(p.verified) as sources_ok,
  count(*) as occurrences, count(*) filter(where p.occurrence='repeat') as repeated_occurrences,
  array_agg('channel_updates:'||p.source_id order by p.occurrence,p.source_id) as sources,
  array_agg(p.finding_id order by p.occurrence,p.source_id) as existing_findings,
  k.word_ok and k.number_ok and k.prior_word_node is null and k.matching_word_nodes=0
    and count(*) filter(where p.occurrence='primary')=1 and bool_and(p.verified)
    and exists (select 1 from public.gematria_methods m where m.method_key='רגיל' and m.db_column='ragil'
      and m.version=1 and m.active and m.required_entitlement='public') as ready_for_link_approval
from checks k join proof_by_claim p using(value)
group by k.value,k.phrase,k.word_id,k.number_node,k.prior_word_node,k.visibility_tier,
  k.word_ok,k.number_ok,k.matching_word_nodes
order by k.value;
