-- 337 · פרסום תובנה ישיר: טיוטה, אישור הנוסח, פרסום · PROPOSAL · NOT APPROVED · NOT APPLIED
-- Target: Supabase linswmnnkjxvweumprav. Runs only after ZURIEL's explicit approval of this exact file.
-- No new table, column, policy, trigger or public permission. One function, for postgres and service_role only, that writes to what exists:
--   research_objects            the words as they were handed over, and the wording that was approved (private)
--   research_object_revisions   every earlier state, through the existing trigger
--   gallery_images              one public record of the stream (source=update), words only, with the same id for good
--   sys_haet_notice_v1          the ticker line, through the existing action and its own rules
--   work_log                    one passive receipt per action, without the words
-- Order: draft -> approve -> publish. Nothing public exists before publish, and publish refuses any wording but the approved one.
begin;

do $$ begin
  if to_regprocedure('public.sys_haet_notice_v1(uuid,uuid,text,uuid,jsonb)') is null
    or to_regprocedure('public.fn_ragil(text)') is null
    or not exists (select from public.galleries where wp_gallery_id = 10001)
    then raise exception 'guard failed: a part this action extends is missing'; end if;
  if to_regprocedure('public.sys_insight_v1(uuid,uuid,text,uuid,jsonb)') is not null
    then raise exception 'guard failed: already applied'; end if;
end $$;

