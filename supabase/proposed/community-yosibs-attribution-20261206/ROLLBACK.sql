-- החזרה (באישור נפרד): מסיר רק את 5 ההודעות מהתורם ומנתק את החשבון — רק אם החשבון עדיין מחובר ללא שינוי מאז, ושום הודעה מאלה לא שונתה על ידי צוות.
begin;
do $$
declare
  acct constant uuid := '29576804-3723-4dee-96e6-df90d68df49f';
  cid  constant uuid := '62474110-6435-4c3d-90bd-c5db3461777f';
  ids  constant uuid[] := array[
    '36b18af7-74fd-4b2d-9a51-79b0f3aba928','fc3c3448-5eae-4c34-ae47-c667884a35af',
    '5645243a-d2aa-41d7-a515-14538ce622f5','af2c3c41-4344-4c49-b95a-5b6ba900655c',
    '5c9bcd14-7ecd-4e7e-abb7-a45744298af5']::uuid[];
  n int;
begin
  update public.research_contributions set author_contributor_id = null
   where id = any(ids) and author_contributor_id = cid and author_user_id = acct and status = 'approved';
  get diagnostics n = row_count;
  raise notice 'messages detached: %', n;
  if exists (select 1 from public.contributor_claim_events where contributor_id = cid and user_id = acct and method = 'staff_verified_email') then
    update public.contributors set user_id = null, updated_at = now() where id = cid and user_id = acct;
    insert into public.contributor_claim_events (contributor_id, user_id, method) values (cid, acct, 'staff_rollback');
  else
    raise notice 'claim was not made by this payload (login claim) - contributor link left as is';
  end if;
end $$;
commit;
