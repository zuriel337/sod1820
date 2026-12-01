-- לעיון ולאישור. הרחבת טריגר הפרסום הקיים על posts. אין שינוי בהרשאות, בכותבים או בחוזים.
begin;
do $preimage$
declare v_trigger oid;
begin
  select oid into v_trigger from pg_trigger
  where tgrelid = 'public.posts'::regclass and tgname = 'trg_post_image_representations' and not tgisinternal;
  if v_trigger is null or md5(pg_get_triggerdef(v_trigger)) is distinct from '827a5c8f33fe975149beca30105bdc73'
      or md5(pg_get_functiondef('public.guard_post_image_representations()'::regprocedure)) is distinct from '16535fd285531e4db0d8da8a2de2e9c3' then
    raise exception '337: existing Post write boundary has changed';
  end if;
end;
$preimage$;

create or replace function public.guard_post_image_representations()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public
as $guard$
declare
  prefix constant text := 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/';
  reading_path text;
  preview_path text;
  reading_dir text;
  candidate text;
  reading_meta jsonb;
  preview_meta jsonb;
  draft_tag constant text := 'טיוטה';
  families constant text[] := array['gematria','anagram','symmetry','language','number','verse','cipher','person','event','topic','finding'];
  needs_review boolean;
  is_draft boolean;
  receipt jsonb;
  claim jsonb;
  post_node_id uuid;
  target_node_id uuid;
  candidate_count bigint;
  target_id uuid;
  graph_edge_id uuid;
