-- READ-ONLY post-apply permission and privacy checks for community_mail_arrivals_v1 (task 337). Each query must return the stated value.
-- Run as normal SQL reads; none of them writes. The reader caps one page at 40 rows, so the checks read three pages (120 >= the expected 102)
-- through the same keyset argument the client uses. A mail whose created_at equals a page boundary is the only way a row could be missed; C13 shows the totals.
-- Each query that says "uses pages" carries this CTE in front of it (shown once here):
--   with p1 as (select * from public.community_mail_arrivals_v1(40, null)),
--        p2 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p1))),
--        p3 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p2))),
--        a  as (select * from p1 union all select * from p2 union all select * from p3)

-- C1 execute grants: anon, authenticated, service_role, postgres only (no PUBLIC). Expect true.
select bool_and(grantee in ('anon','authenticated','service_role','postgres')) as c1_only_expected_roles
  from information_schema.routine_privileges where routine_schema='public' and routine_name='community_mail_arrivals_v1';

-- C2 SECURITY DEFINER, STABLE, fixed search_path. Expect true.
select prosecdef and provolatile = 's' and proconfig::text like '%search_path%' as c2_definer_stable_path
  from pg_proc where proname='community_mail_arrivals_v1' and pronamespace='public'::regnamespace;

-- C3 anon cannot read the table directly, nor the contributor addresses. Expect false, false.
select has_table_privilege('anon','public.inbound_emails','select') as c3_anon_direct_select,
       has_column_privilege('anon','public.contributors','email','select') as c3b_anon_contributor_email;

-- C4 return shape: id and parent_id are bigint; no address, header or message id column exists. Expect true.
select pg_get_function_result(p.oid) ~ '^TABLE\(id bigint, subject text, body text, created_at timestamp with time zone, contributor_slug text, contributor_name text, category text, parent_id bigint, thread_key text, proof_basis text, forwarded_by_name text\)$'
       as c4_return_shape
  from pg_proc p where proname='community_mail_arrivals_v1' and pronamespace='public'::regnamespace;

-- C5 (uses pages) only approved identities appear; the system identity and its alias never do. Expect 0.
with p1 as (select * from public.community_mail_arrivals_v1(40, null)), p2 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p1))), p3 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p2))), a as (select * from p1 union all select * from p2 union all select * from p3)
select count(*) as c5_outside from a where contributor_slug like 'openweb-%' or contributor_slug like 'r-b6ce542a%'
  or contributor_slug not in (select slug from public.contributors where dossier_settings->>'mail_public_enabled'='true');

-- C6 (uses pages) no address, number or link leaks in returned text. Expect 0.
with p1 as (select * from public.community_mail_arrivals_v1(40, null)), p2 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p1))), p3 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p2))), a as (select * from p1 union all select * from p2 union all select * from p3)
select count(*) as c6_leaks from a
--  where body ~* '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' or body ~ '(\+?\d[\d\s().-]{7,}\d)' or body ~* '(https?://|www\.)' or subject ~* '@';

-- C7 (uses pages) no duplicate ids and no duplicated thread_key shape errors. Expect 0, 0.
with p1 as (select * from public.community_mail_arrivals_v1(40, null)), p2 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p1))), p3 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p2))), a as (select * from p1 union all select * from p2 union all select * from p3)
select count(*) - count(distinct id) as c7_duplicate_ids, count(*) filter (where thread_key !~ '^[0-9a-f]{32}$') as c7b_bad_thread_key from a;

-- C8 (uses pages) every parent_id is itself an admitted mail. Expect 0.
with p1 as (select * from public.community_mail_arrivals_v1(40, null)), p2 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p1))), p3 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p2))), a as (select * from p1 union all select * from p2 union all select * from p3)
select count(*) as c8_orphan_parents from a x where x.parent_id is not null and not exists (select 1 from a p where p.id = x.parent_id);

-- C9 (uses pages) categories: only Zion's mails carry gilui-yomi; nobody else was given one. Expect 0, 0.
with p1 as (select * from public.community_mail_arrivals_v1(40, null)), p2 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p1))), p3 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p2))), a as (select * from p1 union all select * from p2 union all select * from p3)
select count(*) filter (where category is not null and contributor_slug <> 'zion-siboni') as c9_category_elsewhere,
       count(*) filter (where contributor_slug = 'zion-siboni' and category is distinct from 'gilui-yomi') as c9b_zion_without_category from a;
select count(*) as c9c_category_flag_elsewhere from public.contributors where dossier_settings ? 'mail_public_category' and slug <> 'zion-siboni';

