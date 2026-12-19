-- FINAL TEXT FOR ONE CONSOLIDATED APPROVAL — NOT APPLIED. CLAUDE.md §0.4: needs ZURIEL's explicit approval for exactly these statements:
-- (1) data flags and identity links on 7 contributors, (2) one decision_ledger row, (3) one read function. No account is merged, created for login or deleted.
-- Task 337 (Remez community). Owner decisions: 12.12 f927f4d9, 14.10 four mail threads (2e88561e/aed2cb09), 19.12 (twice): all research writers'
-- mail appears automatically in the public Remez community, one stream, internal categories, threads, comments, likes, no per-writer / per-mail approval.
--
-- WRITERS (explicit flag, same pattern as general_feed_enabled: contributors.dossier_settings.mail_public_enabled = 'true'):
--   zion-siboni (category gilui-yomi) · mail-source-ff2e… "סוד החשמל הרב פיש" (series, archive attested) · yaniv-levi · avraham-hirsch ·
--   r-ca27… "חוקר" (registered account) · lior-shitrit (existing profile, sender address linked) · Haim Shitrit (NEW profile, no login account).
-- Identity resolution of a sender, in order: contributors.email = from address; else the registered account whose email = from address → contributors.user_id.
-- NEVER admitted: the system identity r-b6ce542a… and its merged alias openweb-u-3kub… (shown only as "מערכת SOD1820" where the SYSTEM wrote; its mailbox is
-- not an author), the 11 non-research senders (automated / commercial / phishing-like), the reply to the welcome mail (personal), anyone without the flag.
-- Proof basis, returned per row (never hidden): verified_webhook (sender domain authentication passed) · owner_curated_source_email (the 5 existing archive_curated rows)
-- · owner_attested_archive (historical Gmail archive of a writer whose archive the owner attested: only mail-source-ff2e…, via flag mail_archive_attested + the ledger row).
-- Forwarded mail (Fw/Fwd) is NOT dropped: the ORIGINAL author is read from the forwarded header address and resolved by the same identity rules;
-- it is attributed to the original author only when that author is a flagged writer AND the forwarder is a flagged writer with an admissible basis; otherwise unpublished.
-- Privacy exclusion per mail: inbound_emails.meta.privacy_exclude = true always wins. Dedup: one row per message_id. Threads: opaque md5 key of the top referenced message
-- (replies to a parent that is not in the mailbox still group together); parent_id only when the parent is itself admitted. Text scrubbed like world_group_source_arrivals_v2.
-- No address, header, message id or raw body is returned.

-- (1a) Flags on existing writers (data only; each guarded by identity and visibility).
update public.contributors set dossier_settings = coalesce(dossier_settings,'{}'::jsonb) || '{"mail_public_enabled":"true","mail_public_category":"gilui-yomi"}'::jsonb
 where slug = 'zion-siboni' and active is true and merged_into is null and coalesce(dossier_settings->>'visibility','') <> 'private';
update public.contributors set dossier_settings = coalesce(dossier_settings,'{}'::jsonb) || '{"mail_public_enabled":"true","mail_archive_attested":"true","series":"סוד החשמל"}'::jsonb
 where id = 'ff2e5ab1-7c20-4d58-9c65-3d29e008cde5' and slug like 'mail-source-%' and user_id = '2702ccc0-705e-46c7-8455-a26c80fcaf72'
   and active is true and merged_into is null and coalesce(dossier_settings->>'visibility','') = 'public';
update public.contributors set dossier_settings = coalesce(dossier_settings,'{}'::jsonb) || '{"mail_public_enabled":"true"}'::jsonb
 where slug in ('yaniv-levi','avraham-hirsch','r-ca27556fd9014555a78397b627adc123') and active is true and merged_into is null
   and user_id is not null and coalesce(dossier_settings->>'visibility','') = 'public';

-- (1b) Link the sender address of an existing profile (lior-shitrit): the address is read from one named mail, never typed here; refused if another
-- contributor already holds it. contributors.email is not readable by anon/authenticated (checked). The existing claim-by-email flow later lets the writer
-- take the profile after signing in with that verified address (login account only after verification and consent).
update public.contributors c set email = lower(e.from_email),
       dossier_settings = coalesce(c.dossier_settings,'{}'::jsonb) || '{"mail_public_enabled":"true"}'::jsonb
  from public.inbound_emails e
 where c.slug = 'lior-shitrit' and c.active is true and c.merged_into is null and c.email is null and c.user_id is null
   and e.id = 64 and e.from_name ilike 'lior shitrit'
   and not exists (select 1 from public.contributors o where lower(o.email) = lower(e.from_email));

