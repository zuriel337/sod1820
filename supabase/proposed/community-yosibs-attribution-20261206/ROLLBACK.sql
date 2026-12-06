-- החזרה (באישור נפרד) · v2 מוקשחת, 6.12.2026.
-- פועלת אך ורק על מה שהמטען APPLY.sql עצמו שינה, לפי סימני המטען ב־contributor_claim_events:
--   • ניתוק 5 ההודעות: רק אם קיים סימן `staff_attrib_msgs:<md5 של 5 המזהים>` (ההחלה שייכה אותן כאן; לא היו משויכות קודם בדרך אחרת),
--     ורק לכל הודעה שעדיין משויכת לתורם, של החשבון, ובסטטוס `approved` (הודעה שצוות שינה סטטוס שלה לא נוגעים בה). לא נוגעת בשום הודעה אחרת, גם לא בעתידיות.
--   • ניתוק החשבון מהתורם: רק אם קיים סימן `staff_verified_email:YOSIBS_337_20261206` (השיוך נעשה כאן ולא בהתחברות או בדרך אחרת),
--     והחשבון עדיין מחובר, ואין לתורם שום הודעה משויכת מעבר ל־5 (אחרת ניתוק היה מנתק הודעות עתידיות או הודעות שהשיוך אליהן נוצר בדרך אחרת — מדלגים ומדווחים).
-- לא נוגעת ב־status, בתוכן, בפרטיות, בהודעות המוסתרות, ברשומה 87eadf2d-… או בתגובות 2015.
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
  n int; others int;
begin
  if exists (select 1 from public.contributor_claim_events where contributor_id = cid and user_id = acct and method = msg_method) then
    update public.research_contributions set author_contributor_id = null
     where id = any(ids) and author_contributor_id = cid and author_user_id = acct and status = 'approved';
    get diagnostics n = row_count;
    raise notice 'messages detached: % of 5 (a message whose status changed or whose attribution changed is left as is)', n;
  else
    raise notice 'messages: no payload marker (attribution was not made by this payload) - left as is';
  end if;

  if exists (select 1 from public.contributor_claim_events where contributor_id = cid and user_id = acct and method = claim_method) then
    select count(*) into others from public.research_contributions where author_contributor_id = cid and author_user_id = acct and id <> all(ids);
    -- הודעות של החשבון שמשויכות לתורם מעבר ל־5 (עתידיות, או שויכו בדרך אחרת): ניתוק החשבון היה מנתק אותן
    if others > 0 then
      raise notice 'contributor link kept: % other message(s) of this account are attributed to the contributor (future or other route)', others;
    elsif exists (select 1 from public.research_contributions where id = any(ids) and author_contributor_id = cid) then
      raise notice 'contributor link kept: some of the 5 messages remain attributed (status or attribution changed after apply)';
    else
      update public.contributors set user_id = null, updated_at = now() where id = cid and user_id = acct;
      get diagnostics n = row_count;
      if n = 1 then
        insert into public.contributor_claim_events (contributor_id, user_id, method) values (cid, acct, 'staff_rollback:YOSIBS_337_20261206');
      end if;
      raise notice 'contributor unlinked: %', n;
    end if;
  else
    raise notice 'contributor link: not made by this payload (login claim or other route) - left as is';
  end if;
end $$;
commit;
