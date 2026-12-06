-- 337 · COMMUNITY_YOSIBS_LEGACY_ATTRIBUTION_337_20261206 · הצעה, לא הוחלה.
-- שיוך ממוקד: רשומת תורם 62474110-… (openweb_import) לחשבון 29576804-… + 5 הודעות מאושרות חדשות לאותו תורם.
-- לא נוגע: תוכן, status, פרטיות, 155 ההודעות המוסתרות, הרשומה 87eadf2d-…, תגובות 2015, merged_into. לא מדפיס דוא״ל.
-- v2 (הקשחת החזרה, 6.12.2026): ההחלה רושמת סימני מטען ב־contributor_claim_events (method ייחודי) רק על מה שהיא בעצמה שינתה; ההחזרה פועלת אך ורק על הסימנים האלה.
-- הטריגרים על research_contributions נבדקו: UPDATE OF author_contributor_id מפעיל רק fn_zvi_standing_approve_research_contribution (משנה status רק לתורם/משתמש אחר מסוים), לא notify ולא thread_bump (אלה רק על status).
begin;
set local lock_timeout = '5s';

do $$
declare
  acct constant uuid := '29576804-3723-4dee-96e6-df90d68df49f';
  cid  constant uuid := '62474110-6435-4c3d-90bd-c5db3461777f';
  ids  constant uuid[] := array[
    '36b18af7-74fd-4b2d-9a51-79b0f3aba928','fc3c3448-5eae-4c34-ae47-c667884a35af',
    '5645243a-d2aa-41d7-a515-14538ce622f5','af2c3c41-4344-4c49-b95a-5b6ba900655c',
    '5c9bcd14-7ecd-4e7e-abb7-a45744298af5']::uuid[];
  claim_method constant text := 'staff_verified_email:YOSIBS_337_20261206';
  msg_method   constant text := 'staff_attrib_msgs:' || md5((select string_agg(i::text, ',' order by i) from unnest(ids) i));
  n int; u int; before_hidden int; before_approved int;
begin
  -- 1. זהות: דוא״ל Auth מאומת תואם בדיוק לרשומה, ולחשבון אין תורם אחר
  if not exists (select 1 from auth.users u join public.contributors c on c.id = cid
                  where u.id = acct and u.email_confirmed_at is not null
                    and lower(btrim(u.email)) = lower(btrim(c.email))) then
    raise exception 'GUARD: verified email match failed'; end if;
  if exists (select 1 from public.contributors where user_id = acct and id <> cid) then
    raise exception 'GUARD: account already linked to another contributor'; end if;
  -- 2. מצב הרשומה
  if not exists (select 1 from public.contributors where id = cid and source = 'openweb_import'
        and merged_into is null and coalesce(trusted,false) = false and coalesce(vip,false) = false
        and coalesce(locked,false) = false and coalesce(active,true) = true
        and (user_id is null or user_id = acct)) then
    raise exception 'GUARD: contributor state changed'; end if;
  -- 3. חמש ההודעות: בדיוק אלה, מאושרות, של החשבון, עדיין בלי תורם
  select count(*) into n from public.research_contributions
   where id = any(ids) and author_user_id = acct and status = 'approved' and origin = 'community_2029'
     and (author_contributor_id is null or author_contributor_id = cid);
  if n <> 5 then raise exception 'GUARD: expected 5 messages, found %', n; end if;

  select count(*) filter (where status='hidden'), count(*) filter (where status='approved')
    into before_hidden, before_approved from public.research_contributions where author_contributor_id = cid;

  -- 4. שיוך הרשומה (דילוג אם כבר נעשה, למשל בהתחברות הבאה דרך contributors_claim_legacy_by_email)
  update public.contributors set user_id = acct, updated_at = now() where id = cid and user_id is null;
  get diagnostics n = row_count;
  if n = 1 then
    insert into public.contributor_claim_events (contributor_id, user_id, method) values (cid, acct, claim_method);
  end if;

  -- 5. שיוך 5 ההודעות בלבד; סימן מטען רק אם כולן שויכו כאן (n=5), כלומר לא היו משויכות קודם בדרך אחרת
  select count(*) into u from public.research_contributions where id = any(ids) and author_contributor_id is null;
  update public.research_contributions set author_contributor_id = cid
   where id = any(ids) and author_contributor_id is null and status = 'approved';
  get diagnostics n = row_count;
  if n not in (0, 5) then raise exception 'GUARD: updated % messages', n; end if;
  if n = 5 and u = 5 then
    insert into public.contributor_claim_events (contributor_id, user_id, method) values (cid, acct, msg_method);
  end if;

  -- 6. אחרי: סטטוסים לא זזו, מוסתרות ללא שינוי, מאושרות + הודעות שנוספו
  if (select count(*) from public.research_contributions where id = any(ids) and status = 'approved') <> 5 then
    raise exception 'POST: status changed'; end if;
  if (select count(*) filter (where status='hidden') from public.research_contributions where author_contributor_id = cid) <> before_hidden then
    raise exception 'POST: hidden count changed'; end if;
  if (select count(*) filter (where status='approved') from public.research_contributions where author_contributor_id = cid) <> before_approved + n then
    raise exception 'POST: approved count mismatch'; end if;
end $$;
commit;
