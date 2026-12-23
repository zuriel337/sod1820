-- PROPOSAL ONLY — NOT APPLIED. Needs ZURIEL's explicit approval for the exact migration (CLAUDE.md §0.4).
-- Task 337 (Remez community), ZURIEL 23.12.2026: "the writers updated most recently are always on top, with the date, for any community
-- activity: a message or reply, a comment on a cipher or a post, a published cipher, and activity from the groups".
-- Returns one row per PUBLIC writer: when they were last active and in what. Only public, already-visible material counts; no text,
-- no contact detail, no private or held item. The mail part uses the one list of admitted letters (apply 20261222000000 first).
create or replace function public.community_writer_activity_v1(p_limit integer default 200)
returns table(contributor_id uuid, contributor_slug text, contributor_name text, last_at timestamptz, last_kind text)
language sql stable security definer set search_path to 'public','pg_temp' as $$
  with w as (
    select c.id, c.slug, c.display_name, c.user_id from public.contributors c
     where c.active is true and c.merged_into is null and c.locked is not true and c.building is not true
       and c.slug is not null and length(btrim(coalesce(c.display_name,''))) > 0
       and coalesce(c.dossier_settings->>'visibility','') not in ('private','hidden')
  ), acts(cid, at, kind) as (
    -- messages, replies and comments: approved and not removed; a cipher comment only on a public cipher
    select w.id, r.created_at,
           case when r.origin = 'els' then 'cipher_comment' when r.target_type = 'post' then 'post_comment'
                when r.parent_id is not null then 'reply' else 'message' end
      from public.research_contributions r
      join w on w.id = r.author_contributor_id or (r.author_contributor_id is null and w.user_id = r.author_user_id)
     where r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null
       and (r.origin in ('community_2029','openweb','number','community')
            or (r.origin = 'els' and exists (select 1 from public.els_records e where e.id::text = r.target_id::text
                 and e.visibility = 'public' and (e.status = 'published' or e.self_published is true))))
    union all
    select w.id, coalesce(e.library_published_at, e.created_at), 'cipher'
      from public.els_records e join w on w.user_id = e.owner_user_id
     where e.visibility = 'public' and (e.status = 'published' or e.self_published is true)
    union all
    -- public source groups, identified writers only, with the same proof and hold as the community reader
    select w.id, cu.created_at, 'group'
      from public.channel_update_group_proof g
      join public.channel_updates cu on cu.id = g.update_id and cu.channel = g.channel and cu.contributor_id = g.identity_contributor_id
      join public.channel_ingest_sources s on s.id = g.source_id and s.channel = g.channel and s.enabled is true
           and coalesce(s.intake_mode,'') <> 'off' and s.chat_id = g.group_chat_id and s.chat_id like '%@g.us'
      join w on w.id = g.identity_contributor_id
     where s.channel in ('torat-haremez','gilui-yomi','ki-la-hamelucha-gematria')
       and g.held_at is null and g.identity_basis = 'verified_phone_unique'
       and cu.group_source_intake_public is true and cu.status in ('live','private') and cu.page_only is false
       and (cu.expires_at is null or cu.expires_at > now())
    union all
    select w.id, m.received_at, 'mail'
      from public.community_mail_admitted_v1() m join w on w.slug = m.slug
  )
  select w.id, w.slug, w.display_name, x.at, x.kind
    from (select distinct on (cid) cid, at, kind from acts where at <= now() order by cid, at desc) x
    join w on w.id = x.cid
   order by x.at desc, w.slug
   limit greatest(1, least(coalesce(p_limit,200), 500));
$$;
revoke all on function public.community_writer_activity_v1(integer) from public;
grant execute on function public.community_writer_activity_v1(integer) to anon, authenticated, service_role;

-- ZURIEL 23.12.2026: the community counter is one number of ALL messages, new ones included, with no words. The historic snapshot (134,856,
-- up to 31.10.2026) is in the client; this counts what came after it and is visible today: messages, replies and comments, the public group
-- messages and the admitted mail. Same visibility rules as the readers above; a count only, no rows.
create or replace function public.community_new_message_count_v1()
returns bigint language sql stable security definer set search_path to 'public','pg_temp' as $$
  select (
    select count(*) from public.research_contributions r
     where r.created_at > timestamptz '2026-10-31T07:40:40.267698+00:00'
       and r.status = 'approved' and r.deleted_at is null and r.thread_hidden_at is null
       and r.research_state is distinct from 'like_anchor'   -- a technical like anchor (20261219000200) is not a message
       and (r.origin in ('community_2029','openweb','number','community')
            or (r.origin = 'els' and exists (select 1 from public.els_records e where e.id::text = r.target_id::text
                 and e.visibility = 'public' and (e.status = 'published' or e.self_published is true))))
  ) + (
    -- the group messages the community readers show: same proof, hold, text and profile rules; a bare media placeholder counts only when its
    -- picture has a public copy
    select count(*) from public.channel_update_group_proof g
      join public.channel_updates cu on cu.id = g.update_id and cu.channel = g.channel
      join public.channel_ingest_sources s on s.id = g.source_id and s.channel = g.channel and s.enabled is true
           and coalesce(s.intake_mode,'') <> 'off' and s.chat_id = g.group_chat_id and s.chat_id like '%@g.us'
     where s.channel in ('torat-haremez','gilui-yomi','ki-la-hamelucha-gematria')
       and g.held_at is null and g.identity_basis in ('verified_phone_unique','unverified')
       and cu.source = 'auto' and cu.ext_msg_id = g.ext_msg_id and cu.ext_msg_id !~ '^mail_'
       and cu.group_source_intake_public is true and cu.status in ('live','private') and cu.page_only is false
       and (cu.expires_at is null or cu.expires_at > now()) and length(btrim(coalesce(cu.text,''))) > 0
       and cu.text !~* '(vcard|begin:vcard|wa\.me/|chat\.whatsapp\.com)'
       and (btrim(cu.text) not in ('📷 עדכון','🎬 עדכון וידאו')
            or exists (select 1 from public.group_source_public_media m where m.update_id = g.update_id))
     and not exists (select 1 from public.contributors h where h.id in (g.identity_contributor_id, cu.contributor_id)
          and (h.active is not true or h.merged_into is not null or h.locked is true or coalesce(h.dossier_settings->>'visibility','') = 'private'))
  ) + (
    select count(*) from public.community_mail_admitted_v1()
  );
$$;
revoke all on function public.community_new_message_count_v1() from public;
grant execute on function public.community_new_message_count_v1() to anon, authenticated, service_role;
-- ROLLBACK: ROLLBACK_20261223000000_community_writer_activity_v1.sql (both functions).
