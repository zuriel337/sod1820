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
create table public.users (id uuid primary key, display_name text, email text, avatar_url text);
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
insert into public.users(id,display_name,email) values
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
v2="$root/supabase/proposed/20261210120000_community_like_accounts_v2_avatars_PROPOSAL.sql"
# the md5 guard targets the live body; locally the body comes from the earlier proposal, so run the same file with only the guard removed
sed "/^do \\\$\\\$/,/^end \\\$\\\$;/d" "$v2" | sql
msg=11111111-1111-4111-8111-111111111111
sql <<SQL
insert into public.users values
 ('c0000000-0000-4000-8000-000000000001','ללא תמונה','x@example.invalid',null),
 ('c0000000-0000-4000-8000-000000000002','עם תמונה א','y@example.invalid','https://lh3.googleusercontent.com/a/abc=s96-c'),
 ('c0000000-0000-4000-8000-000000000003','תמונה לא בטוחה','z@example.invalid','javascript:alert(1)'),
 ('c0000000-0000-4000-8000-000000000004','עם תמונה ב','w@example.invalid','https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/avatars/b.png'),
 ('c0000000-0000-4000-8000-000000000005','https בלי רשימה','q@example.invalid','https://www.europosters.eu/x.jpg');
update public.research_contributions set reactions = jsonb_set(reactions,'{community_likes}','8') where id='$msg';
insert into public.community_named_likes(contribution_id,user_id,created_at) values
 ('$msg','c0000000-0000-4000-8000-000000000001',now()-interval '1 min'),
 ('$msg','c0000000-0000-4000-8000-000000000002',now()-interval '3 min'),
 ('$msg','c0000000-0000-4000-8000-000000000003',now()-interval '2 min'),
 ('$msg','c0000000-0000-4000-8000-000000000004',now()-interval '4 min'),
 ('$msg','c0000000-0000-4000-8000-000000000005',now()-interval '5 min');
SQL
out=$(sql -c "select public.community_like_accounts_v1('$msg',0)::text")
node -e '
const r=JSON.parse(process.argv[1]);const a=r.accounts;
const fail=m=>{console.log("FAIL "+m+" "+JSON.stringify(r));process.exit(1)};
if(a.length!==r.names.length||a.some((x,i)=>x.name!==r.names[i]))fail("accounts aligned with names");
const firstGuest=a.findIndex(x=>x.name==="אורח");
if(firstGuest<0)fail("guests listed");
if(a.slice(firstGuest).some(x=>x.name!=="אורח"||x.avatar_url!==null))fail("guests last, no picture, no identity");
const named=a.slice(0,firstGuest);
if(!named.slice(0,2).every(x=>x.avatar_url))fail("members with a picture first");
if(named.slice(0,2).map(x=>x.name).join()!=="עם תמונה א,עם תמונה ב")fail("newest first inside the group");
if(named.some(x=>x.avatar_url&&!x.avatar_url.startsWith("https://")))fail("only https");
if(named.find(x=>x.name==="תמונה לא בטוחה").avatar_url!==null)fail("unsafe url dropped");
if(named.find(x=>x.name==="https בלי רשימה").avatar_url!==null)fail("https alone is not enough: host not on the allow-list");
if(Object.keys(a[0]).sort().join()!=="avatar_url,name")fail("nothing else exposed");
console.log("PASS v2 order, https-only, guests anonymous and last");
' "$out"

# one batch read: totals match the list, first four named likers, picture first, guests never in the avatars, unknown/hidden ids absent
hidden=33333333-3333-4333-8333-333333333333
batch=$(sql -c "select public.community_like_summaries_v1(array['$msg','$hidden','00000000-0000-4000-8000-000000000000']::uuid[])::text")
node -e '
const b=JSON.parse(process.argv[1]),m=b[process.argv[2]];
const fail=x=>{console.log("FAIL "+x+" "+JSON.stringify(b));process.exit(1)};
if(Object.keys(b).length!==1||!m)fail("only the visible message is answered");
if(m.total!==8)fail("total = named + guests");
if(m.accounts.length!==4)fail("four avatars");
if(m.accounts.some(x=>x.name==="אורח"))fail("no guest in the avatars");
if(!m.accounts[0].avatar_url||!m.accounts[1].avatar_url||m.accounts[2].avatar_url)fail("pictures first");
if(m.liked_by_me!==false)fail("not mine");
console.log("PASS batch summary: one read, picture first, guests only in the total");
' "$batch" "$msg"
over=$(sql -c "select public.community_like_summaries_v1(array(select gen_random_uuid() from generate_series(1,41)))" 2>&1 || true)
if [[ "$over" == *invalid_like_ids* ]]; then echo "PASS batch is bounded to 40"; else echo "FAIL bound"; exit 1; fi
