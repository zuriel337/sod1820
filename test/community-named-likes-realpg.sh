#!/usr/bin/env bash
# Production-shaped reaction RPCs with synthetic accounts in an isolated local database.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
proposal="$root/supabase/proposed/20261204150000_community_named_likes_PROPOSAL.sql"
previous="$root/supabase/proposed/20261203190000_community_registered_replies_and_reactions_PROPOSAL.sql"
if [ -n "${PG_BIN:-}" ]; then
  # Same isolated real PostgreSQL as the other *-realpg gates (CI installs PG17 via PGDG): throwaway cluster on a unix socket only.
  TMP=$(mktemp -d); chmod 755 "$TMP"
  RUN=(); if [ "$(id -u)" = 0 ]; then RUN=(su "${PG_USER:-postgres}" -s /bin/bash -c); chown "${PG_USER:-postgres}" "$TMP"; fi
  as() { if [ ${#RUN[@]} -gt 0 ]; then "${RUN[@]}" "$1"; else bash -c "$1"; fi; }
  as "$PG_BIN/initdb -D $TMP/data -A trust -U postgres >/dev/null"
  as "$PG_BIN/pg_ctl -D $TMP/data -o '-k $TMP -p 54397 -c listen_addresses=' -l $TMP/log -w start >/dev/null"
  trap 'as "$PG_BIN/pg_ctl -D $TMP/data -m immediate stop >/dev/null" || true; rm -rf "$TMP"' EXIT
  sql() { "$PG_BIN/psql" -X -U postgres -h "$TMP" -p 54397 -qAt -v ON_ERROR_STOP=1 "$@"; }
else
  db="$(docker run --pull=never --rm -d --tmpfs /var/lib/postgresql/data:size=192m -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)"
  trap 'docker stop "$db" >/dev/null' EXIT
  for ((try=0; try<30; try++)); do
    if docker exec "$db" pg_isready -q -U postgres -h 127.0.0.1 2>/dev/null; then break; fi
    sleep 1
  done
  sql() { docker exec -i "$db" psql -X -U postgres -h 127.0.0.1 -qAt -v ON_ERROR_STOP=1 "$@"; }
fi
sql <<'SQL'
create role anon;
create role authenticated;
create schema auth;
create schema extensions;
create extension pgcrypto with schema extensions;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('is_anonymous', current_setting('test.anonymous',true) = 'yes') $$;
create table public.users (id uuid primary key, display_name text, email text);
create table public.research_contributions (
  id uuid primary key, parent_id uuid, origin text, status text, deleted_at timestamptz, thread_hidden_at timestamptz,
  last_activity_at timestamptz default now(), reactions jsonb
);
create table public.community_net_key (singleton boolean primary key, key bytea);
insert into public.community_net_key values (true, extensions.gen_random_bytes(32));
create function public.community_net_ref_v1(text) returns text language sql stable as 'select $1';
create function public.community_trusted_client_ip_v1() returns text language sql stable as 'select ''198.51.100.1''::text';
create function public.community_net_blocked_v1(text) returns boolean language sql stable as 'select false';
create function public.community_message_context(uuid) returns table(id uuid, is_deleted boolean, origin text)
language sql stable as $$
  with recursive up as (
    select r.* from public.research_contributions r where r.id=$1
    union all select p.* from up u join public.research_contributions p on p.id=u.parent_id
  ) select u.id, u.deleted_at is not null, u.origin from up u
    where not exists(select 1 from up where status <> 'approved' or thread_hidden_at is not null)
$$;
insert into public.users values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','שם ציבורי','private@example.invalid'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','login@example.invalid','login@example.invalid');
insert into public.research_contributions(id,parent_id,origin,status,thread_hidden_at,reactions) values
  ('11111111-1111-4111-8111-111111111111',null,'community_2029','approved',null,'{"likes":7,"community_likes":3,"👍":["v:old"]}'),
  ('22222222-2222-4222-8222-222222222222',null,'community_2029','approved',now(),'{}'),
  ('33333333-3333-4333-8333-333333333333','22222222-2222-4222-8222-222222222222','community_2029','approved',null,'{}'),
  ('44444444-4444-4444-8444-444444444444',null,'beit_midrash','approved',null,'{}');
SQL
sed -n '/^CREATE OR REPLACE FUNCTION public.toggle_contribution_reaction(/,$p' "$previous" | sed '/^commit;/d' | sql
sql < "$proposal"
same() {
  if [[ "$1" != "$2" ]]; then printf 'FAIL %s\nExpected %s\nGot %s\n' "$3" "$2" "$1"; exit 1; fi
  printf 'PASS %s\n' "$3"
}
deny() {
  local output
  if output=$(sql -c "$1" 2>&1); then printf 'Unexpected success %s\n' "$3"; exit 1; fi
  case "$output" in *"$2"*) printf 'PASS %s\n' "$3";; *) printf 'FAIL %s: %s\n' "$3" "$output"; exit 1;; esac
}
msg=11111111-1111-4111-8111-111111111111
hidden_child=33333333-3333-4333-8333-333333333333
research=44444444-4444-4444-8444-444444444444
account=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa
second=bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb
list="public.community_like_accounts_v1('$msg',0)"
on="select public.toggle_contribution_reaction('$msg','👍','community-registered-like:on')->>'community_likes';"
off="select public.toggle_contribution_reaction('$msg','👍','community-registered-like:off')->>'community_likes';"
as_account="set test.uid='$account';"

