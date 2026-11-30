-- Per-transaction inputs. No persistent objects.
create temporary table ref_changes (
  family text primary key, v integer not null, origin_id uuid not null, digest text not null,
  ignore_created boolean not null, owner text not null, replacements jsonb not null,
  routing_clause text not null, followed_by_b boolean not null,
  seq integer generated always as identity
) on commit drop;
create temporary table ref_targets (
  family text primary key, id uuid not null, digest text not null, ignore_created boolean not null
) on commit drop;
set local timezone = 'UTC';
set local lock_timeout = '2s';
set local statement_timeout = '15s';
