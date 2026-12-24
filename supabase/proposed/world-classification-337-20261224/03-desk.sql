-- PROPOSAL ONLY. NOT APPLIED. Needs explicit ZURIEL approval for this exact file and SHA. After 01-states.sql (02 may come before or after).
-- File 3: the command room. Two functions for the administrator only; a visitor or a member who calls them is refused.
--   admin_material_queue_v1   reads all research material in one list: messages (also those nobody processed), findings, hidden ciphers and closed images.
--                             It is a reader over the existing tables. It stores nothing and copies nothing.
--   admin_material_bulk_v1    one decision for up to 500 rows. It adds no rule of its own: every row goes through the existing single-row function
--                             (admin_research_review, admin_research_set_publication_v1, admin_research_attach_existing_graph_node_v1, channel_update_save_to_research).
--                             The first call only shows what would happen, by really doing it and taking it back; the second call, with the code the first one
--                             returned, does it. Every action leaves one receipt in decision_ledger and can be undone by it.
--                             It cannot open private material, personal findings or a message to the public.
begin;
do $gate$ declare r record; begin
  if to_regprocedure('public.fn_research_private_reason_v1(public.research_objects)') is null then raise exception 'apply 01-states first'; end if;
  if to_regprocedure('public.admin_material_queue_v1(jsonb,integer,text)') is not null then raise exception 'the desk already exists'; end if;
  for r in select * from (values ('admin_research_review(uuid,text,text,boolean)', '5b9da6fab721306e85c7afa24eed88c5'),
    ('admin_research_attach_existing_graph_node_v1(uuid,uuid,text)', '8020f6442c2b90f674a707099b521f79'),
    ('channel_update_save_to_research(uuid)', '8b34b1b527c982a33d97daa869e545ac')) x(f, h) loop
    if to_regprocedure('public.' || r.f) is null or md5(pg_get_functiondef(('public.' || r.f)::regprocedure)) <> r.h then raise exception 'drift: % changed since 24.12.2026', r.f; end if;
  end loop;
end $gate$;

