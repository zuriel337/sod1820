-- PROPOSAL ONLY — NOT APPLIED. Needs ZURIEL's explicit approval for the exact migration (CLAUDE.md §0.4).
-- Task 337 (Remez community). Decisions: work_log 6d29b53a, 295ba439, 7a384e3a (group source is public by origin;
-- channel_updates.status='private' on research_first is operational intake, not privacy).
--
-- Why: world_group_source_arrivals_v2 admits only four writers (tzvi-opoc, yaniv-levi, shachar-kandro, shimon-haimov);
-- that is the GENERAL WORLD STREAM rule and stays untouched. The community shows EVERY proven message of the public source groups
-- (ZURIEL 14.12.2026 and 23.12.2026: "everything should be in the community"), whether or not the writer's identity is verified.
-- Same proof of origin, scrubbing and hold. A writer whose profile is private, locked, inactive or merged is left out. Text only
-- for these extra rows (media needs a public copy). world_feed=false marks them; World and Now readers ignore them.
create or replace function public.community_group_source_arrivals_v1(p_limit integer default 12, p_before timestamptz default null)
returns table(id uuid, body text, created_at timestamptz, contributor_slug text, contributor_name text, group_proof boolean,
              proof_basis text, group_channel text, media_kind text, media_url text, thumb_url text, world_feed boolean)
language sql stable security definer set search_path to 'public','pg_temp' as $$
  select a.id, a.body, a.created_at, a.contributor_slug, a.contributor_name, a.group_proof, a.proof_basis, a.group_channel,
         a.media_kind, a.media_url, a.thumb_url, true as world_feed
    from public.world_group_source_arrivals_v2(p_limit, p_before) a
  union all
  select cu.id, left(regexp_replace(regexp_replace(regexp_replace(cu.text,
           '(https?://|www\.)\S+', '[קישור]', 'gi'),
           '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[דוא״ל]', 'g'),
           '(\+?\d[\d\s().-]{7,}\d)', '[מספר]', 'g'), 1200),
         cu.created_at, c.slug, c.display_name, true, g.identity_basis, cu.channel, null, null, null, false
    from public.channel_update_group_proof g
    join public.channel_updates cu on cu.id = g.update_id
    join public.channel_ingest_sources s on s.id = g.source_id and s.channel = cu.channel and s.channel = g.channel
         and s.channel in ('torat-haremez','gilui-yomi','ki-la-hamelucha-gematria')
         and s.enabled is true and coalesce(s.intake_mode,'') <> 'off' and s.chat_id = g.group_chat_id and s.chat_id like '%@g.us'
         and s.chat_id <> '__ALL__'
    left join public.contributors c on g.identity_basis = 'verified_phone_unique'
         and c.id = g.identity_contributor_id and c.id = cu.contributor_id
   where g.held_at is null and g.identity_basis in ('verified_phone_unique','unverified')
     and cu.source = 'auto' and cu.ext_msg_id = g.ext_msg_id and cu.ext_msg_id !~ '^mail_'
     and cu.group_source_intake_public is true and cu.status in ('live','private') and cu.page_only is false
     and (cu.expires_at is null or cu.expires_at > now())
     and cu.text is not null and length(btrim(cu.text)) > 0
     and btrim(cu.text) not in ('📷 עדכון','🎬 עדכון וידאו')   -- a bare media placeholder says nothing without its picture
     and cu.text !~* '(vcard|begin:vcard|wa\.me/|chat\.whatsapp\.com)'
     -- a message tied to a private, locked, inactive or merged profile stays out, also when its proof did not verify that writer
     and not exists (select 1 from public.contributors h where h.id in (g.identity_contributor_id, cu.contributor_id)
          and (h.active is not true or h.merged_into is not null or h.locked is true or coalesce(h.dossier_settings->>'visibility','') = 'private'))
     -- the rows the World reader already returns are not repeated
     and not coalesce(c.slug in ('tzvi-opoc','yaniv-levi','shachar-kandro','shimon-haimov')
          and c.dossier_settings->>'general_feed_enabled' = 'true' and (g.text_only is true or exists (
            select 1 from public.group_source_public_media m where m.update_id = g.update_id)), false)
     and (p_before is null or cu.created_at < p_before)
  order by 3 desc, 1
  limit greatest(1, least(coalesce(p_limit,12), 40));
$$;
revoke all on function public.community_group_source_arrivals_v1(integer, timestamptz) from public;
grant execute on function public.community_group_source_arrivals_v1(integer, timestamptz) to anon, authenticated, service_role;
-- Text only here; media for the extra writers needs the same group_source_public_media + publishable gate (follow-up).
-- Emails: no function needed for the admin view (inbound_emails already has inbound_admin_read, RLS admin only).
-- ROLLBACK: ROLLBACK_20261219000000_community_group_source_arrivals_v1.sql
