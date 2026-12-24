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
$function$
