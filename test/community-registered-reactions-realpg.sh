#!/usr/bin/env bash
# Exercise production-shaped RPC definitions with synthetic rows in an isolated PostgreSQL.
# This script uses a local postgres:17-alpine image and never connects to a shared database.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
proposal="$root/supabase/proposed/20261203190000_community_registered_replies_and_reactions_PROPOSAL.sql"
rollback="$root/supabase/proposed/20261203190000_community_registered_replies_and_reactions_ROLLBACK.sql"
outputs="$(mktemp -d)"
db="$(docker run --pull=never --rm -d --tmpfs /var/lib/postgresql/data:size=192m -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17-alpine)"
cleanup() { docker stop "$db" >/dev/null; rm -rf "$outputs"; }
trap cleanup EXIT
for ((try=0; try<30; try++)); do
  if docker exec "$db" pg_isready -q -U postgres -h 127.0.0.1 2>/dev/null; then break; fi
  sleep 1
done
sql() { docker exec -i "$db" psql -X -U postgres -h 127.0.0.1 -qAt -v ON_ERROR_STOP=1 "$@"; }
sql <<'SQL'
create schema auth;
create schema extensions;
create extension pgcrypto with schema extensions;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select jsonb_build_object('is_anonymous', current_setting('test.anonymous',true) = 'yes') $$;
create table public.community_net_key(singleton boolean primary key, key bytea);
insert into public.community_net_key values (true, extensions.gen_random_bytes(32));
create table public.research_contributions(id uuid primary key default gen_random_uuid(), author_user_id uuid,
 author_contributor_id uuid, author_name text, intent text, origin text, research_state text, status text, target_type text,
 target_id text, parent_id uuid, title text, body text, gematria_claim jsonb, image_url text, deleted_at timestamptz,
 thread_hidden_at timestamptz, last_activity_at timestamptz default now(), reactions jsonb);
create table public.contribution_events(user_id uuid, kind text, ref text, value numeric, source text, metadata jsonb);
create table public.users(id uuid primary key, display_name text, username text);
create table public.anon_contrib_log(ip text,created_at timestamptz default now());
create function public.community_net_ref_v1(text) returns text language sql stable as 'select $1';
create function public.community_trusted_client_ip_v1() returns text language sql stable as $$ select (current_setting('request.headers', true)::jsonb)->>'cf-connecting-ip' $$;
create function public.community_net_blocked_v1(text) returns boolean language sql stable as $$ select $1='203.0.113.9' $$;
create function public.community_write_scope_v1(p_origin text, p_parent uuid) returns boolean language sql stable as $$
  select coalesce(nullif(p_origin,''),'beit_midrash') in ('openweb','community_2029')
    or exists (select 1 from public.research_contributions where id=p_parent and origin in ('openweb','community_2029'))
