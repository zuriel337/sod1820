-- PROPOSAL ONLY — NOT APPLIED. Needs ZURIEL's explicit approval for the exact migration (CLAUDE.md §0.4).
-- Task 337 (Remez community), 23.12.2026: the live mail reader community_mail_arrivals_v1 (20261219000100) takes about 2.3 s per call on 156
-- letters, because it looks up the sender and the forwarded address in contributors and users again for every letter. The community opens it
-- on every visit, and the writers' list and the like proof call it too. The same rules are written here as set operations.
-- Same signature, same columns, same order, same scrubbing, same grants. Proven read-only on the live data on 23.12.2026: all 101 admitted
-- letters, field by field, no difference in either direction.
--
-- (1) The admission rules live in ONE place: the admitted letters, unscrubbed. Internal: never granted to a visitor or an account.
create or replace function public.community_mail_admitted_v1()
returns table(id bigint, subject text, body_text text, received_at timestamptz, message_id text, in_reply_to text,
              slug text, display_name text, category text, basis text, fwd_by text)
language sql stable security definer set search_path to 'public','pg_temp' as $$
  with recursive elig as materialized (
    select ct.id, ct.slug, ct.display_name, nullif(ct.dossier_settings->>'mail_public_category','') category,
           ct.dossier_settings->>'mail_archive_attested' = 'true' attested
      from public.contributors ct
     where ct.active is true and ct.merged_into is null and ct.locked is not true
       and coalesce(ct.dossier_settings->>'mail_public_enabled','false') = 'true'
       and coalesce(ct.dossier_settings->>'visibility','') <> 'private'
       and ct.slug not in ('r-b6ce542a2b0747498aba532c886f6de7','openweb-u-3kub1womg6wz')
  ), addr as materialized (   -- one owner per address: the writer's own address first, then the address of the linked account
    select distinct on (s.a) s.a, s.cid from (
      select lower(ct.email) a, ct.id cid, 1 pri from public.contributors ct where ct.email is not null
      union all
      select lower(u.email), ct.id, 2 from public.users u join public.contributors ct on ct.user_id = u.id where u.email is not null) s
     order by s.a, s.pri
  ), sndr as materialized (   -- only letters whose sender is an approved writer are read any further
    select e.id, e.subject, e.body_text, e.received_at, e.message_id, e.in_reply_to, e.meta, a.cid sender_id,
           (coalesce(e.subject,'') ~* '^\s*(fw|fwd)\s*:') is_fwd
      from public.inbound_emails e join addr a on a.a = lower(e.from_email)
     where a.cid in (select id from elig)
       and coalesce(e.meta->>'privacy_exclude','false') <> 'true'
       and (length(btrim(coalesce(e.body_text,''))) > 0 or length(btrim(coalesce(e.subject,''))) > 0)
       and coalesce(e.body_text,'') !~* '(vcard|wa\.me/|chat\.whatsapp\.com)'
  ), auth as (                -- a forwarded letter belongs to the writer it was forwarded from, who must be approved too
    select s.*, s.sender_id author_id from sndr s where not s.is_fwd
    union all
    select s.*, a.cid from sndr s
      join addr a on a.a = lower((regexp_match(s.body_text, '(?:From|מאת)\s*:[^<\n]*<\s*([^>\s]+@[^>\s]+)\s*>', 'i'))[1])
     where s.is_fwd
  ), ok as (
    select distinct on (coalesce(a.message_id, a.id::text))
           a.id, a.subject, a.body_text, a.received_at, a.message_id, a.in_reply_to, ca.slug, ca.display_name, ca.category,
           case when (a.meta->>'verified_webhook') = 'true' then 'verified_webhook'
                when a.meta ? 'source_email_v1' then 'owner_curated_source_email'
                when a.meta ? 'raw_from' and cs.attested then 'owner_attested_archive' end basis,
           case when a.is_fwd and a.author_id <> a.sender_id then cs.display_name end fwd_by
      from auth a join elig ca on ca.id = a.author_id join elig cs on cs.id = a.sender_id
     order by coalesce(a.message_id, a.id::text), a.received_at
  )
  select o.id, o.subject, o.body_text, o.received_at, o.message_id, o.in_reply_to, o.slug, o.display_name, o.category, o.basis, o.fwd_by
    from ok o where o.basis is not null
$$;
revoke all on function public.community_mail_admitted_v1() from public, anon, authenticated;

-- (2) The public reader: the page asked for, scrubbed exactly as before.
create or replace function public.community_mail_arrivals_v1(p_limit integer default 20, p_before timestamptz default null)
returns table(id bigint, subject text, body text, created_at timestamptz, contributor_slug text, contributor_name text,
              category text, parent_id bigint, thread_key text, proof_basis text, forwarded_by_name text)
language sql stable security definer set search_path to 'public','pg_temp' as $$
  with recursive adm as materialized (
    select * from public.community_mail_admitted_v1()
  ), page as materialized (
    select a.* from adm a where p_before is null or a.received_at < p_before
     order by a.received_at desc, a.id limit greatest(1, least(coalesce(p_limit,20), 40))
  ), chain(id, hop_id, d) as (
    select o.id, o.in_reply_to, 0 from page o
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
         t.received_at, t.slug, t.display_name, t.category, p.id,
         md5(coalesce(k.hop_id, t.message_id, t.id::text)), t.basis, t.fwd_by
    from page t left join tk k on k.id = t.id
    left join adm p on p.message_id is not null and p.message_id = t.in_reply_to and p.id <> t.id
   order by t.received_at desc, t.id;
$$;
revoke all on function public.community_mail_arrivals_v1(integer, timestamptz) from public;
grant execute on function public.community_mail_arrivals_v1(integer, timestamptz) to anon, authenticated, service_role;
-- ROLLBACK: ROLLBACK_20261222000000_community_mail_reader_speed.sql (restores the reader that is live today).
