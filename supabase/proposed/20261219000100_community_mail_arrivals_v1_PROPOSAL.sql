-- PROPOSAL ONLY — NOT APPLIED. Needs ZURIEL's explicit approval for the exact migration (CLAUDE.md §0.4).
-- Task 337 (Remez community). Owner decision 19.12.2026 (decision 1): research emails of writers ZURIEL already approved
-- appear automatically in the PUBLIC Remez community, in the same stream and the same threads as group messages,
-- with no per-mail approval. This replaces the old "held = admin only" handling for approved writers.
--
-- Approved writer (existing data, no new list): contributors.active, not merged, not locked, dossier_settings.visibility
-- is not 'private', and trusted = true (today: zion-siboni is the only trusted writer with a mailbox).
-- NOT included by default: 'mail-source-ff2e…' (human_gate_account_link, trusted=false, 2 of 31 mails webhook-verified)
-- and 'openweb-u-3kub…' (visibility=private). Adding a writer = one explicit decision, not a code change.
-- Sender identity: lower(from_email) = lower(contributors.email) AND the mail is webhook-verified
-- (meta.verified_webhook = 'true') or was curated by the owner pipeline (meta.source_email_v1).
-- Privacy exclusion: inbound_emails.meta.privacy_exclude = true (explicit, per mail) always wins. No schema change.
-- Threads: original identifiers only — thread root and parent come from message_id / in_reply_to, and only when the
-- parent is itself an admitted mail. Dedup: one row per message_id. Text is scrubbed exactly like
-- world_group_source_arrivals_v2 (links, e-mail addresses, numbers). Admin outbound replies are not in this table.
create or replace function public.community_mail_arrivals_v1(p_limit integer default 20, p_before timestamptz default null)
returns table(id uuid, subject text, body text, created_at timestamptz, contributor_slug text, contributor_name text,
              message_id text, in_reply_to text, parent_id uuid, thread_root uuid, proof_basis text)
language sql stable security definer set search_path to 'public','pg_temp' as $$
  with ok as (
    select distinct on (coalesce(e.message_id, e.id::text))
           e.id, e.subject, e.body_text, e.received_at, e.message_id, e.in_reply_to, c.slug, c.display_name,
           case when (e.meta->>'verified_webhook') = 'true' then 'verified_webhook' else 'owner_curated_source_email' end basis
      from public.inbound_emails e
      join public.contributors c on lower(c.email) = lower(e.from_email)
     where c.active is true and c.trusted is true and c.merged_into is null and c.locked is not true
       and coalesce(c.dossier_settings->>'visibility','') <> 'private'
       and ((e.meta->>'verified_webhook') = 'true' or e.meta ? 'source_email_v1')
       and coalesce(e.meta->>'privacy_exclude','false') <> 'true'
       and e.body_text is not null and length(btrim(e.body_text)) > 0
       and e.body_text !~* '(vcard|wa\.me/|chat\.whatsapp\.com)'
     order by coalesce(e.message_id, e.id::text), e.received_at
  ), th as (
    select o.*, p.id parent_id from ok o left join ok p on p.message_id is not null and p.message_id = o.in_reply_to and p.id <> o.id
  ), root as (
    select t.*, coalesce((with recursive up(id, parent_id, d) as (
               select t.id, t.parent_id, 0
               union all select u.parent_id, x.parent_id, d + 1 from up u join th x on x.id = u.parent_id where d < 20)
             select id from up order by d desc limit 1), t.id) thread_root from th t
  )
  select r.id,
         left(regexp_replace(regexp_replace(r.subject, '(https?://|www\.)\S+', '[קישור]', 'gi'), '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[דוא״ל]', 'g'), 200),
         left(regexp_replace(regexp_replace(regexp_replace(r.body_text,
           '(https?://|www\.)\S+', '[קישור]', 'gi'),
           '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[דוא״ל]', 'g'),
           '(\+?\d[\d\s().-]{7,}\d)', '[מספר]', 'g'), 4000),
         r.received_at, r.slug, r.display_name, r.message_id, r.in_reply_to, r.parent_id, r.thread_root, r.basis
    from root r
   where p_before is null or r.received_at < p_before
   order by r.received_at desc, r.id
   limit greatest(1, least(coalesce(p_limit,20), 40));
$$;
revoke all on function public.community_mail_arrivals_v1(integer, timestamptz) from public;
grant execute on function public.community_mail_arrivals_v1(integer, timestamptz) to anon, authenticated, service_role;
-- Read-only proof before approval: select count(*) from the function body with a large limit (dry run, no write).
-- ROLLBACK: drop function public.community_mail_arrivals_v1(integer, timestamptz);
-- Exclusion of one mail (explicit, per item, ZURIEL): update public.inbound_emails set meta = meta || '{"privacy_exclude":true}' where id = '<id>';
