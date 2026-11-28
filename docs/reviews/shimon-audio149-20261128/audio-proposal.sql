-- PROPOSAL ONLY. Never auto-applied; exact production approval required.
-- Enables eligible incoming Ogg audio and reviewed recovery through existing proofs. Does not publish or attribute draft 149.
BEGIN;
DO $guards$ BEGIN
 IF (SELECT md5(pg_get_functiondef(oid)) FROM pg_proc WHERE proname='group_source_media_publishable_v1' AND pronamespace='public'::regnamespace) IS DISTINCT FROM 'c49449c25053013ec72bca916ad716f7' THEN RAISE EXCEPTION 'function drift: group_source_media_publishable_v1'; END IF;
 IF (SELECT md5(pg_get_functiondef(oid)) FROM pg_proc WHERE proname='record_channel_update_group_media_proof_v1' AND pronamespace='public'::regnamespace) IS DISTINCT FROM '5e42571d754191fc022d6fedb5e90442' THEN RAISE EXCEPTION 'function drift: record_channel_update_group_media_proof_v1'; END IF;
 IF (SELECT md5(pg_get_functiondef(oid)) FROM pg_proc WHERE proname='record_group_source_public_media_v1' AND pronamespace='public'::regnamespace) IS DISTINCT FROM 'd99fd288966165d707eceeeb1e90c3aa' THEN RAISE EXCEPTION 'function drift: record_group_source_public_media_v1'; END IF;
 IF (SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid='public.channel_update_group_proof'::regclass AND conname='channel_update_group_proof_payload_check') IS DISTINCT FROM $definition$CHECK ((((text_only IS TRUE) AND (media_kind IS NULL)) OR ((text_only IS FALSE) AND (media_kind = ANY (ARRAY['image'::text, 'video'::text])))))$definition$ THEN RAISE EXCEPTION 'constraint drift: channel_update_group_proof_payload_check'; END IF;
 IF (SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid='public.group_source_public_media'::regclass AND conname='group_source_public_media_media_kind_check') IS DISTINCT FROM $definition$CHECK ((media_kind = ANY (ARRAY['image'::text, 'video'::text])))$definition$ THEN RAISE EXCEPTION 'constraint drift: group_source_public_media_media_kind_check'; END IF;
 IF (SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid='public.group_source_public_media'::regclass AND conname='group_source_public_media_path_check') IS DISTINCT FROM $definition$CHECK ((object_path ~ (((('^sod1820/2029/'::text || media_kind) || '/[0-9]{4}/(0[1-9]|1[0-2])/[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/original\.'::text) ||
CASE content_type
    WHEN 'image/jpeg'::text THEN 'jpg'::text
    WHEN 'image/png'::text THEN 'png'::text
    WHEN 'image/webp'::text THEN 'webp'::text
    WHEN 'video/mp4'::text THEN 'mp4'::text
    WHEN 'video/webm'::text THEN 'webm'::text
    ELSE NULL::text
END) || '$'::text)))$definition$ THEN RAISE EXCEPTION 'constraint drift: group_source_public_media_path_check'; END IF;
 IF (SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid='public.group_source_public_media'::regclass AND conname='group_source_public_media_type_check') IS DISTINCT FROM $definition$CHECK ((((media_kind = 'image'::text) AND (content_type = ANY (ARRAY['image/jpeg'::text, 'image/png'::text, 'image/webp'::text]))) OR ((media_kind = 'video'::text) AND (content_type = ANY (ARRAY['video/mp4'::text, 'video/webm'::text])))))$definition$ THEN RAISE EXCEPTION 'constraint drift: group_source_public_media_type_check'; END IF;
