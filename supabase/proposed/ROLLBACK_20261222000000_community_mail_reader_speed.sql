-- ROLLBACK PROPOSAL ONLY · NOT APPLIED. Needs ZURIEL's explicit approval (CLAUDE.md §0.4). Undoes 20261222000000_community_mail_reader_speed_PROPOSAL.sql.
-- Restores the reader that is live today (the body of 20261219000100, compared with the live function on 23.12.2026: the same text without
-- comments and spaces). Run ROLLBACK_20261223000000 first: its two functions use the internal list that is dropped here.
begin;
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
drop function if exists public.community_mail_admitted_v1();
commit;