-- (1c) New writer profile (same mechanism and shape as the 13.10 identity of the Rav Fish: slug mail-source-<hex>, kind contributor, no login account).
insert into public.contributors (id, slug, display_name, kind, email, active, source, dossier_settings)
select g.id, 'mail-source-' || replace(g.id::text, '-', ''), e.from_name, 'contributor', lower(e.from_email), true, 'email-approved-20261219',
       '{"visibility":"public","identity_basis":"email_sender_owner_approved_20261219","mail_public_enabled":"true"}'::jsonb
  from public.inbound_emails e cross join (select gen_random_uuid() id) g
 where e.id = 65 and e.from_name = 'חיים שטרית'
   and not exists (select 1 from public.contributors o where lower(o.email) = lower(e.from_email));

-- (2) One ledger row for the owner's decision and the identity links above (no merge, no account, no material transferred).
insert into public.decision_ledger (decision_type, subject_type, subject_ref, human_decision, human_reason, decided_by, status, result_ref, provenance)
values ('email_writers_public_publication', 'contributor_set', '337_REMEZ_COMMUNITY_MAIL_20261219', 'approve',
        'Owner decision 19.12.2026: research mail of all identified research writers appears in the public Remez community; Rav Fish historical archive attested; system mail shown only as the system; no per-writer approval.',
        'ZURIEL', 'applied',
        '{"writers":["zion-siboni","mail-source-ff2e5ab17c204d589c653d29e008cde5","yaniv-levi","avraham-hirsch","r-ca27556fd9014555a78397b627adc123","lior-shitrit","haim-shitrit-new-profile"],"archive_attested":["mail-source-ff2e5ab17c204d589c653d29e008cde5"]}'::jsonb,
        '{"authorization_scope":"EMAIL_RESEARCH_PUBLICATION","accounts_merged":false,"login_account_created":false,"material_transferred":false,"system_identity":"r-b6ce542a2b0747498aba532c886f6de7","decision_refs":["f927f4d9-948a-40f2-9ec3-b305277de75e","2e88561e-5650-4f2e-bb13-f43b673654ed","35dc8055-907e-461a-9c04-999e932f89ab"]}'::jsonb);
-- ROLLBACK (1)+(2) — touches ONLY the records this package changed (verified 19.12: none of these keys existed on any contributor before; series did not exist):
--   update public.contributors set dossier_settings = dossier_settings - 'mail_public_enabled' - 'mail_public_category'
--    where slug in ('zion-siboni','yaniv-levi','avraham-hirsch','r-ca27556fd9014555a78397b627adc123','lior-shitrit')
--       or id = 'ff2e5ab1-7c20-4d58-9c65-3d29e008cde5' or (source = 'email-approved-20261219' and slug like 'mail-source-%');
--   update public.contributors set dossier_settings = dossier_settings - 'mail_archive_attested' - 'series'
--    where id = 'ff2e5ab1-7c20-4d58-9c65-3d29e008cde5';
--   update public.contributors set email = null where slug = 'lior-shitrit' and email is not null;   -- it had no address before
--   delete from public.contributors where source = 'email-approved-20261219' and dossier_settings->>'identity_basis' = 'email_sender_owner_approved_20261219'
--      and user_id is null;   -- the one new Haim profile; run C-checks first that no material is attached to it
--   update public.decision_ledger set status = 'rejected' where subject_ref = '337_REMEZ_COMMUNITY_MAIL_20261219' and decision_type = 'email_writers_public_publication';

-- (3) Public reader.
create or replace function public.community_mail_arrivals_v1(p_limit integer default 20, p_before timestamptz default null)
returns table(id bigint, subject text, body text, created_at timestamptz, contributor_slug text, contributor_name text,
              category text, parent_id bigint, thread_key text, proof_basis text, forwarded_by_name text)