END $guards$;
ALTER TABLE public.channel_update_group_proof DROP CONSTRAINT channel_update_group_proof_payload_check;
ALTER TABLE public.channel_update_group_proof ADD CONSTRAINT channel_update_group_proof_payload_check CHECK ((((text_only IS TRUE) AND (media_kind IS NULL)) OR ((text_only IS FALSE) AND (media_kind = ANY (ARRAY['image'::text, 'video'::text, 'audio'::text])))));
ALTER TABLE public.group_source_public_media DROP CONSTRAINT group_source_public_media_media_kind_check;
ALTER TABLE public.group_source_public_media ADD CONSTRAINT group_source_public_media_media_kind_check CHECK ((media_kind = ANY (ARRAY['image'::text, 'video'::text, 'audio'::text])));
ALTER TABLE public.group_source_public_media DROP CONSTRAINT group_source_public_media_path_check;
ALTER TABLE public.group_source_public_media ADD CONSTRAINT group_source_public_media_path_check CHECK ((object_path ~ (((('^sod1820/2029/'::text || media_kind) || '/[0-9]{4}/(0[1-9]|1[0-2])/[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/original\.'::text) ||
CASE content_type
    WHEN 'image/jpeg'::text THEN 'jpg'::text
    WHEN 'image/png'::text THEN 'png'::text
    WHEN 'image/webp'::text THEN 'webp'::text
    WHEN 'video/mp4'::text THEN 'mp4'::text
    WHEN 'video/webm'::text THEN 'webm'::text
    WHEN 'audio/ogg'::text THEN 'ogg'::text
    ELSE NULL::text
END) || '$'::text)));
ALTER TABLE public.group_source_public_media DROP CONSTRAINT group_source_public_media_type_check;
ALTER TABLE public.group_source_public_media ADD CONSTRAINT group_source_public_media_type_check CHECK ((media_kind='image' AND content_type IN ('image/jpeg','image/png','image/webp')) OR (media_kind='video' AND content_type IN ('video/mp4','video/webm')) OR (media_kind='audio' AND content_type='audio/ogg'));
CREATE OR REPLACE FUNCTION public.group_source_media_publishable_v1(p_update_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path TO 'public', 'pg_temp'
AS $function$
select exists (
select 1
from public.channel_update_group_proof g
join public.channel_updates cu on cu.id = g.update_id
join public.channel_ingest_sources s
on s.id = g.source_id and s.channel = cu.channel and s.channel = g.channel
and s.channel in ('torat-haremez','gilui-yomi','ki-la-hamelucha-gematria','blaze-888')
and s.enabled is true and coalesce(s.intake_mode,'') <> 'off'
and s.chat_id = g.group_chat_id and s.chat_id like '%@g.us' and s.chat_id <> '__ALL__'
join public.contributors c on c.id = g.identity_contributor_id and c.id = cu.contributor_id
where g.update_id = p_update_id
and g.held_at is null
and g.identity_basis = 'verified_phone_unique'
and g.text_only is false and g.media_kind in ('image','video','audio')
and cu.source = 'auto' and cu.ext_msg_id = g.ext_msg_id and cu.ext_msg_id !~ '^mail_'
and cu.group_source_intake_public is true
and cu.status in ('live','private')
and (cu.expires_at is null or cu.expires_at > now())
and cu.image_url ~ '^storage-object:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
and cu.thumb_url is null
and cu.text is not null and length(btrim(cu.text)) > 0
and cu.text !~* '(vcard|begin:vcard|wa\.me/|chat\.whatsapp\.com)'
and c.active is true
and c.slug in ('tzvi-opoc','yaniv-levi','shachar-kandro','shimon-haimov')
and coalesce(c.dossier_settings ->> 'general_feed_enabled','false') = 'true')
$function$;

CREATE OR REPLACE FUNCTION public.record_channel_update_group_media_proof_v1(p_update_id uuid, p_source_id uuid, p_ext_msg_id text, p_group_chat_id text, p_sender_jid text, p_incoming boolean, p_type_message text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
declare cu record; s record; g record; v_kind text; v_mime text; v_ids uuid[]; v_contrib uuid; v_basis text; v_inserted int;
begin
if p_incoming is not true then return jsonb_build_object('ok', false, 'error', 'not_incoming'); end if;
v_kind := case p_type_message when 'imageMessage' then 'image' when 'videoMessage' then 'video' when 'audioMessage' then 'audio' end;
if v_kind is null then return jsonb_build_object('ok', false, 'error', 'not_media'); end if;
select * into cu from public.channel_updates where id = p_update_id;
if not found or cu.ext_msg_id is distinct from p_ext_msg_id or cu.source is distinct from 'auto'
or cu.thumb_url is not null or cu.group_source_intake_public is not true
or coalesce(cu.image_url, '') !~ '^storage-object:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
return jsonb_build_object('ok', false, 'error', 'update_mismatch'); end if;
-- The private original must exist in submission-inbox and be of the declared kind (its type was decided from the bytes at ingest).
select o.metadata ->> 'mimetype' into v_mime from storage.objects o
where o.bucket_id = 'submission-inbox' and o.id = substr(cu.image_url, 16)::uuid;
if v_mime is null or split_part(v_mime, '/', 1) is distinct from v_kind then
return jsonb_build_object('ok', false, 'error', 'private_original_mismatch'); end if;
select * into s from public.channel_ingest_sources where id = p_source_id;
if not found or s.channel is distinct from cu.channel or s.channel not in ('torat-haremez','gilui-yomi','blaze-888')
or s.enabled is not true or coalesce(s.intake_mode,'') = 'off'
or s.chat_id is distinct from p_group_chat_id or s.chat_id not like '%@g.us' then
return jsonb_build_object('ok', false, 'error', 'source_mismatch'); end if;
if coalesce(p_sender_jid,'') = '' or p_sender_jid not like '%@c.us' then
return jsonb_build_object('ok', false, 'error', 'bad_sender'); end if;
-- Candidate contributors, deduplicated by contributor.id: (A) contributors.phone, (B) VERIFIED wa_account_links owned by
-- contributors.user_id. Reads wa_account_links as function owner (RLS-bypass); no grant to anon/authenticated.
with jid as (select public.fn_wa_phone_digits(p_sender_jid) as d),
cand as (
select c.id from public.contributors c, jid
where jid.d is not null and public.fn_wa_phone_digits(c.phone) = jid.d
union
select c.id from public.contributors c
join public.wa_account_links w on w.user_id = c.user_id and w.verified_at is not null, jid
where c.user_id is not null and jid.d is not null and public.fn_wa_phone_digits(w.phone) = jid.d)
select array_agg(id) into v_ids from cand;                 -- >1 distinct contributors (incl. c.phone vs another account's verified link) => unverified
if coalesce(array_length(v_ids,1),0) = 1 then v_contrib := v_ids[1]; v_basis := 'verified_phone_unique';
else v_contrib := null; v_basis := 'unverified'; end if;
insert into public.channel_update_group_proof(update_id, source_id, channel, ext_msg_id, group_chat_id, sender_jid,
identity_contributor_id, identity_basis, incoming, text_only, media_kind)
values (p_update_id, p_source_id, cu.channel, p_ext_msg_id, p_group_chat_id, p_sender_jid, v_contrib, v_basis, true, false, v_kind)
on conflict do nothing;                                    -- replay: first proof stands, held_at never reset
get diagnostics v_inserted = row_count;
-- Only the first proof capture may attribute this row. Replay never overwrites later editorial attribution.
if v_inserted = 1 and v_contrib is not null and cu.contributor_id is distinct from v_contrib then
update public.channel_updates set contributor_id = v_contrib where id = p_update_id;
end if;
select * into g from public.channel_update_group_proof where update_id = p_update_id;
if not found or g.text_only is not false or g.media_kind is distinct from v_kind or g.ext_msg_id is distinct from p_ext_msg_id then
return jsonb_build_object('ok', false, 'error', 'proof_mismatch'); end if;
return jsonb_build_object('ok', true, 'identity_basis', g.identity_basis, 'media_kind', v_kind,
'publishable', public.group_source_media_publishable_v1(p_update_id));
end $function$;

CREATE OR REPLACE FUNCTION public.record_group_source_public_media_v1(p_update_id uuid, p_object_path text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
declare g record; cu record; v_priv_mime text; v_priv_size bigint; v_pub_mime text; v_pub_size bigint; v_ext text; v_expected text; v_existing text;
begin
if p_update_id is null or coalesce(p_object_path, '') = '' then return jsonb_build_object('ok', false, 'error', 'invalid_arguments'); end if;
if not public.group_source_media_publishable_v1(p_update_id) then return jsonb_build_object('ok', false, 'error', 'not_publishable'); end if;
select * into g from public.channel_update_group_proof where update_id = p_update_id;
select * into cu from public.channel_updates where id = p_update_id;
select o.metadata ->> 'mimetype', (o.metadata ->> 'size')::bigint into v_priv_mime, v_priv_size from storage.objects o
where o.bucket_id = 'submission-inbox' and o.id = substr(cu.image_url, 16)::uuid;
select o.metadata ->> 'mimetype', (o.metadata ->> 'size')::bigint into v_pub_mime, v_pub_size from storage.objects o
where o.bucket_id = 'media' and o.name = p_object_path;
if v_pub_mime is null then return jsonb_build_object('ok', false, 'error', 'public_copy_missing'); end if;
if v_priv_mime is null or v_pub_mime is distinct from v_priv_mime or v_pub_size is distinct from v_priv_size then
return jsonb_build_object('ok', false, 'error', 'public_copy_mismatch'); end if;
v_ext := case v_pub_mime when 'image/jpeg' then 'jpg' when 'image/png' then 'png' when 'image/webp' then 'webp'
when 'video/mp4' then 'mp4' when 'video/webm' then 'webm' when 'audio/ogg' then 'ogg' end;
if v_ext is null or split_part(v_pub_mime, '/', 1) is distinct from g.media_kind then
return jsonb_build_object('ok', false, 'error', 'public_copy_type'); end if;
-- The one path the Edge function derives (waPublicMediaPath + waStableAssetId): kind / month of the message / UUID v5 / original.<ext>.
v_expected := 'sod1820/2029/' || g.media_kind || '/' || to_char(cu.created_at at time zone 'UTC', 'YYYY/MM') || '/'
|| extensions.uuid_generate_v5('6f0c2f4e-1b1d-5b8a-9c3e-2029a5e7d1c0'::uuid, 'wa-channel:' || cu.channel || ':' || cu.ext_msg_id)::text
|| '/original.' || v_ext;
if p_object_path is distinct from v_expected then return jsonb_build_object('ok', false, 'error', 'bad_public_path'); end if;
insert into public.group_source_public_media(update_id, media_kind, object_path, content_type, byte_size)
values (p_update_id, g.media_kind, p_object_path, v_pub_mime, v_pub_size)
on conflict do nothing;
select m.object_path into v_existing from public.group_source_public_media m where m.update_id = p_update_id;
if v_existing is distinct from p_object_path then return jsonb_build_object('ok', false, 'error', 'already_recorded_differently'); end if;
return jsonb_build_object('ok', true, 'media_kind', g.media_kind);
end $function$;

COMMIT;