create function public.sys_insight_v1(p_request uuid, p_insight uuid, p_action text, p_expected uuid, p_patch jsonb)
returns jsonb language plpgsql set search_path to 'pg_catalog' as $function$
declare
  r public.research_objects%rowtype; prior public.work_log%rowtype; g public.gallery_images%rowtype;
  label text := '337 INSIGHT_V1 ' || p_insight::text;
  mark text; said text; state jsonb; receipt jsonb; one jsonb; numbers int[] := '{}'; main int; tick jsonb; line text;
  notice uuid := md5('insight-ticker:' || p_insight::text)::uuid; notice_request uuid := md5('insight-ticker:' || p_request::text)::uuid; notice_version uuid;
  happened date; found_on date; layer jsonb := '[]'; sums jsonb := '[]'; via text; today date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  if current_user not in ('postgres', 'service_role') then raise insufficient_privilege; end if;
  if p_request is null or p_insight is null or p_action is null or p_action not in ('draft', 'approve', 'publish', 'withdraw')
    or (p_expected is null) <> (p_action = 'draft') or jsonb_typeof(p_patch) is distinct from 'object' or octet_length(p_patch::text) > 65536
    then raise exception 'bad_request'; end if;
  via := coalesce(p_patch ->> 'via', 'GPT');
  if via not in ('GPT', 'RAZIEL', 'SITE', 'CLAUDE') then raise exception 'invalid_via'; end if;
  if (p_patch - case p_action when 'draft' then array['via', 'words'] when 'approve' then array['via', 'wording', 'sha256']
      when 'publish' then array['via', 'sha256', 'event', 'discovered', 'numbers', 'main', 'sums', 'layer', 'ticker'] else array['via'] end) <> '{}'::jsonb
    then raise exception 'invalid_fields'; end if;

  -- One at a time: a retry, a second screen and a parallel publish all wait here.
  perform pg_advisory_xact_lock(hashtextextended('public.sys_insight_v1', 0));
  mark := encode(sha256(convert_to(jsonb_build_array(p_insight, p_action, p_expected, p_patch)::text, 'UTF8')), 'hex');
  select * into prior from public.work_log where id = p_request;
  if found then
    if prior.topic is distinct from label or prior.status is distinct from 'INSIGHT_V1' or prior.what_we_did::jsonb ->> 'request' is distinct from mark
      then raise exception 'request_conflict'; end if;
    return (prior.what_we_did::jsonb -> 'receipt') || '{"replayed":true}'::jsonb;
  end if;

  select * into r from public.research_objects where id = p_insight for update;
  if p_action = 'draft' then
    if found or exists (select from public.gallery_images where id = p_insight) then raise exception 'insight_exists'; end if;
    said := p_patch ->> 'words';
    if jsonb_typeof(p_patch -> 'words') is distinct from 'string' or said !~ '[^[:space:]]' or length(said) > 8000
      or replace(said, E'\n', '') ~ '[[:cntrl:]]' then raise exception 'invalid_words'; end if;
    state := jsonb_build_object('v', 1, 'stage', 'draft', 'original', said, 'original_sha256', encode(sha256(convert_to(said, 'UTF8')), 'hex'), 'version', p_request);
    insert into public.research_objects (id, kind, statement, source, status, privacy_scope, meta)
    values (p_insight, 'observation', said, 'insight_direct_v1', 'candidate', 'private', jsonb_build_object('insight', state)) returning * into r;
  else
    state := r.meta -> 'insight';
    if r.id is null or r.source is distinct from 'insight_direct_v1' or state ->> 'version' is distinct from p_expected::text then raise exception 'not_owned_or_stale'; end if;
  end if;

  if p_action = 'approve' then
    if state ->> 'stage' not in ('draft', 'approved') then raise exception 'published_words_are_fixed'; end if;
    said := p_patch ->> 'wording';
    if jsonb_typeof(p_patch -> 'wording') is distinct from 'string' or said !~ '[^[:space:]]' or length(said) > 8000
      or replace(said, E'\n', '') ~ '[[:cntrl:]]' then raise exception 'invalid_words'; end if;
    -- The sign of the text that was shown. A wording that changed on the way does not enter.
    if p_patch ->> 'sha256' is distinct from encode(sha256(convert_to(said, 'UTF8')), 'hex') then raise exception 'wording_mismatch'; end if;
    state := state || jsonb_build_object('stage', 'approved', 'approved_sha256', p_patch ->> 'sha256', 'approved_at', clock_timestamp(), 'version', p_request);
    update public.research_objects set statement = said, meta = r.meta || jsonb_build_object('insight', state) where id = p_insight returning * into r;
  end if;

  if p_action = 'publish' then
    if state ->> 'stage' is distinct from 'approved' then raise exception 'wording_not_approved'; end if;
    said := r.statement;
    if p_patch ->> 'sha256' is distinct from state ->> 'approved_sha256' or state ->> 'approved_sha256' is distinct from encode(sha256(convert_to(said, 'UTF8')), 'hex')
      then raise exception 'wording_mismatch'; end if;
    -- A day that was not given stays empty.
    if coalesce(p_patch ->> 'event', '2000-01-01') !~ '^\d{4}-\d\d-\d\d$' or coalesce(p_patch ->> 'discovered', '2000-01-01') !~ '^\d{4}-\d\d-\d\d$' then raise exception 'invalid_date'; end if;
    happened := (p_patch ->> 'event')::date; found_on := (p_patch ->> 'discovered')::date;
    if happened > today or found_on > today then raise exception 'invalid_date'; end if;
    -- Only numbers that stand in the words themselves.
    if p_patch ? 'numbers' then
      if jsonb_typeof(p_patch -> 'numbers') is distinct from 'array' or jsonb_array_length(p_patch -> 'numbers') > 24 then raise exception 'invalid_numbers'; end if;
      for one in select value from jsonb_array_elements(p_patch -> 'numbers') loop
        if one::text !~ '^[1-9][0-9]{0,6}$' or said !~ ('(^|[^0-9])' || one::text || '($|[^0-9])') then raise exception 'invalid_numbers'; end if;
        if one::text::int <> all (numbers) then numbers := numbers || one::text::int; end if;
      end loop;
    end if;
    if coalesce(jsonb_typeof(p_patch -> 'main'), 'null') <> 'null' then
      if (p_patch -> 'main')::text !~ '^[1-9][0-9]{0,6}$' or (p_patch -> 'main')::text::int <> all (numbers) then raise exception 'invalid_numbers'; end if;
      main := (p_patch -> 'main')::text::int;
    end if;
    -- A sum enters only when its phrase stands in the words and the registered function gives the same value.
    if p_patch ? 'sums' then
      if jsonb_typeof(p_patch -> 'sums') is distinct from 'array' or jsonb_array_length(p_patch -> 'sums') > 24 then raise exception 'invalid_sums'; end if;
      for one in select value from jsonb_array_elements(p_patch -> 'sums') loop
        if jsonb_typeof(one -> 'phrase') is distinct from 'string' or jsonb_typeof(one -> 'value') is distinct from 'number' or strpos(said, one ->> 'phrase') = 0
          or public.fn_ragil(one ->> 'phrase')::numeric is distinct from (one ->> 'value')::numeric then raise exception 'sum_not_verified'; end if;
        sums := sums || jsonb_build_object('phrase', one -> 'phrase', 'value', one -> 'value', 'method', 'רגיל');
      end loop;
    end if;
    -- What Raziel adds stands apart from the words, and every line says where it comes from.
    if p_patch ? 'layer' then
      if jsonb_typeof(p_patch -> 'layer') is distinct from 'array' or jsonb_array_length(p_patch -> 'layer') > 24 then raise exception 'invalid_layer'; end if;
      for one in select value from jsonb_array_elements(p_patch -> 'layer') loop
        if jsonb_typeof(one) is distinct from 'object' or (one - array['kind', 'text', 'ref', 'href']) <> '{}'::jsonb
          or coalesce(one ->> 'kind', '') not in ('verse', 'number', 'record', 'topic', 'source') or coalesce(one ->> 'text', '') !~ '[^[:space:]]' or length(one ->> 'text') > 600
          or (coalesce(one ->> 'ref', '') !~ '[^[:space:]]' and one ->> 'href' is null) or length(one ->> 'ref') > 300
          or (one ->> 'href' is not null and (length(one ->> 'href') > 360 or one ->> 'href' !~ '^/[A-Za-z0-9א-ת/?=&#%._-]*$' or one ->> 'href' ~ '^//'))
          then raise exception 'invalid_layer'; end if;
        layer := layer || one;
      end loop;
    end if;
    insert into public.gallery_images (id, wp_image_id, gallery_id, wp_gallery_id, description, image_url, published, source, retention, occurred_at,
      primary_value, primary_value_source, all_values, related_values, image_type, curation_status, ocr_status, ocr_meta, min_tier, curator_hidden, stream_at)
    select p_insight, (select greatest(max(wp_image_id), 900000000) + 1 from public.gallery_images), h.id, h.wp_gallery_id, said, null, 1, 'update', 'text_only', happened,
      main, case when main is null then null else 'manual' end, numbers, '{}', 'gematria', 'approved', 'done',
      jsonb_strip_nulls(jsonb_build_object('discovered_at', found_on, 'insight', jsonb_build_object('v', 1, 'words_sha256', state ->> 'approved_sha256', 'sums', sums, 'layer', layer))), 0, false, clock_timestamp()
    from public.galleries h where h.wp_gallery_id = 10001 returning * into g;
    if g.id is distinct from p_insight or g.description is distinct from said or g.occurred_at is distinct from happened or g.published is distinct from 1::smallint then raise exception 'publish_drift'; end if;
    tick := p_patch -> 'ticker';
    if coalesce(jsonb_typeof(tick), 'null') <> 'null' then
      line := tick ->> 'line';
      -- The line is an exact piece of the approved words. The window, its rules and its history stay with the ticker's own action.
      if jsonb_typeof(tick) is distinct from 'object' or (tick - array['line', 'hours', 'priority']) <> '{}'::jsonb or jsonb_typeof(tick -> 'line') is distinct from 'string'
        or line !~ '[^[:space:]]' or strpos(said, line) = 0 or coalesce(tick -> 'hours', '48'::jsonb) not in ('24'::jsonb, '48'::jsonb, '168'::jsonb) then raise exception 'invalid_ticker'; end if;
      tick := public.sys_haet_notice_v1(notice_request, notice, 'create', null,
        jsonb_build_object('text', line, 'hours', coalesce(tick -> 'hours', '48'::jsonb), 'priority', coalesce(tick -> 'priority', '50'::jsonb)) || case when main is null then '{}'::jsonb else jsonb_build_object('link', '/number/' || main) end);
    else tick := null; end if;
    state := state || jsonb_build_object('stage', 'published', 'published_at', g.stream_at, 'ticker', case when tick is null then null else notice end, 'version', p_request);
    update public.research_objects set status = 'approved', source_ref = 'gallery_images:' || p_insight::text, meta = r.meta || jsonb_build_object('insight', state) where id = p_insight returning * into r;
  end if;

  if p_action = 'withdraw' then
    if state ->> 'stage' is distinct from 'published' then raise exception 'not_published'; end if;
    -- Hidden, not deleted. The words, the days and the history stay.
    update public.gallery_images set curator_hidden = true where id = p_insight and source = 'update' and description = r.statement returning * into g;
    if g.id is null then raise exception 'publish_drift'; end if;
    if state ->> 'ticker' is not null then
      select substring(c.ext_msg_id from '[^:]+$')::uuid into notice_version from public.channel_updates c where c.id = notice and c.status = 'live';
      if found then perform public.sys_haet_notice_v1(notice_request, notice, 'remove', notice_version, '{}'); end if;
    end if;
    state := state || jsonb_build_object('stage', 'withdrawn', 'version', p_request);
    update public.research_objects set meta = r.meta || jsonb_build_object('insight', state) where id = p_insight returning * into r;
  end if;

  receipt := jsonb_build_object('id', p_insight, 'version', p_request, 'stage', state ->> 'stage', 'sha256', encode(sha256(convert_to(r.statement, 'UTF8')), 'hex'),
    'published_at', state -> 'published_at', 'ticker_until', tick -> 'expires_at', 'replayed', false);
  insert into public.work_log (id, topic, status, from_actor, to_actor, what_we_did)
  values (p_request, label, 'INSIGHT_V1', via, 'ZURIEL', jsonb_build_object('request', mark, 'action', p_action, 'receipt', receipt)::text) returning * into prior;
  if prior.id is distinct from p_request or prior.dispatch_kind is not null or prior.dispatch_state is not null then raise exception 'audit_failed'; end if;
  return receipt;
end $function$;

revoke all on function public.sys_insight_v1(uuid, uuid, text, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.sys_insight_v1(uuid, uuid, text, uuid, jsonb) to service_role;
commit;
