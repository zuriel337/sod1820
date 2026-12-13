-- PROPOSAL ONLY. Use an authenticated admin session after release approval.
-- Run separately for 5162, then verify live playback and approve 5107.
-- The session must explicitly set sod.gov38_post to that exact ID.
-- Original bytes and revision history are retained. No Storage deletes here.
begin;
do $guard$
declare
  selected bigint := current_setting('sod.gov38_post',true)::bigint;
  p public.posts%rowtype;
  edited text;
  expected text;
begin
  if selected is null or selected not in (5107,5162) then raise exception 'select one approved post'; end if;
  select * into strict p from public.posts where id=selected for update;
  if (select count(*) from public.video_transcripts where video_key='eizenkot-cipher-5107-20261212'
    and source_url='https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/sod1820/2029/video/2026/12/a3ca89c1-8456-4d9c-a708-33f9d58165db/original.mp4' and status='published')<>8
    then raise exception 'transcript drift'; end if;
  if selected=5162 then
    edited:=replace(p.content,'data-sod-playback="h264"','data-sod-playback="view"');
    expected:='3e5dd6ab785f121131c56785d5b883978890a0f16ba09c8ad70ec7900168e085';
  else
    perform 1 from public.posts where id=5162 and encode(sha256(convert_to(content,'UTF8')),'hex')=
      '3e5dd6ab785f121131c56785d5b883978890a0f16ba09c8ad70ec7900168e085' for share;
    if not found then raise exception '5162 not ready'; end if;
    edited:=replace(p.content,$old$<figure style="margin:0 auto 16px;max-width:420px"><video controls playsinline preload="metadata" style="display:block;width:100%;aspect-ratio:9/16;object-fit:contain;background:#111;border-radius:12px" aria-label="איזנקוט בצופן התורה ובפרשה"><source src="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/sod1820/2029/video/2026/12/eizenkot-cipher-5107-20261212/original.mp4" type="video/mp4">הדפדפן אינו תומך בווידאו.</video><figcaption style="text-align:center!important;font-size:.85em;opacity:.8"><a href="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/sod1820/2029/video/2026/12/eizenkot-cipher-5107-20261212/original.mp4">פתיחת הסרטון המקורי</a> · 4:49 דקות</figcaption></figure>$old$,$new$<figure style="margin:0 auto 16px;max-width:420px"><a style="display:block;padding:16px;font-size:1.25em;font-weight:bold" href="/post/government-38-sworn-in-hints-20261210#eizenkot-cipher-20261212">אייזנקוט בצופן התורה מדהים! ← לצפייה בסרטון בפוסט החדש</a><figcaption><a href="https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/sod1820/2029/video/2026/12/a3ca89c1-8456-4d9c-a708-33f9d58165db/original.mp4">קובץ המקור (324 MB)</a> · 4:49 דקות</figcaption></figure>$new$);
    expected:='4340ca5be07631408c4080ccb97e2e959d0dda0d0b8ae3a34d2d1bd48538f883';
  end if;
  if edited=p.content or encode(sha256(convert_to(edited,'UTF8')),'hex')<>expected then raise exception 'content drift'; end if;
  perform public.admin_save_post(p_id=>p.id,p_title=>p.title,p_slug=>p.slug,p_content=>edited,
    p_excerpt=>p.excerpt,p_categories=>p.categories,p_tags=>p.tags,p_author=>p.author,
    p_image_url=>p.image_url,p_source=>p.source,p_ai_touched=>p.ai_touched,p_keep_modified=>true);
  if not exists(select 1 from public.posts x where x.id=p.id and x.content=edited
    and (to_jsonb(x)-'content')=(to_jsonb(p)-'content')) then raise exception 'unexpected change'; end if;
  if selected=5107 and (not exists(select 1 from public.video_media_assets_v1 where public_id='5286aaad1304bff3a6f1241b55673cf8'
    and primary_source_id='5162' and placement_count=2 and cardinality(topics)=41)
    or exists(select 1 from public.posts where content like '%eizenkot-cipher-5107-20261212/original.mp4%'))
    then raise exception 'catalog mismatch'; end if;
end $guard$;
commit;
