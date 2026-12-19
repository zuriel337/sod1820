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

-- C5 the system identity, its merged alias and any unflagged writer never appear. Expect 0.
select count(*) as c5_excluded_writers from public.community_mail_arrivals_v1(40, null) a
 where a.contributor_slug like 'openweb-%' or a.contributor_slug like 'r-b6ce542a%' or a.contributor_slug not in ('zion-siboni','mail-source-ff2e5ab17c204d589c653d29e008cde5');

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

-- C10 the approval flag is on exactly the two approved writers. Expect 'mail-source-ff2e5ab17c204d589c653d29e008cde5,zion-siboni'.
select string_agg(slug, ',' order by slug) as c10_flagged from public.contributors where dossier_settings->>'mail_public_enabled'='true';

-- C13 counts per identity after apply. Expect zion-siboni = 36 and mail-source-ff2e… = 1 (as of 19.12; grows only with new verified mail).
select contributor_slug, count(*) as c13_mails from public.community_mail_arrivals_v1(40, null) group by 1 order by 1;

-- C14 no forwarded mail, and the owner's name never appears in any returned field. Expect 0.
select count(*) as c14_forwarded_or_named from public.community_mail_arrivals_v1(40, null) a
 where a.subject ~* '^\s*(fw|fwd)\s*:' or a.contributor_name ~* '(yosi|viner|יוסי|וינר)' or a.subject ~* '(viner|וינר)' or a.body ~* '(viner|וינר)';

-- C15 no account was merged, created or deleted by this change. Expect the same counts as before apply (record them first): contributors, users, persons.
select (select count(*) from public.contributors) contributors, (select count(*) from public.users) users, (select count(*) from public.persons) persons;

-- C16 alias merge untouched. Expect merged_into = 'r-b6ce542a2b0747498aba532c886f6de7'.
select merged_into as c16_openweb_alias_merged_into from public.contributors where slug = 'openweb-u-3kub1womg6wz';

-- C11 exclusion works (run after marking one mail with meta.privacy_exclude=true in a reviewed step): that id must be absent. Manual: replace <id>. Expect 0.
-- select count(*) from public.community_mail_arrivals_v1(40, null) where id = '<id>';

-- C12 lock and world rules untouched. Expect the same four slugs as before.
select string_agg(slug, ',' order by slug) as c12_world_feed_writers from public.contributors where dossier_settings->>'general_feed_enabled'='true';