language sql stable security definer set search_path to 'public','pg_temp' as $$
  with recursive cand as (
    select e.id, e.from_email, e.subject, e.body_text, e.received_at, e.message_id, e.in_reply_to, e.meta,
           (coalesce(e.subject,'') ~* '^\s*(fw|fwd)\s*:') is_fwd,
           lower((regexp_match(e.body_text, '(?:From|מאת)\s*:[^<\n]*<\s*([^>\s]+@[^>\s]+)\s*>', 'i'))[1]) orig_addr
      from public.inbound_emails e
     where coalesce(e.meta->>'privacy_exclude','false') <> 'true'
       -- No value filter: short replies, thanks and greetings are shown. Only a message with neither text nor subject (nothing to show) is skipped.
       and (length(btrim(coalesce(e.body_text,''))) > 0 or length(btrim(coalesce(e.subject,''))) > 0)
       and coalesce(e.body_text,'') !~* '(vcard|wa\.me/|chat\.whatsapp\.com)'
  ), sndr as (
    select c.*, (select s.cid from (
             select ct.id cid, 1 pri from public.contributors ct where lower(ct.email) = lower(c.from_email)
             union all
             select ct.id, 2 from public.users u join public.contributors ct on ct.user_id = u.id where lower(u.email) = lower(c.from_email)
             order by pri limit 1) s) sender_id
      from cand c
  ), auth as (
    select s.*, case when s.is_fwd then (select a.cid from (
             select ct.id cid, 1 pri from public.contributors ct where lower(ct.email) = s.orig_addr
             union all
             select ct.id, 2 from public.users u join public.contributors ct on ct.user_id = u.id where lower(u.email) = s.orig_addr
             order by pri limit 1) a) else s.sender_id end author_id
      from sndr s
  ), ok as (
    select distinct on (coalesce(a.message_id, a.id::text))
           a.id, a.subject, a.body_text, a.received_at, a.message_id, a.in_reply_to,
           ca.slug, ca.display_name, nullif(ca.dossier_settings->>'mail_public_category','') category,
           case when (a.meta->>'verified_webhook') = 'true' then 'verified_webhook'
                when a.meta ? 'source_email_v1' then 'owner_curated_source_email'
                when a.meta ? 'raw_from' and cs.dossier_settings->>'mail_archive_attested' = 'true' then 'owner_attested_archive' end basis,
           case when a.is_fwd and a.author_id <> a.sender_id then cs.display_name end fwd_by
      from auth a
      join public.contributors ca on ca.id = a.author_id
      join public.contributors cs on cs.id = a.sender_id
     where ca.active is true and ca.merged_into is null and ca.locked is not true
       and cs.active is true and cs.merged_into is null and cs.locked is not true
       and coalesce(ca.dossier_settings->>'mail_public_enabled','false') = 'true'
       and coalesce(cs.dossier_settings->>'mail_public_enabled','false') = 'true'
       and coalesce(ca.dossier_settings->>'visibility','') <> 'private'
       and coalesce(cs.dossier_settings->>'visibility','') <> 'private'
       and ca.slug not in ('r-b6ce542a2b0747498aba532c886f6de7','openweb-u-3kub1womg6wz')
       and cs.slug not in ('r-b6ce542a2b0747498aba532c886f6de7','openweb-u-3kub1womg6wz')
     order by coalesce(a.message_id, a.id::text), a.received_at
  ), adm as (
    select * from ok where basis is not null
  ), th as (
    select o.*, p.id parent_id from adm o left join adm p on p.message_id is not null and p.message_id = o.in_reply_to and p.id <> o.id
  ), chain(id, hop_id, d) as (
    select o.id, o.in_reply_to, 0 from adm o
    union all
    select ch.id, m.in_reply_to, ch.d + 1 from chain ch join public.inbound_emails m on m.message_id = ch.hop_id where m.in_reply_to is not null and ch.d < 20
  ), tk as (
    select distinct on (id) id, hop_id from chain order by id, d desc
  )
  select t.id,
         left(regexp_replace(regexp_replace(t.subject, '(https?://|www\.)\S+', '[קישור]', 'gi'), '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[דוא״ל]', 'g'), 200),
         left(regexp_replace(regexp_replace(regexp_replace(
           -- image-only mails (the message is its subject) show the subject; embedded images are not published here
           case when length(btrim(coalesce(t.body_text,''))) > 0 then t.body_text else t.subject end,
           '(https?://|www\.)\S+', '[קישור]', 'gi'),
           '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '[דוא״ל]', 'g'),
           '(\+?\d[\d\s().-]{7,}\d)', '[מספר]', 'g'), 4000),
         t.received_at, t.slug, t.display_name, t.category, t.parent_id,
         md5(coalesce(k.hop_id, t.message_id, t.id::text)), t.basis, t.fwd_by
    from th t left join tk k on k.id = t.id
   where p_before is null or t.received_at < p_before
   order by t.received_at desc, t.id
   limit greatest(1, least(coalesce(p_limit,20), 40));
$$;
revoke all on function public.community_mail_arrivals_v1(integer, timestamptz) from public;
grant execute on function public.community_mail_arrivals_v1(integer, timestamptz) to anon, authenticated, service_role;
-- ROLLBACK (3): drop function public.community_mail_arrivals_v1(integer, timestamptz);
-- Exclusion of one mail (explicit, per item): update public.inbound_emails set meta = meta || '{"privacy_exclude":true}' where id = <id>;
-- Post-apply read-only checks: supabase/proposed/20261219000100_community_mail_arrivals_v1_CHECKS.sql
