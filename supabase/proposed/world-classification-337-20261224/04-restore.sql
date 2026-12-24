-- PROPOSAL ONLY. NOT APPLIED. Each list needs its own explicit ZURIEL approval by name and fingerprint.
-- File 4: opens one approved list of findings. Choose the list on the line below. The list is recomputed from the rule and must be exactly the list that was
-- approved, by count and by fingerprint of its ids; if one row was added, removed or changed since, nothing happens.
-- It changes one field, privacy_scope, from 'private' to 'public'. It approves nothing, verifies nothing and places nothing in the tree: a finding that was a
-- candidate stays a candidate and is shown as "not verified yet". No message is opened. Works before or after files 01 to 03.
-- The three groups whose opening was not decided, personal findings and the researcher ZURIEL asked to hide are in no list here.
-- The id of the researcher ZURIEL asked to hide is not written in this public file. The person who runs it sets it first, in the same session, from the
-- journal entry of 23.10.2026:  set sod.hidden_contributor = '<id>';   Without it the file stops.
begin;
set local sod.restore_list = 'L1';   -- L1, L2, L3, L4 or L5
set local lock_timeout = '5s';
do $run$
declare v_list text := current_setting('sod.restore_list'); v_n int; v_h text; w record;
begin
  if not exists (select 1 from public.contributors c where c.id = nullif(current_setting('sod.hidden_contributor', true), '')::uuid) then raise exception 'set sod.hidden_contributor first'; end if;
  select * into w from (values
    ('L1', 674, '16545de0a45cab296a6d6379e05265ee'), ('L2', 79, 'f793f249efafb04ba7ae4e5a08877835'), ('L3', 223, 'a39db8038ad8246cc2f118fc784fe51e'),
    ('L4', 173, '957beed51a8f922726c568ea7625dea9'), ('L5', 401, '34f288689e3dbb9f02de6bd41960b7ce')) x(l, n, h) where l = v_list;
  if w.l is null then raise exception 'unknown list'; end if;
  create temp table pick on commit drop as
    select id from (
      select r.id, case
          when c.slug = 'tzvi-opoc' and r.status = 'approved' and cu.channel = 'torat-haremez' and cu.status = 'live' then 'L1'
          when c.slug = 'tzvi-opoc' and r.status = 'approved' and cu.channel = 'torat-haremez' and cu.status in ('private', 'intake') then 'L2'
          when c.slug = 'shimon-haimov' and r.status = 'candidate' and cu.channel = 'torat-haremez' and (cu.status = 'live' or cu.group_source_intake_public) then 'L3'
          when c.slug in ('tzvi-opoc', 'shachar-kandro', 'christina', 'shimon-haimov') and r.status = 'candidate' and cu.channel in ('torat-haremez', 'gilui-yomi') then 'L4'
          when cu.channel in ('torat-haremez', 'gilui-yomi') then 'L5' end as l
        from public.research_objects r
        join public.channel_updates cu on split_part(coalesce(r.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
        left join public.contributors c on c.id = cu.contributor_id
       where r.privacy_scope = 'private' and r.created_at < '2026-12-24 14:00+00' and r.owner_person_id is null
         and coalesce(r.meta #>> '{ext,personal_scope,scope}', '') <> 'person_only' and to_jsonb(r) ->> 'private_reason' is null and to_jsonb(cu) ->> 'private_reason' is null
         and coalesce(btrim(r.contributor) like (select split_part(btrim(h.display_name), ' ', 1) from public.contributors h where h.id = current_setting('sod.hidden_contributor')::uuid) || '%', false) = false
    ) x where l = v_list;
  select count(*), md5(string_agg(id::text, ',' order by id)) into v_n, v_h from pick;
  if v_n <> w.n or v_h <> w.h then raise exception 'list % is not the approved list (% rows now, % approved)', v_list, v_n, w.n; end if;
  update public.research_objects r set privacy_scope = 'public' from pick where r.id = pick.id;
  insert into public.decision_ledger(decision_type, subject_type, subject_ref, candidate, domain, human_decision, human_reason, decided_by, status)
  values ('material_restore', 'research_material', v_list, jsonb_build_object('list', v_list, 'rows', v_n, 'fingerprint', v_h, 'at', now(), 'ids', (select jsonb_agg(id order by id) from pick)),
          'reality_graph', 'approve', 'ZURIEL: material classified private by mistake', 'ZURIEL', 'executed');
  raise notice 'opened % findings of list %', v_n, v_list;
end $run$;
commit;
