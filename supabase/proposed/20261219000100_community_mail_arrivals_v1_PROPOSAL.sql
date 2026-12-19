-- FINAL TEXT FOR APPROVAL — NOT APPLIED. Needs ZURIEL's explicit approval for exactly these two statements (CLAUDE.md §0.4).
-- Task 337 (Remez community). Owner decisions: 12.12 f927f4d9 ("מייל ציון משויך לגילוי יומי לפי זהות הכותב, מקור המייל ושרשור מוכחים"),
-- 14.10 four mail threads approved (aed2cb09 / 2e88561e), and 19.12 ("כל המיילים המחקריים של הכותבים שכבר אישרתי לפרסום יוצגו אוטומטית
-- בקהילת תורת הרמז, באותו זרם ובאותם שרשורים"). Category of Zion's mail = "הגילוי היומי" (gilui-yomi): an internal filter inside ONE community.
--
-- WHO IS APPROVED. Not "trusted=true" alone. The authority is an explicit per-writer publication flag in the EXISTING
-- contributors.dossier_settings (the same pattern as general_feed_enabled): mail_public_enabled = 'true'. It is set only for
-- writers with a recorded owner approval to publish their research mail. Today that is zion-siboni only. NOT approved:
--   * mail-source-ff2e… ("סוד החשמל הרב פיש"): decision_ledger 35dc8055 is PRIVATE_IDENTITY_ONLY, public_permission_changed=false.
--   * openweb-u-3kub… (visibility=private).  * The 56 mails whose sender matches no contributor.
-- Adding a writer later = one data update of that flag (rollback = remove the key); no code change.
-- Sender identity: lower(from_email) = lower(contributors.email) and the mail is webhook-verified (meta.verified_webhook='true')
-- or owner-curated (meta.source_email_v1). Privacy exclusion per mail: meta.privacy_exclude = true always wins.
-- Threads: original message_id / in_reply_to only, and only when the parent is itself admitted. Dedup: one row per message_id.
-- Text scrubbed like world_group_source_arrivals_v2. No sender address, header or raw body is returned. Admin outbound replies are not here.

-- (1) Approval of the existing approved email writer (one row; ZURIEL's decisions above).
update public.contributors
   set dossier_settings = coalesce(dossier_settings,'{}'::jsonb) || '{"mail_public_enabled":"true","mail_public_category":"gilui-yomi"}'::jsonb
 where slug = 'zion-siboni' and active is true and coalesce(dossier_settings->>'visibility','') <> 'private';
-- ROLLBACK (1): update public.contributors set dossier_settings = dossier_settings - 'mail_public_enabled' - 'mail_public_category' where slug='zion-siboni';

-- (2) Public reader.
create or replace function public.community_mail_arrivals_v1(p_limit integer default 20, p_before timestamptz default null)
returns table(id uuid, subject text, body text, created_at timestamptz, contributor_slug text, contributor_name text,
              category text, message_id text, in_reply_to text, parent_id uuid, thread_root uuid, proof_basis text)
language sql stable security definer set search_path to 'public','pg_temp' as $$
  with ok as (
    select distinct on (coalesce(e.message_id, e.id::text))
           e.id, e.subject, e.body_text, e.received_at, e.message_id, e.in_reply_to, c.slug, c.display_name,
           nullif(c.dossier_settings->>'mail_public_category','') category,
           case when (e.meta->>'verified_webhook') = 'true' then 'verified_webhook' else 'owner_curated_source_email' end basis
      from public.inbound_emails e
      join public.contributors c on lower(c.email) = lower(e.from_email)
     where c.active is true and c.merged_into is null and c.locked is not true
       and coalesce(c.dossier_settings->>'mail_public_enabled','false') = 'true'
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
         r.received_at, r.slug, r.display_name, r.category, r.message_id, r.in_reply_to, r.parent_id, r.thread_root, r.basis
    from root r
   where p_before is null or r.received_at < p_before
   order by r.received_at desc, r.id
   limit greatest(1, least(coalesce(p_limit,20), 40));
$$;
revoke all on function public.community_mail_arrivals_v1(integer, timestamptz) from public;
grant execute on function public.community_mail_arrivals_v1(integer, timestamptz) to anon, authenticated, service_role;
-- ROLLBACK (2): drop function public.community_mail_arrivals_v1(integer, timestamptz);
-- Exclusion of one mail (explicit, per item, ZURIEL): update public.inbound_emails set meta = meta || '{"privacy_exclude":true}' where id = '<id>';
-- Post-apply read-only checks: supabase/proposed/20261219000100_community_mail_arrivals_v1_CHECKS.sql