begin
  -- The same draft marker excludes a row from guest SELECT in the existing posts policy.
  is_draft := draft_tag = any(coalesce(NEW.tags, array[]::text[]));
  needs_review := not is_draft and (
    TG_OP = 'INSERT' or draft_tag = any(coalesce(OLD.tags, array[]::text[]))
    or NEW.content is distinct from OLD.content or NEW.title is distinct from OLD.title
    or NEW.slug is distinct from OLD.slug or NEW.excerpt is distinct from OLD.excerpt
    or NEW.author is distinct from OLD.author or NEW.source is distinct from OLD.source
  );
  if not is_draft and (needs_review or (TG_OP = 'UPDATE' and NEW.image_url is distinct from OLD.image_url))
      and nullif(btrim(NEW.image_url), '') is null then
    raise exception using errcode='23514', message='POST_PUBLICATION_COVER_REQUIRED';
  end if;

  if needs_review then
    -- One already existing coordination ledger. Only its authorized writers can attest a release.
    select w.dispatch_context->'post_write' into receipt
    from public.work_log w
    where w.task_key = 'POST_PUBLISHING_2029_CHAIN_V1'
      and w.to_actor = 'ZURIEL' and w.release_authorization_state = 'ZURIEL_HUMAN_GATE_RELEASE'
      and w.archived = false and w.superseded_by_id is null
      and w.dispatch_context #>> '{post_write,schema}' = 'post_write.v1'
      and w.dispatch_context #>> '{post_write,post_id}' = NEW.id::text
      and w.dispatch_context #>> '{post_write,body_sha256}' = encode(sha256(convert_to(coalesce(NEW.content,''),'UTF8')),'hex')
      and w.dispatch_context #>> '{post_write,cover_url}' = NEW.image_url
      and w.dispatch_context #>> '{post_write,slug}' = NEW.slug
      and w.dispatch_context #>> '{post_write,title}' = NEW.title
      and coalesce(w.dispatch_context #>> '{post_write,excerpt}','') = coalesce(NEW.excerpt,'')
      and w.dispatch_context #>> '{post_write,author}' is not distinct from NEW.author
      and w.dispatch_context #>> '{post_write,source}' is not distinct from NEW.source
    order by w.created_at desc, w.id desc limit 1 for share;
    if not found then
      raise exception using errcode='23514', message='POST_PUBLICATION_REVIEW_REQUIRED';
    end if;
    if jsonb_typeof(receipt->'reviewed_sources') is distinct from 'array'
      or jsonb_typeof(receipt->'reviewed_families') is distinct from 'array'
      or jsonb_typeof(receipt->'occurrences') is distinct from 'array' then
      raise exception using errcode='23514', message='POST_PUBLICATION_INTAKE_INCOMPLETE';
    end if;
    if jsonb_array_length(receipt->'reviewed_sources') = 0
      or jsonb_array_length(receipt->'reviewed_families') <> cardinality(families)
      or not ((receipt->'reviewed_families') ?& families)
      or exists(select 1 from jsonb_array_elements_text(receipt->'reviewed_sources') s(ref)
        where s.ref is null or s.ref !~ '^[a-z][a-z0-9_]*:[^#[:space:]]+$')
      or (select count(distinct value) from jsonb_array_elements_text(receipt->'reviewed_sources')) <> jsonb_array_length(receipt->'reviewed_sources')
      or jsonb_array_length(receipt->'occurrences') > 1200 then
      raise exception using errcode='23514', message='POST_PUBLICATION_INTAKE_INCOMPLETE';
    end if;
    if jsonb_array_length(receipt->'occurrences') > 0 then
      select count(*), (array_agg(n.id))[1] into candidate_count, post_node_id
      from public.nodes n where n.type = 'post' and n.is_active is true
        and (n.identity_key = 'wp:' || NEW.wp_id::text or n.metadata->>'post_id' = NEW.id::text)
        and public.fn_graph_space_is_public(n.metadata);
      if candidate_count <> 1 then
        raise exception using errcode='23514', message='POST_PUBLICATION_CANONICAL_NODE_REQUIRED';
      end if;
      perform 1 from public.nodes n where n.id = post_node_id and n.is_active is true for share;
      if not found then
        raise exception using errcode='23514', message='POST_PUBLICATION_CANONICAL_NODE_REQUIRED';
      end if;
    end if;
    if (select count(distinct jsonb_build_array(cl->>'source_ref',cl->>'locator',cl->>'post_anchor',cl->>'target_ref',cl->>'identity'))
        from jsonb_array_elements(receipt->'occurrences') c(cl)) <> jsonb_array_length(receipt->'occurrences') then
      raise exception using errcode='23514', message='POST_PUBLICATION_DUPLICATE_OCCURRENCE';
    end if;
    for claim in select value from jsonb_array_elements(receipt->'occurrences') loop
      if not coalesce(claim->>'family' = any(families), false)
        or not coalesce((receipt->'reviewed_sources') ? (claim->>'source_ref'), false)
        or nullif(btrim(claim->>'locator'),'') is null
        or coalesce(claim->>'post_anchor','') !~ '^#[^#[:space:]]+$'
        or not exists (select 1 from regexp_matches(NEW.content, $anchor$[[:space:]]id[[:space:]]*=[[:space:]]*(?:"([^"]+)"|'([^']+)'|([^[:space:]>]+))$anchor$, 'gi') a(parts)
          where '#' || coalesce(a.parts[1], a.parts[2], a.parts[3]) = claim->>'post_anchor')
        or nullif(btrim(claim->>'identity'),'') is null
        or coalesce(claim->>'target_ref','') !~ '^(node|research_objects):[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        or coalesce(claim->>'edge_ref','') !~ '^edge:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
        raise exception using errcode='23514', message='POST_PUBLICATION_OCCURRENCE_INVALID';
      end if;
      target_id := split_part(claim->>'target_ref', ':', 2)::uuid;
      graph_edge_id := split_part(claim->>'edge_ref', ':', 2)::uuid;
      if split_part(claim->>'target_ref', ':', 1) = 'research_objects' then
        select ro.promoted_node_id into target_node_id from public.research_objects ro
          where ro.id = target_id and ro.privacy_scope = 'public'
            and ro.source_ref = 'posts:' || NEW.id::text
          for share;
      else
        target_node_id := target_id;
      end if;
      perform 1 from public.edges e join public.nodes other
        on other.id = target_node_id and other.is_active is true and public.fn_graph_space_is_public(other.metadata)
      where e.id = graph_edge_id and public.fn_graph_space_is_public(e.metadata)
        and ((e.from_node = post_node_id and e.to_node = target_node_id) or
             (e.to_node = post_node_id and e.from_node = target_node_id))
        and target_node_id <> post_node_id
      for share of e, other;
      if not found then
        raise exception using errcode='23514', message='POST_PUBLICATION_GRAPH_READBACK_REQUIRED';
      end if;
    end loop;
  end if;
  if TG_OP = 'UPDATE' and not needs_review and NEW.image_url is not distinct from OLD.image_url
     and NEW.thumb_url is not distinct from OLD.thumb_url then return NEW; end if;
  if nullif(btrim(NEW.image_url), '') is null then
    if nullif(btrim(NEW.thumb_url), '') is not null then
      raise exception using errcode='23514', message='POST_IMAGE_READING_REQUIRED';
    end if;
    return NEW;
  end if;
  if left(NEW.image_url, length(prefix)) <> prefix then
    raise exception using errcode='23514', message='POST_IMAGE_CANONICAL_REQUIRED';
  end if;
  reading_path := substring(NEW.image_url from length(prefix)+1);
  if reading_path !~ '^sod1820/2029/(image|video)/[0-9]{4}/[0-9]{2}/[A-Za-z0-9_-]+/([A-Za-z0-9_-]+/)*[A-Za-z0-9_.-]+\.(jpg|jpeg|png)$'
     or reading_path ~ '(^|/)\.\.?(/|$)' then
    raise exception using errcode='23514', message='POST_IMAGE_CANONICAL_REQUIRED';
  end if;
  reading_dir := regexp_replace(reading_path, '[^/]+$', '');
  select metadata into reading_meta from storage.objects where bucket_id='media' and name=reading_path;
  if reading_meta is null or coalesce(reading_meta->>'mimetype','') not in ('image/jpeg','image/png')
     or coalesce((reading_meta->>'size')::bigint,0) not between 1 and 600000 then
    raise exception using errcode='23514', message='POST_IMAGE_READING_INVALID_OR_TOO_LARGE';
  end if;
  -- Both existing writers accept image_url only. Resolve a VERIFIED sibling, never the heavy source.
  if nullif(btrim(NEW.thumb_url), '') is null
     or (TG_OP='UPDATE' and NEW.thumb_url is not distinct from OLD.thumb_url and NEW.image_url is distinct from OLD.image_url) then
    NEW.thumb_url := null;
    foreach candidate in array array[reading_dir || 'preview.jpg', reading_dir || 'thumb-fast-v1.jpg'] loop
      if exists (select 1 from storage.objects where bucket_id='media' and name=candidate
                 and metadata->>'mimetype' in ('image/jpeg','image/png')
                 and coalesce((metadata->>'size')::bigint,0) between 1 and 100000) then
        NEW.thumb_url := prefix || candidate; exit;
      end if;
    end loop;
  end if;
  if NEW.thumb_url is null or left(NEW.thumb_url,length(prefix)) <> prefix or NEW.thumb_url=NEW.image_url then
    raise exception using errcode='23514', message='POST_IMAGE_PREVIEW_REQUIRED';
  end if;
  preview_path := substring(NEW.thumb_url from length(prefix)+1);
  if regexp_replace(preview_path,'[^/]+$','') <> reading_dir
     or preview_path !~ '^sod1820/2029/(image|video)/[0-9]{4}/[0-9]{2}/[A-Za-z0-9_-]+/([A-Za-z0-9_-]+/)*[A-Za-z0-9_.-]+\.(jpg|jpeg|png)$'
     or preview_path ~ '(^|/)\.\.?(/|$)' then
    raise exception using errcode='23514', message='POST_IMAGE_PREVIEW_IDENTITY_MISMATCH';
  end if;
  select metadata into preview_meta from storage.objects where bucket_id='media' and name=preview_path;
  if preview_meta is null or coalesce(preview_meta->>'mimetype','') not in ('image/jpeg','image/png')
     or coalesce((preview_meta->>'size')::bigint,0) not between 1 and 100000 then
    raise exception using errcode='23514', message='POST_IMAGE_PREVIEW_INVALID_OR_TOO_LARGE';
  end if;
  return NEW;
end;
$guard$;
-- Keep the existing trigger name and function identity. Widen the checked columns to the public write boundary.
drop trigger trg_post_image_representations on public.posts;
create trigger trg_post_image_representations before insert or update of image_url, thumb_url, title, slug, content, excerpt, author, source, tags
  on public.posts for each row execute function public.guard_post_image_representations();
commit;