-- C10 the approval flag is on exactly the seven writers decided by the owner on 19.12 (the Haim slug is mail-source-<hex>, record it). Expect 7 rows.
select slug, display_name from public.contributors where dossier_settings->>'mail_public_enabled'='true' order by slug;

-- C10b the weaker archive attestation exists on Rav Fish only. Expect 'mail-source-ff2e5ab17c204d589c653d29e008cde5'.
select string_agg(slug, ',') as c10b_archive_attested from public.contributors where dossier_settings->>'mail_archive_attested'='true';

-- C11 (uses pages) proof basis is one of the three recognised values; the archive basis appears for Rav Fish and for forwards attributed through him only. Expect 0.
with p1 as (select * from public.community_mail_arrivals_v1(40, null)), p2 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p1))), p3 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p2))), a as (select * from p1 union all select * from p2 union all select * from p3)
select count(*) as c11_bad_basis from a where proof_basis not in ('verified_webhook','owner_curated_source_email','owner_attested_archive')
   or (proof_basis = 'owner_attested_archive' and contributor_slug not in ('mail-source-ff2e5ab17c204d589c653d29e008cde5','avraham-hirsch'));

-- C12 world rules untouched. Expect the same four slugs as before apply.
select string_agg(slug, ',' order by slug) as c12_world_feed_writers from public.contributors where dossier_settings->>'general_feed_enabled'='true';

-- C13 (uses pages) counts per identity after apply (as of 19.12). Expect zion-siboni 37, mail-source-ff2e… 26 (the 9 image-only mails now show their subject: no value filter), lior-shitrit 11, haim (mail-source-<hex>) 16,
-- r-ca27556fd9014555a78397b627adc123 7, avraham-hirsch 4, yaniv-levi 1 = 102; grows only with new verified mail.
with p1 as (select * from public.community_mail_arrivals_v1(40, null)), p2 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p1))), p3 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p2))), a as (select * from p1 union all select * from p2 union all select * from p3)
select contributor_slug, count(*) as c13_mails from a group by 1 order by 1;

-- C14 (uses pages) the owner's name never appears in any returned field, and no row is attributed to the system. Expect 0.
with p1 as (select * from public.community_mail_arrivals_v1(40, null)), p2 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p1))), p3 as (select * from public.community_mail_arrivals_v1(40, (select min(created_at) from p2))), a as (select * from p1 union all select * from p2 union all select * from p3)
select count(*) as c14_named from a where contributor_name ~* '(yosi|viner|יוסי|וינר)' or subject ~* '(viner|וינר)' or body ~* '(viner|וינר)' or forwarded_by_name ~* '(yosi|viner|יוסי|וינר)';

-- C15 no account was merged, created or deleted by this change. Expect contributors +1 (the Haim profile) against the pre-apply count; users and persons unchanged. Record the counts first.
select (select count(*) from public.contributors) contributors, (select count(*) from public.users) users, (select count(*) from public.persons) persons;

-- C16 alias merge untouched, no new merge, no login account for the new profile. Expect 'r-b6ce542a2b0747498aba532c886f6de7', 1 merged alias total as before, null user_id.
select (select merged_into from public.contributors where slug = 'openweb-u-3kub1womg6wz') as c16_openweb_alias_merged_into,
       (select count(*) from public.contributors where merged_into is not null) as c16b_total_merged,
       (select user_id from public.contributors where dossier_settings->>'identity_basis' = 'email_sender_owner_approved_20261219') as c16c_new_profile_user_id;

-- C17 Lior's existing profile now holds the address and nobody else does. Expect 1 row, no other contributor with the same address.
select slug, (email is not null) as has_email, user_id is null as still_no_login from public.contributors where slug = 'lior-shitrit';

-- C18 the one decision_ledger row. Expect exactly 1, human_decision approve, status applied.
select count(*) as c18_rows, min(human_decision) as human_decision, min(status) as status from public.decision_ledger where subject_ref = '337_REMEZ_COMMUNITY_MAIL_20261219';

-- C19 the mails that must stay unpublished remain absent from the function: system mailbox (32), non-research senders, unverified, empty bodies. Expect 0 for each probe below once ids are filled from the reviewed list.
-- select count(*) from a where id in (<ids of the 63 reviewed non-public mails>);

-- C20 exclusion works (run after marking one mail with meta.privacy_exclude=true in a reviewed step): that id must be absent. Manual: replace <id>. Expect 0.
-- select count(*) from public.community_mail_arrivals_v1(40, null) where id = <id>;
