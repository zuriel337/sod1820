-- Activity timestamps on the existing owners. Historic edits/approvals without
-- evidence stay unknown. No change to publication, ownership or RLS.
alter table public.els_records add column content_updated_at timestamptz;
alter table public.research_contributions add column els_approved_at timestamptz;

create function public.track_els_content_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.content_updated_at := null;
  elsif row(new.title, new.description, new.search_term, new.scope, new.skip_distance, new.direction,
            new.corpus_id, new.start_index, new.positions->'findings')
        is distinct from
        row(old.title, old.description, old.search_term, old.scope, old.skip_distance, old.direction,
            old.corpus_id, old.start_index, old.positions->'findings') then
    new.content_updated_at := statement_timestamp();
  else
    new.content_updated_at := old.content_updated_at;
  end if;
  return new;
end;
$$;

create trigger trg_els_track_content_update
before insert or update on public.els_records
for each row execute function public.track_els_content_update();

create function public.track_els_contribution_approval() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.target_type is distinct from 'els' or new.status is distinct from 'approved' then
    new.els_approved_at := null;
  elsif tg_op = 'INSERT' then
    new.els_approved_at := statement_timestamp();
  elsif old.status is distinct from 'approved' then
    new.els_approved_at := statement_timestamp();
  elsif row(new.target_type, new.target_id) is distinct from row(old.target_type, old.target_id) then
    new.els_approved_at := null;
  else
    new.els_approved_at := old.els_approved_at;
  end if;
  return new;
end;
$$;

create trigger trg_els_track_contribution_approval
before insert or update on public.research_contributions
for each row execute function public.track_els_contribution_approval();

revoke execute on function public.track_els_content_update() from public;
revoke execute on function public.track_els_contribution_approval() from public;

create index els_latest_approved_contribution_idx on public.research_contributions
  (target_id, (coalesce(els_approved_at, created_at)) desc, id desc)
  where target_type = 'els' and status = 'approved' and parent_id is null
    and deleted_at is null and thread_hidden_at is null and intent is distinct from 'תגובה';

create view public.els_public_cipher_activity_v1 with (security_invoker = true) as
select e.id, e.slug, e.title, e.search_term, e.scope, e.skip_distance, e.direction,
  e.start_index, e.corpus_id, e.image_url, e.author_name, e.source, e.created_at, e.status,
  e.visibility, e.primary_number, e.positions->>'shapeUrl' as saved_shape,
  e.positions->'quality'->'stars' as quality_stars, e.positions->'quality'->'score' as quality_score,
  e.positions->'quality'->'rarity' as quality_rarity, e.positions->'quality'->'rarityCapped' as quality_capped,
  greatest(e.created_at, e.content_updated_at, contribution.activity_at) as activity_at,
  case
    when contribution.activity_at >= greatest(e.created_at, e.content_updated_at) then 'contribution'
    when e.content_updated_at >= e.created_at then 'updated'
    else 'added'
  end as activity_kind,
  contribution.created_at as contributed_at,
  contribution.els_approved_at as contribution_approved_at
from public.els_records e
left join lateral (
  select r.created_at, r.els_approved_at, coalesce(r.els_approved_at, r.created_at) as activity_at
  from public.research_contributions r
  where r.target_type = 'els' and r.status = 'approved'
    and r.target_id in (e.id::text, e.slug)
    and (r.target_id = e.id::text or r.target_id !~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$')
    and r.parent_id is null and r.deleted_at is null and r.thread_hidden_at is null
    and r.intent is distinct from 'תגובה'
  order by coalesce(r.els_approved_at, r.created_at) desc, r.id desc
  limit 1
) as contribution on true
where e.status = 'published' and e.visibility = 'public' and e.home_hidden is not true;

grant select on public.els_public_cipher_activity_v1 to anon, authenticated;
