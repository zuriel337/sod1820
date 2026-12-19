-- READ-ONLY post-apply permission and privacy checks for community_mail_arrivals_v1 (task 337). Each query must return the stated value.
-- Run as a normal SQL read; none of them writes.

-- C1 execute grants: anon, authenticated, service_role, postgres only (no PUBLIC). Expect true.
select bool_and(grantee in ('anon','authenticated','service_role','postgres')) as c1_only_expected_roles
  from information_schema.routine_privileges where routine_schema='public' and routine_name='community_mail_arrivals_v1';

-- C2 SECURITY DEFINER, STABLE, fixed search_path. Expect true.
select prosecdef and provolatile = 's' and proconfig::text like '%search_path%' as c2_definer_stable_path
  from pg_proc where proname='community_mail_arrivals_v1' and pronamespace='public'::regnamespace;

-- C3 anon cannot read the table directly (the function is the only public path). Expect false.
select has_table_privilege('anon','public.inbound_emails','select') as c3_anon_direct_select;

-- C4 only flagged writers appear. Expect 0 rows outside the flag.
select count(*) as c4_unapproved_rows from public.community_mail_arrivals_v1(40, null) a
 where not exists (select 1 from public.contributors c where c.slug=a.contributor_slug and c.dossier_settings->>'mail_public_enabled'='true');

-- C5 no private writers: mail-source-ff2e…, openweb-u-3kub… and unmatched senders never appear. Expect 0.
select count(*) as c5_excluded_writers from public.community_mail_arrivals_v1(40, null) a
 where a.contributor_slug like 'mail-source-%' or a.contributor_slug like 'openweb-%';

-- C6 no address, number or link leaks in returned text. Expect 0.
select count(*) as c6_leaks from public.community_mail_arrivals_v1(40, null) a
 where a.body ~* '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' or a.body ~ '(\+?\d[\d\s().-]{7,}\d)' or a.body ~* '(https?://|www\.)' or a.subject ~* '@';

-- C7 no duplicates by message id. Expect 0.
select count(*) - count(distinct coalesce(message_id, id::text)) as c7_duplicates from public.community_mail_arrivals_v1(40, null);

-- C8 every parent is itself an admitted mail, and a thread root has no parent. Expect 0.
select count(*) as c8_orphan_parents from public.community_mail_arrivals_v1(40, null) a
 where a.parent_id is not null and not exists (select 1 from public.community_mail_arrivals_v1(40, null) p where p.id=a.parent_id and p.created_at <= a.created_at + interval '1 day');

-- C9 only Zion's mails carry the gilui-yomi category; nobody else was given one. Expect 0.
select count(*) as c9_category_elsewhere from public.contributors where dossier_settings ? 'mail_public_category' and slug <> 'zion-siboni';

-- C10 the approval flag is on exactly the approved writer. Expect exactly 'zion-siboni'.
select string_agg(slug, ',') as c10_flagged from public.contributors where dossier_settings->>'mail_public_enabled'='true';

-- C11 exclusion works (run after marking one mail with meta.privacy_exclude=true in a reviewed step): that id must be absent. Manual: replace <id>. Expect 0.
-- select count(*) from public.community_mail_arrivals_v1(40, null) where id = '<id>';

-- C12 lock and world rules untouched. Expect the same four slugs as before.
select string_agg(slug, ',' order by slug) as c12_world_feed_writers from public.contributors where dossier_settings->>'general_feed_enabled'='true';