same "$(sql -c "set role anon; select ($list)->'names';")" '["אורח", "אורח", "אורח"]' 'historic guest likes are listed as guests, with no identity'
deny "set role anon; select * from public.community_named_likes" 'permission denied' 'receipt table is private'
deny "$on" community_account_required 'a named like needs an account'
deny "$as_account set test.anonymous='yes'; $on" community_account_required 'anonymous Auth session cannot submit a named like'
same "$(sql -c "set role anon; select public.toggle_contribution_reaction('$msg','👍','community-repeatable-like')->>'community_likes'")" 4 'a guest can still like'
same "$(sql -c "set role anon; select public.toggle_contribution_reaction('$msg','👍','community-repeatable-like')->>'community_likes'")" 5 'the same guest (another browser) can like again: no hard block'
same "$(sql -c "set test.uid='$account'; set test.anonymous='yes'; select public.toggle_contribution_reaction('$msg','👍','community-repeatable-like')->>'community_likes'")" 6 'an anonymous Auth session likes as a guest'
deny "$as_account select public.toggle_contribution_reaction('$msg','👍','community-repeatable-like')" community_account_required 'a signed-in member cannot like as a guest'
deny "set role anon; select public.toggle_contribution_reaction('$research','👍','community-repeatable-like')" 'not found' 'guest likes are limited to Community messages'
deny "set role anon; select public.toggle_contribution_reaction('$msg','👍','v-browser-1')" community_account_required 'generic thumbs-up with a visitor id is still refused'
deny "$as_account select public.toggle_contribution_reaction('$msg','👍',null)" community_account_required 'generic thumbs-up cannot bypass named mode'
deny "set role anon; select public.community_like_accounts_v1('$hidden_child',0)" 'not found' 'hidden ancestry cannot expose names'
deny "$as_account select public.toggle_contribution_reaction('$hidden_child','👍','community-registered-like:on')" 'not found' 'hidden ancestry rejects a like'
deny "$as_account select public.toggle_contribution_reaction('$research','👍','community-registered-like:on')" 'not found' 'other surfaces cannot use community named likes'

same "$(sql -c "$as_account $on $on")" $'7\n7' 'same account can retry without duplicating a like'
same "$(sql -c "$as_account select ($list)->>'liked_by_me';")" true 'list recognizes the current member'
same "$(sql -c "set role anon; select ($list)->>'liked_by_me';")" false 'guest does not inherit another account state'
same "$(sql -c "set test.uid='$second'; $on")" 8 'second account adds an independent like'
same "$(sql -c "set role anon; select ($list)->'names';")" '["חבר קהילה", "שם ציבורי", "אורח", "אורח", "אורח", "אורח", "אורח", "אורח"]' 'list returns display names and safe fallbacks, then every guest like as a guest'
same "$(sql -c "set role anon; select jsonb_object_keys($list) order by 1;")" $'liked_by_me\nnames\ntotal' 'no receipt or account identifiers escape'
same "$(sql -c "$as_account $off $off")" $'7\n7' 'removal is idempotent and preserves earlier counters'
same "$(sql -c "select (reactions->>'likes') || '/' || (reactions->>'community_likes') || '/' || jsonb_array_length(reactions->'👍') from public.research_contributions where id='$msg';")" 7/7/1 'historic counters and prior reactions survive'
same "$(sql -c "select reactions::text like '%$second%' from public.research_contributions where id='$msg'")" f 'accounts are not written into public reaction JSON'
deny "$as_account select public.community_like_accounts_v1('$msg',-1)" invalid_like_page 'paging is bounded on the server'