$$;
create function public.rc_unique_contributor_for_user_v1(uuid) returns table(id uuid,trusted boolean) language sql stable as 'select null::uuid, false where false';
create function public.contribution_weight(text,boolean,boolean,boolean) returns numeric language sql stable as 'select 1::numeric';
insert into public.research_contributions(id,origin,status,reactions) values
('11111111-1111-4111-8111-111111111111','openweb','approved','{"likes":7,"dislikes":5,"community_dislikes":2,"community_likes":3}'),
('22222222-2222-4222-8222-222222222222','community_2029','approved','{}'),
('33333333-3333-4333-8333-333333333333','community_2029','hidden','{}'),
('44444444-4444-4444-8444-444444444444','beit_midrash','approved','{}');
update public.research_contributions set parent_id='33333333-3333-4333-8333-333333333333' where id='22222222-2222-4222-8222-222222222222';
SQL
sql < "$rollback"
sql < "$proposal"
same() { if [[ "$1" != "$2" ]]; then printf 'FAIL %s\nExpected %s\nGot %s\n' "$3" "$2" "$1"; exit 1; fi; printf 'PASS %s\n' "$3"; }
deny() { local output; if output=$(sql -c "$1" 2>&1); then printf 'Unexpected success %s\n' "$2"; exit 1; fi; case "$output" in *"$2"*) printf 'PASS %s\n' "$3";; *) printf 'FAIL %s: %s\n' "$3" "$output"; exit 1;; esac; }
msg=11111111-1111-4111-8111-111111111111
hidden_child=22222222-2222-4222-8222-222222222222
research=44444444-4444-4444-8444-444444444444
account=aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa
second=bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb
guest_headers="set request.headers = '{\"cf-connecting-ip\":\"203.0.113.2\"}';"
deny "select public.add_guest_community_message('x','$msg')" community_account_required 'old guest reply RPC fails'
deny "select public.add_contribution('תגובה','community_2029','x','home','community','$msg')" community_account_required 'guest chat reply fails'
deny "select public.add_contribution('תגובה','community_2029','x','post','5144')" community_account_required 'guest post comment into the same Community fails'
deny "select public.add_contribution('תגובה','beit_midrash','x','research','z','$msg')" community_account_required 'guest cannot change origin to reply to a Community message'
deny "set test.uid='$account'; set test.anonymous='yes'; select public.add_contribution('תגובה','community_2029','x','home','community','$msg')" community_account_required 'Supabase anonymous-session reply fails'
same "$(sql -c "set test.uid='$account'; select public.add_contribution('תגובה','community_2029','x','home','community','$msg') is not null")" t 'registered reply succeeds'
same "$(sql -c "$guest_headers select public.add_contribution('חידוש','beit_midrash','x','research','z') is not null")" t 'unrelated contribution stays reachable'
deny "select public.toggle_contribution_reaction('$msg','👎','community-repeatable-dislike')" community_account_required 'old accumulating guest-dislike route fails'
deny "set test.uid='$account'; set test.anonymous='yes'; select public.toggle_contribution_reaction('$msg','👎',null)" community_account_required 'Supabase anonymous-session dislike fails'
like="select public.toggle_contribution_reaction('$msg','👍','community-repeatable-like')->>'community_likes';"
same "$(sql -c "$guest_headers $like $like")" $'4\n5' 'two successive guest likes add two'
same "$(sql -c "set test.uid='$account'; $like $like")" $'6\n7' 'two successive registered likes add two'
deny "set request.headers = '{\"cf-connecting-ip\":\"203.0.113.9\"}'; $like" community_write_blocked 'existing blocked-network rule still applies to guest likes'
first="set test.uid='$account'; select public.toggle_contribution_reaction('$msg','👎',null)->>'community_dislikes'"
sql -c "update public.research_contributions set last_activity_at='2000-01-01' where id='$msg'"
sql -c "$first" > "$outputs/first.out" &
p1=$!
sql -c "$first" > "$outputs/second.out" &
p2=$!
wait "$p1"; wait "$p2"
same "$(cat "$outputs/first.out" "$outputs/second.out")" $'3\n3' 'two simultaneous sessions on same account produce one new dislike'
activity="$(sql -c "select last_activity_at from public.research_contributions where id='$msg'")"
[[ "$activity" != 2000-01-01* ]]
sql -c "$first" >/dev/null
same "$(sql -c "select last_activity_at from public.research_contributions where id='$msg'")" "$activity" 'only a recorded dislike updates the existing activity timestamp'
same "$(sql -c "set test.uid='$second'; select public.toggle_contribution_reaction('$msg','👎',null)->>'community_dislikes'")" 4 'another account can dislike the same message once'
same "$(sql -c "select (reactions->>'likes')||'/'||(reactions->>'dislikes')||'/'||(reactions->>'community_likes')||'/'||jsonb_array_length(reactions->'community_dislike_receipts') from public.research_contributions where id='$msg'")" 7/5/7/2 'old counts survive and two opaque receipts record the new votes'
same "$(sql -c "set test.uid='$account'; select public.toggle_contribution_reaction('$msg','👎',null) ? 'community_disliked_by_me'")" t 'only the write response acknowledges the caller dislike'
same "$(sql -c "select count(*) from public.research_contributions where reactions::text like '%$account%' or reactions::text like '%$second%' or reactions ? 'community_disliked_by_me'")" 0 'public data contains no voter account identifiers'
deny "set test.uid='$account'; select public.toggle_contribution_reaction('$hidden_child','👎',null)" 'not found' 'hidden ancestry denies a dislike'
deny "set test.uid='$account'; select public.toggle_contribution_reaction('$research','👎',null)" 'not found' 'outside-Community reactions do not gain a dislike'
if output=$(sql < "$proposal" 2>&1); then
  printf '%s\n' 'FAIL preflight accepted changed function definitions'
  exit 1
fi
[[ "$output" == *community_policy_preimage_changed* ]]
printf '%s\n' 'PASS preflight refuses changed live function definitions'
sql < "$rollback"
same "$(sql -c "select md5(pg_get_functiondef('public.toggle_contribution_reaction(uuid,text,text)'::regprocedure))")" 6f923224c27654b6d0a84ac3bd708e73 'rollback restores exact prior reaction logic'