create function public.admin_material_queue_v1(p_filter jsonb default '{}'::jsonb, p_limit integer default 40, p_after text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
#variable_conflict use_column
declare
  f jsonb := coalesce(p_filter, '{}'::jsonb);
  v_ids boolean := f->>'ids_only' = 'true';   -- only the row ids, up to 500: "choose all that match"
  v_limit int := least(greatest(coalesce(p_limit, 40), 1), case when f->>'ids_only' = 'true' then 500 else 100 end);
  v_q text := nullif(btrim(f->>'q'), '');
  v_number int := case when f->>'number' ~ '^[0-9]{1,9}$' then (f->>'number')::int end;
  v_at timestamptz; v_id uuid; v_out jsonb;
begin
  if not coalesce(public.rd_is_admin(), false) then raise exception 'admin only' using errcode = '42501'; end if;
  if p_after is not null then v_at := split_part(p_after, '|', 1)::timestamptz; v_id := split_part(p_after, '|', 2)::uuid; end if;

  with done as (   -- messages that already gave a finding
    select distinct substring(o.source_ref from '^channel_updates:([0-9a-f-]{36})')::uuid as id from public.research_objects o where o.source_ref ~ '^channel_updates:[0-9a-f-]{36}'
  ), shown as (   -- messages not live that a visitor already reads through world_group_source_arrivals_v2 (same rows as that reader on 24.12.2026, checked both ways)
    select cu.id from public.channel_updates cu join public.channel_update_group_proof g on g.update_id = cu.id
      join public.contributors c on c.id = cu.contributor_id and c.id = g.identity_contributor_id
     where cu.status in ('live', 'private', 'intake') and cu.private_reason is null and cu.group_source_intake_public and (cu.expires_at is null or cu.expires_at > now())
       and g.held_at is null and g.identity_basis = 'verified_phone_unique' and c.active and c.dossier_settings ->> 'general_feed_enabled' = 'true'
       and c.slug in ('tzvi-opoc', 'yaniv-levi', 'shachar-kandro', 'shimon-haimov') and cu.text !~* '(vcard|begin:vcard|wa\.me/|chat\.whatsapp\.com)'
       and (g.text_only or exists (select 1 from public.group_source_public_media m where m.update_id = cu.id))
  ), topics as (
    select t.slug, t.title from public.topic_cards t
  ), material as (
    select 'message'::text as type, cu.id, cu.created_at as at, cu.channel, coalesce(c.display_name, cu.credit, cu.speaker) as who, c.id is not null as known,
           cu.text as body, null::int as value, (cu.image_url is not null or cu.thumb_url is not null) as media,
           case when done.id is null then 'waiting' else 'processed' end as state,
           case when cu.private_reason is not null then 'private' when cu.status = 'live' and (cu.expires_at is null or cu.expires_at > now()) then 'open'
                when shown.id is not null then 'open' else 'closed' end as access,
           cu.private_reason as reason, false as calc, false as tree, null::text as source_ref, cu.status as raw,
           exists (select 1 from public.research_items i where i.user_id = auth.uid() and i.bucket = 'handled' and i.entity_type = 'channel' and i.entity_ref = cu.id::text) as handled,
           null::jsonb as topic
      from public.channel_updates cu left join public.contributors c on c.id = cu.contributor_id left join done on done.id = cu.id left join shown on shown.id = cu.id
     where cu.channel not in ('main', 'or-geula', 'site-news') and cu.status <> 'merged'
    union all
    select 'finding', o.id, o.created_at, coalesce(cu.channel, case when o.source_ref ~ '@' then 'private-chat' else split_part(o.source_ref, ':', 1) end, o.source), coalesce(c.display_name, o.contributor), c.id is not null,
           o.statement, o.value, cu.image_url is not null or cu.thumb_url is not null, o.status,
           case when public.fn_research_private_reason_v1(o) is not null then 'private' when o.privacy_scope = 'public' then 'open' else 'closed' end,
           public.fn_research_private_reason_v1(o), coalesce(o.engine_verified, false), o.promoted_node_id is not null,
           case when o.source_ref ~ '@' then null else o.source_ref end, o.privacy_scope, false, o.meta #> '{ext,topics}'
      from public.research_objects o
      left join public.channel_updates cu on split_part(coalesce(o.source_ref, ''), '#', 1) = 'channel_updates:' || cu.id::text
      left join public.contributors c on c.id = cu.contributor_id
    union all
    select 'cipher', e.id, e.created_at, 'ciphers', e.author_name, false, coalesce(e.title, e.search_term), e.primary_number, e.image_url is not null, coalesce(e.status, 'draft'),
           case when e.visibility = 'public' and (e.status = 'published' or e.self_published) then 'open' else 'closed' end, null, e.start_index is not null, false, null, e.visibility, false, null
      from public.els_records e where e.status is distinct from 'published' or e.visibility is distinct from 'public'
    union all
    select 'image', g.id, g.created_at, 'gallery', null, false, coalesce(nullif(g.name, ''), left(g.ocr_text, 200)), g.primary_value, true, coalesce(g.curation_status, 'raw'),
           'closed', null, false, false, null, coalesce(g.published::text, '-'), coalesce(g.curator_hidden, false), null
      from public.gallery_images g where g.published is distinct from 1
  ), picked as materialized (
    select m.* from material m
     where (f->>'type' is null or m.type = f->>'type') and (f->>'channel' is null or m.channel = f->>'channel') and (f->>'undecided' is null or m.type = 'message' and m.channel in ('blaze-888', 'ki-la-hamelucha-gematria', 'sfot-vheker')) and (f->>'who' is null or m.who = f->>'who')
       and (f->>'state' is null or m.state = f->>'state') and (f->>'access' is null or m.access = f->>'access') and (f->>'reason' is null or m.reason = f->>'reason')
       and (f->>'known' is null or m.known = (f->>'known')::boolean) and (f->>'media' is null or m.media = (f->>'media')::boolean)
       and (f->>'calc' is null or m.calc = (f->>'calc')::boolean) and (f->>'tree' is null or m.tree = (f->>'tree')::boolean)
       and (f->>'topic' is null or m.topic ? (f->>'topic')) and m.handled = coalesce((f->>'handled')::boolean, false)
       and (v_number is null or m.value = v_number or m.value is null and m.body ~ ('(^|[^0-9])' || v_number || '([^0-9]|$)'))
       and (v_q is null or strpos(lower(m.body), lower(v_q)) > 0)
  ), page as (
    select p.*, row_number() over (order by p.at desc, p.id desc) as rn from picked p
     where v_at is null or (p.at, p.id) < (v_at, v_id) order by p.at desc, p.id desc limit v_limit + 1
  )
  select case when v_ids then jsonb_build_object('ids', coalesce((select jsonb_agg(id order by rn) from page where rn <= v_limit), '[]'::jsonb), 'total', (select count(*) from picked))
  else jsonb_build_object('version', 1, 'total', (select count(*) from picked),
    'counts', jsonb_build_object(
      'type', (select coalesce(jsonb_object_agg(k, n), '{}') from (select type k, count(*) n from picked group by 1) x),
      'state', (select coalesce(jsonb_object_agg(k, n), '{}') from (select state k, count(*) n from picked group by 1) x),
      'access', (select coalesce(jsonb_object_agg(k, n), '{}') from (select access k, count(*) n from picked group by 1) x),
      'channel', (select coalesce(jsonb_object_agg(k, n), '{}') from (select coalesce(channel, '-') k, count(*) n from picked group by 1 order by 2 desc limit 20) x),
      'who', (select coalesce(jsonb_object_agg(k, n), '{}') from (select coalesce(who, '-') k, count(*) n from picked group by 1 order by 2 desc limit 20) x)),
    'items', coalesce((select jsonb_agg(jsonb_build_object('type', type, 'id', id, 'at', at, 'channel', channel, 'who', who, 'known', known, 'text', left(body, 400), 'long', length(body) > 400,
        'value', value, 'media', media, 'state', state, 'access', access, 'reason', reason, 'calc', calc, 'tree', tree, 'source_ref', source_ref, 'raw', raw,
        'topics', (select jsonb_agg(jsonb_build_object('slug', t.slug, 'title', t.title)) from topics t where page.topic ? t.slug)) order by rn) from page where rn <= v_limit), '[]'::jsonb),
    'next', (select p.at::text || '|' || p.id from page p where p.rn = v_limit and exists (select 1 from page q where q.rn = v_limit + 1))) end
  into v_out;
  return v_out;
end
$function$;

create function public.admin_material_bulk_v1(p_action text, p_ids uuid[], p_args jsonb default '{}'::jsonb, p_code text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_actor uuid := auth.uid();
  v_ids uuid[] := (select array_agg(distinct x order by x) from unnest(p_ids) x);
  v_args jsonb := coalesce(p_args, '{}'::jsonb);
  v_code text; v_apply boolean; v_id uuid; r jsonb; v_o public.research_objects; v_cu public.channel_updates; v_node uuid; v_receipt uuid; v_rc jsonb;
  v_ok int := 0; v_refused jsonb := '{}'; v_before jsonb := '[]'; v_created jsonb := '[]'; v_err text; v_sample jsonb := '[]'; v_touched jsonb := '[]';
begin
  if not coalesce(public.rd_is_admin(), false) then raise exception 'admin only' using errcode = '42501'; end if;
  if p_action not in ('process', 'approve', 'reject', 'canonicalize', 'open', 'close', 'withhold', 'release', 'place', 'topic', 'untopic', 'undo') then return jsonb_build_object('ok', false, 'error', 'unknown_action'); end if;
  if p_action = 'withhold' and coalesce(v_args->>'reason', '') not in ('personal', 'life_journey', 'confidential_source', 'private_conversation', 'hide_request') then return jsonb_build_object('ok', false, 'error', 'reason_required'); end if;
  if p_action in ('topic', 'untopic') and not exists (select 1 from public.topic_cards t where t.slug = v_args->>'topic' and t.status = 'approved') then return jsonb_build_object('ok', false, 'error', 'unknown_topic'); end if;
  if p_action = 'undo' then
    select candidate into v_rc from public.decision_ledger where id = (v_args->>'receipt')::uuid and decision_type = 'material_bulk' and status = 'executed' for update;
    if v_rc is null then return jsonb_build_object('ok', false, 'error', 'unknown_receipt'); end if;
    v_ids := (select array_agg(x::uuid order by x) from jsonb_array_elements_text(v_rc->'ids') x);
  end if;
  if coalesce(cardinality(v_ids), 0) not between 1 and 500 then return jsonb_build_object('ok', false, 'error', 'between_1_and_500_rows'); end if;
  v_code := md5(concat_ws('|', p_action, v_args::text, array_to_string(v_ids, ',')));
  v_apply := p_code is not null;
  if v_apply and p_code <> v_code then return jsonb_build_object('ok', false, 'error', 'selection_changed_since_preview'); end if;

  begin
    if p_action = 'undo' then
      -- each finding returns to the first snapshot the revision log took in that action; a finding somebody changed later is left alone
      for v_id in select x::uuid from jsonb_array_elements_text(v_rc->'findings') x loop
        if exists (select 1 from public.research_object_revisions v where v.research_object_id = v_id and v.occurred_at > (v_rc->>'at')::timestamptz) then
          v_refused := v_refused || jsonb_build_object('changed_later', coalesce((v_refused->>'changed_later')::int, 0) + 1); continue;
        end if;
        update public.research_objects o set status = b.s->>'status', privacy_scope = b.s->>'privacy_scope', private_reason = b.s->>'private_reason',
               promoted_node_id = (b.s->>'promoted_node_id')::uuid, meta = coalesce(b.s->'meta', '{}'), engine_detail = nullif(b.s->'engine_detail', 'null')
          from (select v.before_snapshot as s from public.research_object_revisions v where v.research_object_id = v_id and v.occurred_at = (v_rc->>'at')::timestamptz order by v.id limit 1) b
         where o.id = v_id;
        if found then v_ok := v_ok + 1; end if;
      end loop;
      for r in select x from jsonb_array_elements(v_rc->'messages') x loop
        update public.channel_updates set status = r->>'status', private_reason = r->>'private_reason' where id = (r->>'id')::uuid;
        update public.channel_updates set group_source_intake_public = (r->>'marker')::boolean where id = (r->>'id')::uuid;
        v_ok := v_ok + 1;
      end loop;
      for v_id in select x::uuid from jsonb_array_elements_text(v_rc->'created') x loop
        delete from public.research_objects o where o.id = v_id and o.privacy_scope = 'private' and o.promoted_node_id is null
           and not exists (select 1 from public.research_object_revisions v where v.research_object_id = v_id and v.occurred_at > (v_rc->>'at')::timestamptz);
        if found then v_ok := v_ok + 1; else v_refused := v_refused || jsonb_build_object('changed_later', coalesce((v_refused->>'changed_later')::int, 0) + 1); end if;
      end loop;
      if v_apply then update public.decision_ledger set status = 'rejected', human_reason = 'undone', updated_at = now() where id = (v_args->>'receipt')::uuid; end if;
    else
      foreach v_id in array v_ids loop
        v_err := null; r := null; v_o := null; v_cu := null;
        select * into v_o from public.research_objects where id = v_id;
        if v_o.id is null then select * into v_cu from public.channel_updates where id = v_id; end if;
        begin
          if v_o.id is null and v_cu.id is null then v_err := 'not_found';
          elsif v_cu.id is not null then
            if p_action = 'process' then
              if v_cu.private_reason is not null then v_err := 'private_reason'; else r := public.channel_update_save_to_research(v_id); end if;
              if (r->>'already_existed')::boolean then v_err := 'already_processed'; elsif (r->>'ok')::boolean then v_created := v_created || to_jsonb(r->>'research_object_id'); end if;
            elsif p_action in ('withhold', 'release') then
              if p_action = 'release' and v_cu.private_reason is null then v_err := 'not_withheld';
              else
                v_before := v_before || jsonb_build_object('id', v_cu.id, 'status', v_cu.status, 'private_reason', v_cu.private_reason, 'marker', v_cu.group_source_intake_public);
                if p_action = 'withhold' then
                  update public.channel_updates set status = 'private', private_reason = v_args->>'reason' where id = v_id;
                  -- what was found in a withheld message is withheld with it
                  with w as (update public.research_objects o set privacy_scope = 'private', private_reason = v_args->>'reason'
                    where split_part(coalesce(o.source_ref, ''), '#', 1) = 'channel_updates:' || v_id::text and o.private_reason is null returning o.id)
                  select v_touched || coalesce(jsonb_agg(id), '[]') into v_touched from w;
                else update public.channel_updates set status = 'intake', private_reason = null where id = v_id; end if;   -- back to waiting, not to the public
                r := '{"ok":true}';
              end if;
            else v_err := 'action_is_for_findings'; end if;
          else
            if p_action in ('approve', 'reject', 'canonicalize') then r := public.admin_research_review(v_id, p_action, nullif(v_args->>'verification', ''), false);
            elsif p_action = 'open' then
              if v_o.privacy_scope = 'public' then v_err := 'already_open'; elsif v_o.owner_person_id is not null then v_err := 'belongs_to_a_person'; elsif v_o.status = 'rejected' then v_err := 'rejected';
              elsif exists (select 1 from public.channel_updates c where 'channel_updates:' || c.id::text = split_part(coalesce(v_o.source_ref, ''), '#', 1) and c.private_reason is not null) then v_err := 'private_reason';
              elsif exists (select 1 from public.channel_updates c where 'channel_updates:' || c.id::text = split_part(coalesce(v_o.source_ref, ''), '#', 1)
                and c.channel not in ('torat-haremez', 'gilui-yomi', 'main', 'or-geula', 'site-news')) then v_err := 'group_not_decided';   -- blaze-888, ki-la, sfot-vheker: seen here, opened only by a separate decision of ZURIEL
              else r := public.admin_research_set_publication_v1(v_id, true, v_args->>'note'); end if;
            elsif p_action = 'close' then if v_o.privacy_scope <> 'public' then v_err := 'already_closed'; else r := public.admin_research_set_publication_v1(v_id, false, v_args->>'note'); end if;
            elsif p_action = 'withhold' then update public.research_objects set privacy_scope = 'private', private_reason = v_args->>'reason' where id = v_id; r := '{"ok":true}';
            elsif p_action = 'release' then
              if v_o.private_reason is null then v_err := 'not_withheld'; else update public.research_objects set private_reason = null where id = v_id; r := '{"ok":true}'; end if;   -- stays closed until opened
            elsif p_action = 'place' then
              select n.id into v_node from public.nodes n where n.type = 'number' and n.is_active and n.label = coalesce(v_args->>'number', v_o.value::text);
              if v_node is null then v_err := 'number_not_in_tree'; elsif v_o.value::text is distinct from coalesce(v_args->>'number', v_o.value::text) then v_err := 'another_number';
              else r := public.admin_research_attach_existing_graph_node_v1(v_id, v_node, v_args->>'note'); end if;
            elsif p_action in ('topic', 'untopic') then
              update public.research_objects o set meta = jsonb_set(coalesce(o.meta, '{}') || jsonb_build_object('ext', coalesce(o.meta->'ext', '{}')), '{ext,topics}',
                case when p_action = 'topic' then (coalesce(o.meta #> '{ext,topics}', '[]') - (v_args->>'topic')) || to_jsonb(v_args->>'topic') else coalesce(o.meta #> '{ext,topics}', '[]') - (v_args->>'topic') end)
               where o.id = v_id;
              r := '{"ok":true}';
            else v_err := 'action_is_for_messages'; end if;
          end if;
          if v_err is null and not coalesce((r->>'ok')::boolean, false) then v_err := coalesce(r->>'error', 'refused'); end if;
        exception when others then v_err := 'refused_by_the_database';
        end;
        if v_err is null then
          v_ok := v_ok + 1; if v_o.id is not null then v_touched := v_touched || to_jsonb(v_id); end if;
        else
          v_refused := v_refused || jsonb_build_object(v_err, coalesce((v_refused->>v_err)::int, 0) + 1);
          if jsonb_array_length(v_sample) < 20 then v_sample := v_sample || jsonb_build_object('id', v_id, 'why', v_err); end if;
        end if;
      end loop;
      if v_apply and v_ok > 0 then
        insert into public.decision_ledger(decision_type, subject_type, subject_ref, candidate, domain, human_decision, human_reason, decided_by, status)
        values ('material_bulk', 'research_material', p_action, jsonb_build_object('action', p_action, 'args', v_args, 'at', now(), 'ids', to_jsonb(v_ids), 'findings', v_touched, 'messages', v_before, 'created', v_created, 'done', v_ok, 'refused', v_refused),
                'reality_graph', case when p_action in ('reject', 'close', 'withhold') then 'reject' when p_action in ('topic', 'untopic', 'release') then 'modify' else 'approve' end, v_args->>'note', v_actor::text, 'executed')
        returning id into v_receipt;
      end if;
    end if;
    if not v_apply then raise exception using errcode = 'P1820', message = 'preview'; end if;   -- take back everything this block did
  exception when sqlstate 'P1820' then null;
  end;
  return jsonb_build_object('ok', true, 'applied', v_apply, 'action', p_action, 'rows', cardinality(v_ids), 'done', v_ok, 'refused', v_refused, 'refused_sample', v_sample, 'code', case when not v_apply then v_code end, 'receipt', v_receipt);
end
$function$;

revoke all on function public.admin_material_queue_v1(jsonb, integer, text), public.admin_material_bulk_v1(text, uuid[], jsonb, text) from public, anon;
grant execute on function public.admin_material_queue_v1(jsonb, integer, text), public.admin_material_bulk_v1(text, uuid[], jsonb, text) to authenticated;   -- the first line of each refuses anyone who is not the administrator
commit;
