-- Per-transaction inputs. No persistent objects.
create temporary table ref_changes (
  family text primary key, v integer not null, origin_id uuid not null, digest text not null,
  ignore_created boolean not null, owner text not null, replacements jsonb not null,
  routing_clause text not null, followed_by_b boolean not null default false,
  seq integer generated always as identity
) on commit drop;
create temporary table ref_targets (
  family text primary key, id uuid not null, digest text not null, ignore_created boolean not null
) on commit drop;
set local timezone = 'UTC';
set local lock_timeout = '2s';
set local statement_timeout = '15s';

-- Compare application content across supersessions, ignoring only version identity and the guard's retirement stamp.
create or replace function pg_temp.ref_payload(n public.nodes) returns jsonb language sql immutable as $$
 select (to_jsonb(n)-array['id','rule_version','supersedes_version','is_active','created_at','metadata'])
        || jsonb_build_object('metadata',n.metadata-'rule_guard')
$$;
create or replace function pg_temp.ref_restored(start_id uuid, tip_id uuid, package text) returns boolean language plpgsql as $$
declare
  first_row public.nodes%rowtype;
  last_row public.nodes%rowtype;
  entry public.nodes%rowtype;
  previous public.nodes%rowtype;
  chain text[] := '{}';
  saved jsonb[] := '{}';
  step text;
  depth integer;
  restored jsonb;
  original_routing jsonb;
begin
  if start_id=tip_id then return true; end if;
  select * into strict first_row from public.nodes where id=start_id;
  select * into strict last_row from public.nodes where id=tip_id;
  if first_row.rule_id<>last_row.rule_id or first_row.rule_version>=last_row.rule_version then return false; end if;
  previous := first_row;
  for entry in select * from public.nodes where type='rule' and rule_id=first_row.rule_id
      and rule_version>first_row.rule_version and rule_version<=last_row.rule_version order by rule_version loop
    if entry.supersedes_version is distinct from previous.rule_version or entry.rule_version<>previous.rule_version+1 then return false; end if;
    depth := cardinality(chain);
    select b into step from unnest(array['b','c','d','e']) b where b>package
      and entry.id=md5('337-retired-refs-20261130/'||b||'/apply/'||entry.rule_id)::uuid;
    if found then
      if depth>0 and step<=chain[depth] then return false; end if;
      chain := array_append(chain,step);
      saved := array_append(saved,pg_temp.ref_payload(previous));
    else
      if depth=0 or entry.id<>md5('337-retired-refs-20261130/'||chain[depth]||'/rollback/'||entry.rule_id)::uuid then return false; end if;
      restored := pg_temp.ref_payload(entry);
      if chain[depth]='e' and entry.metadata#>>'{owner_routing,canonical_owner}' is distinct from previous.metadata#>>'{owner_routing,canonical_owner}' then
        -- The guard requires a fresh, linked Human Gate for a reverse owner change.
        if entry.metadata#>>'{owner_routing,resolution}' is distinct from 'SUPERSEDE_EXISTING'
           or nullif(entry.metadata#>>'{owner_routing,human_gate}','') is null then return false; end if;
        original_routing := saved[depth]#>'{metadata,owner_routing}';
        restored := jsonb_set(restored,'{metadata,owner_routing}',
          ((restored#>'{metadata,owner_routing}')-'resolution'-'human_gate') ||
          jsonb_strip_nulls(jsonb_build_object('resolution',original_routing->'resolution','human_gate',original_routing->'human_gate')));
      end if;
      if restored is distinct from saved[depth] then return false; end if;
      chain := chain[1:depth-1];
      saved := saved[1:depth-1];
    end if;
    previous := entry;
  end loop;
  return cardinality(chain)=0 and previous.id=tip_id;
end $$;
