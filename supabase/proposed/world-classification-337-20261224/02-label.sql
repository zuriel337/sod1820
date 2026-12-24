-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA. After 01-states.sql.
-- File 2: the existing rows get their true name. NOTHING IS OPENED: no row here becomes readable by a visitor who could not read it before.
--   1. What is really private receives its reason: personal findings, private chats with the bot, and the researcher ZURIEL asked to hide on 23.10.2026.
--   2. Group messages that are "private" only because nobody processed them become "waiting for processing" ('intake').
--   3. Nine picture rows switched off on 9.8.2026 because their picture was joined to the text row become 'merged' (exact list, by fingerprint).
-- Safe to run again after the intake function is released: it then names only the rows that arrived in between.
-- The receipt (which rows, and what they were) is one row in decision_ledger, for the rollback.
-- The id of the researcher ZURIEL asked to hide is not written in this public file. The person who runs it sets it first, in the same session, from the
-- journal entry of 23.10.2026:  set sod.hidden_contributor = '<id>';   Without it the file stops.
begin;
set local lock_timeout = '5s';
do $run$
declare v_before jsonb; v_f int; v_m int; v_g int; v_ids text;
begin
  if not exists (select 1 from public.contributors c where c.id = nullif(current_setting('sod.hidden_contributor', true), '')::uuid) then raise exception 'set sod.hidden_contributor first'; end if;
  if to_regprocedure('public.fn_research_private_reason_v1(public.research_objects)') is null then raise exception 'apply 01-states first'; end if;

  create temp table f_pick on commit drop as
    select r.id, r.privacy_scope as was, coalesce(public.fn_research_private_reason_v1(r), 'hide_request') as reason
      from public.research_objects r
     where r.private_reason is null and r.privacy_scope <> 'public'
       and (public.fn_research_private_reason_v1(r) is not null
         or btrim(r.contributor) like (select split_part(btrim(c.display_name), ' ', 1) from public.contributors c where c.id = current_setting('sod.hidden_contributor')::uuid) || '%');
  create temp table m_pick on commit drop as
    select cu.id, cu.status as was, cu.group_source_intake_public as marker,
           case when cu.contributor_id = current_setting('sod.hidden_contributor')::uuid
                  or btrim(cu.credit) like (select split_part(btrim(c.display_name), ' ', 1) from public.contributors c where c.id = current_setting('sod.hidden_contributor')::uuid) || '%'
             then 'hide_request' end as reason
      from public.channel_updates cu
     where cu.status = 'private' and cu.private_reason is null
       and cu.channel in ('torat-haremez', 'gilui-yomi', 'sfot-vheker', 'ki-la-hamelucha-gematria', 'blaze-888');
  create temp table g_pick on commit drop as
    select cu.id, cu.status as was, cu.group_source_intake_public as marker from public.channel_updates cu
     where cu.status = 'off' and cu.channel = 'torat-haremez' and btrim(cu.text) = '📷 עדכון';
  select count(*), md5(string_agg(id::text, ',' order by id)) into v_g, v_ids from g_pick;
  if v_g not in (0, 9) or v_g = 9 and v_ids <> '2807fca35561c758fa424de8b0bb929b' then raise exception 'the nine merged rows changed: %', v_g; end if;

  v_before := jsonb_build_object('findings', (select coalesce(jsonb_agg(id), '[]') from f_pick),
    'messages', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'was', was, 'marker', marker)), '[]') from (select id, was, marker from m_pick union all select id, was, marker from g_pick) x));

  update public.research_objects r set private_reason = p.reason from f_pick p where r.id = p.id;
  get diagnostics v_f = row_count;
  update public.channel_updates cu set private_reason = p.reason from m_pick p where cu.id = p.id and p.reason is not null;
  update public.channel_updates cu set status = 'intake' from m_pick p where cu.id = p.id and p.reason is null;
  get diagnostics v_m = row_count;
  update public.channel_updates cu set status = 'merged' from g_pick p where cu.id = p.id;

  -- the marker decides what visitors already see from the groups: it must be exactly what it was
  if exists (select 1 from public.channel_updates cu join m_pick p using (id) where p.reason is null and cu.group_source_intake_public is distinct from p.marker) then
    raise exception 'a group marker moved: stopped';
  end if;
  insert into public.decision_ledger(decision_type, subject_type, subject_ref, candidate, domain, human_decision, human_reason, decided_by, status)
  values ('material_label', 'research_material', 'world-classification-337', v_before || jsonb_build_object('at', now(), 'named_findings', v_f, 'named_waiting', v_m, 'merged', v_g),
          'reality_graph', 'approve', 'ZURIEL: waiting for processing is not private', 'ZURIEL', 'executed');
  raise notice 'findings with a reason: %, messages waiting for processing: %, merged picture rows: %', v_f, v_m, v_g;
end $run$;
commit;
