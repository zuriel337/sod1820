-- Use only on the isolated test copy: psql -v decision_bundle="$(cat private-decisions.json)" -f this-file.sql.
-- Intentionally rolls back. The approval bundle remains the user's record of what to hide.
\set ON_ERROR_STOP on
begin;
create temporary table els337_withholding_input on commit drop as
select :'decision_bundle'::jsonb as value;

create temporary table els337_withholding on commit drop as
select e.id, e.expected
from els337_withholding_input i
cross join lateral jsonb_to_recordset(i.value->'decisions') as e(id uuid, decision text, expected jsonb)
where e.decision = 'hidden';
alter table els337_withholding add primary key (id);

do $validate$
begin
  if not exists(select 1 from els337_withholding_input where value->>'version'='1')
    or not exists(select 1 from els337_withholding) then
    raise exception 'חסרות החלטות הסתרה תקינות';
  end if;
  perform r.id from public.els_records r join els337_withholding d using(id) order by r.id for update of r;
  if exists(
    select 1 from els337_withholding d left join public.els_records r using(id)
    where r.id is null
      or coalesce(d.expected ?& array['status','visibility','self_published','has_owner'],false) is not true
      or d.expected->>'status' is distinct from r.status
      or d.expected->>'visibility' is distinct from r.visibility
      or (d.expected->>'self_published')::boolean is distinct from r.self_published
      or (d.expected->>'has_owner')::boolean is distinct from (r.owner_user_id is not null)
      or (d.expected->>'owner_user_id')::uuid is distinct from r.owner_user_id
  ) then raise exception 'הרשומה, המעמד או הבעלות השתנו'; end if;
end
$validate$;

create temporary table els337_before_withholding on commit drop as
select r.id, to_jsonb(r) - array['status','self_published'] as unchanged
from public.els_records r join els337_withholding d using(id);

-- Both existing public routes require one of these two publication grants.
-- Keep the row, visibility field, identity, matrix, linked metadata and owner.
update public.els_records r set status='hidden', self_published=false
from els337_withholding d
where d.id=r.id and r.visibility='public' and (r.status='published' or r.self_published);
do $assert$
begin
  if exists(
    select 1 from els337_before_withholding d join public.els_records r using(id)
    where (r.visibility='public' and (r.status='published' or r.self_published))
       or (to_jsonb(r) - array['status','self_published']) is distinct from d.unchanged
  ) then raise exception 'עדיין יש חשיפה ציבורית או שדה נוסף השתנה'; end if;
end
$assert$;
select count(*) as proposed_withholdings from els337_before_withholding;
rollback;
