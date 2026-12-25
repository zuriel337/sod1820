#!/usr/bin/env bash
# Throwaway local PostgreSQL 16 only: no live address, no credentials, no production data. The three functions under test are the exact live texts (taken from the rollback file, whose own
# md5 gate proves them); the helpers they call are the live texts too; tables are stand-ins with the live unique indexes. Run as root (it uses the postgres OS user): ./verify-realpg.sh
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); chmod 777 "$W"; BIN=/usr/lib/postgresql/16/bin; PORT=${PORT:-55442}
run() { su postgres -s /bin/bash -c "$*"; }
run "$BIN/initdb -D $W/db -A trust >/dev/null && $BIN/pg_ctl -D $W/db -o '-p $PORT -k $W' -l $W/log -w start >/dev/null"
trap 'run "$BIN/pg_ctl -D $W/db -m immediate stop >/dev/null" || true; rm -rf "$W"' EXIT
Q() { local f; f=$(mktemp "$W/q.XXXXXX"); if [ "$1" = "-c" ]; then printf '%s\n' "$2" > "$f"; else cat "$2" > "$f"; fi; chmod a+r "$f"
  run "$BIN/psql -X -q -t -A -h $W -p $PORT -d postgres -v ON_ERROR_STOP=1 -f $f" 2>&1; }
ok=0; bad=0
is() { if [ "$1" = "$2" ]; then ok=$((ok+1)); else bad=$((bad+1)); echo "FAIL: $3 (got '$1', want '$2')"; fi; }
has() { case "$1" in *"$2"*) is y y "$3";; *) is "$1" "$2" "$3";; esac; }
cat > $W/fixture.sql <<'S'
create role anon; create role authenticated; create role service_role; create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create table public.users(id uuid primary key, email text, role text, display_name text);
create table public.contributors(id uuid primary key default gen_random_uuid(), user_id uuid, display_name text, created_at timestamptz default now());
create table public.profiles(user_id uuid primary key, xp int default 0, credits int default 0, level int default 1);
create table public.credit_ledger(id bigserial primary key, user_id uuid, amount int, reason text);
create function public.grant_credits(p_user uuid, p_amount int, p_reason text, p_meta jsonb) returns void language plpgsql as $$ begin
 insert into profiles(user_id) values (p_user) on conflict do nothing; update profiles set credits=credits+p_amount, xp=xp+coalesce((p_meta->>'xp')::int,0) where user_id=p_user;
 insert into credit_ledger(user_id,amount,reason) values (p_user,p_amount,p_reason); end $$;
create table public.notification_prefs(user_id uuid, channels text[], topics text[], muted_until timestamptz);
create table public.wa_account_links(user_id uuid, phone text, verified_at timestamptz);
create table public.bot_outbox(done_key text primary key, bot text, chat_id text, reply text, payload jsonb);
create table public.posts(id bigint primary key, slug text, title text, wp_id bigint);
create table public.topic_cards(id uuid primary key default gen_random_uuid(), slug text, title text, node_id uuid, status text default 'approved');
create table public.insights(id uuid primary key default gen_random_uuid(), title text, body text, category text, origin text, is_active boolean, method_tags text[], convergence_score int, verified boolean, panel_data jsonb, tags text[], related_numbers int[], related_phrases text[]);
create table public.nodes(id uuid primary key default gen_random_uuid(), type text not null, label text not null, description text, metadata jsonb default '{}', is_active boolean default true, created_at timestamptz default now(), rule_id text, rule_version int default 1, identity_key text);
create unique index nodes_identity_canonical_uidx on public.nodes(type, coalesce(identity_key,label)) where type <> all (array['image','rule']);
create table public.edges(id uuid primary key default gen_random_uuid(), from_node uuid, to_node uuid, relation_type text, metadata jsonb default '{}', created_at timestamptz default now());
create unique index edges_identity_uidx on public.edges(from_node,to_node,relation_type,coalesce(metadata->>'period','')) where created_at >= '2026-08-30 09:00:00+00';
create table public.contribution_links(id uuid primary key default gen_random_uuid(), from_contribution_id uuid, target_type text, target_id text, relation_type text);
create table public.contribution_events(id uuid primary key default gen_random_uuid(), user_id uuid, kind text not null, ref text, value bigint, source text, metadata jsonb not null default '{}', created_at timestamptz not null default now());
create table public.user_notifications(id uuid primary key default gen_random_uuid(), user_id uuid, email text not null, kind text not null default 'general', title text not null, body text, link text, read_at timestamptz, created_at timestamptz not null default now(), source_topic text, source_ref text, channels_sent text[] not null default '{}', dedupe_key text);
create unique index uq_user_notifications_dedupe on public.user_notifications(dedupe_key) where dedupe_key is not null;
create table public.research_contributions(id uuid primary key default gen_random_uuid(), author_user_id uuid, author_contributor_id uuid, author_name text, intent text not null default 'תגובה', origin text not null default 'beit_midrash', research_state text not null default 'idea', status text not null default 'pending', target_type text, target_id text, parent_id uuid, title text, body text, gematria_claim jsonb, projected_insight_id uuid, reactions jsonb not null default '{}', created_at timestamptz not null default now(), updated_at timestamptz not null default now(), graph_node_id uuid, pinned_at timestamptz, last_activity_at timestamptz default now(), image_url text, is_featured boolean not null default false, convergence_slug text, is_answer boolean default false, reaction_boosts jsonb not null default '{}', media jsonb not null default '[]', edited_at timestamptz, deleted_at timestamptz, deleted_by uuid, thread_hidden_at timestamptz, thread_bumped_at timestamptz);
create function public.community_message_context(p uuid) returns table(id uuid, is_deleted boolean) language sql as $$ select p, false $$;
create function public.notify_topic(a text,b text,c text,d text,e text,f text,g uuid) returns void language sql as $$ select $$;
create view public.topic_cards_public as select * from public.topic_cards where status='approved';
S
cat > $W/helpers.sql <<'S'
CREATE OR REPLACE FUNCTION public.contribution_weight(p_intent text, p_verified boolean, p_promoted boolean, p_onsite boolean DEFAULT false)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select (case p_intent
    when 'חידוש' then 10 when 'צופן' then 8 when 'גימטריה' then 8 when 'השערה' then 6
    when 'תצפית' then 5 when 'מקור' then 5 when 'תיקון' then 4 when 'קשר' then 3
    when 'שאלה' then 2 else 1 end)
  + case when p_verified then 5 else 0 end
  + case when p_promoted then 5 else 0 end
  + case when p_onsite   then 3 else 0 end;   -- 🏆 עדיפות לכותב-האתר (רשום, לא-משודר)
$function$;
CREATE OR REPLACE FUNCTION public.rd_is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'admin');
$function$;
CREATE OR REPLACE FUNCTION public.get_or_create_entity_node(p_type text, p_label text, p_meta jsonb DEFAULT '{}'::jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v uuid;
  v_existing_key text;
  v_identity_key text;
  v_meta jsonb;
begin
  if p_label is null or p_label = '' then return null; end if;

  v_identity_key := nullif(p_meta->>'identity_key', '');
  v_meta := coalesce(p_meta, '{}'::jsonb) - 'identity_key';

  if v_identity_key is not null then
    select id into v from public.nodes where type = p_type and identity_key = v_identity_key limit 1;
  end if;

  if v is null then
    select id, identity_key into v, v_existing_key from public.nodes where type = p_type and label = p_label limit 1;
    if v is not null and v_identity_key is not null then
      if v_existing_key is null then
        update public.nodes set identity_key = v_identity_key where id = v;
      elsif v_existing_key <> v_identity_key then
        v := null;
      end if;
    end if;
  end if;

  if v is null then
    insert into public.nodes (type, label, is_active, metadata, identity_key)
    values (p_type, p_label, true, v_meta || jsonb_build_object('auto','research_contribution'), v_identity_key)
    returning id into v;
  end if;

  return v;
end;
$function$;
CREATE OR REPLACE FUNCTION public.upsert_edge(p_from uuid, p_to uuid, p_rel text, p_meta jsonb DEFAULT '{}'::jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if p_from is null or p_to is null or p_from = p_to then return; end if;
  if not exists (select 1 from public.edges where from_node = p_from and to_node = p_to and relation_type = p_rel) then
    insert into public.edges (from_node, to_node, relation_type, metadata) values (p_from, p_to, p_rel, coalesce(p_meta,'{}'::jsonb));
  end if;
end; $function$;
CREATE OR REPLACE FUNCTION public.award_contribution(p_user_id uuid, p_xp integer DEFAULT 10, p_credits integer DEFAULT 5)
 RETURNS TABLE(xp integer, credits integer, level integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_xp int; v_credits int; v_level int;
begin
  if p_user_id is null then
    return query select 0, 0, 1; return;
  end if;
  -- 🌳 עץ אחד: credits → grant_credits (credit_ledger + profiles.credits). profiles = מקור-אמת.
  if greatest(coalesce(p_credits,0),0) > 0 then
    perform public.grant_credits(
      p_user_id, greatest(p_credits,0), 'contribution',
      jsonb_build_object('xp', greatest(coalesce(p_xp,0),0))
    );
  else
    insert into public.profiles(user_id) values (p_user_id) on conflict (user_id) do nothing;
  end if;
  select p.xp, p.credits, p.level into v_xp, v_credits, v_level
    from public.profiles p where p.user_id = p_user_id;
  return query select coalesce(v_xp,0), coalesce(v_credits,0), coalesce(v_level,1);
end $function$;
CREATE OR REPLACE FUNCTION public.ce_award()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.user_id is not null then
    perform public.award_contribution(
      new.user_id,
      coalesce((new.metadata->>'xp')::int, 25),
      coalesce((new.metadata->>'credits')::int, 10)
    );
  end if;
  return new;
end $function$;
CREATE OR REPLACE FUNCTION public.rc_normalize_author_name()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_name text;
begin
  if NEW.author_user_id is not null then
    v_name := coalesce(
      nullif((select c.display_name from public.contributors c
              where c.user_id = NEW.author_user_id and coalesce(c.display_name,'') <> ''
              order by c.created_at limit 1), ''),
      nullif((select u.display_name from public.users u where u.id = NEW.author_user_id), ''),
      NEW.author_name
    );
    if v_name is not null and v_name <> '' then
      NEW.author_name := v_name;
    end if;
  end if;
  return NEW;
end $function$;
CREATE OR REPLACE FUNCTION public.fn_community_thread_bump_v1()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.parent_id is null or new.author_user_id is null
       or new.status is distinct from 'approved' or new.deleted_at is not null then
           return new;
             end if;
               with recursive up as (
                   select r.id, r.parent_id, 1 as d from public.research_contributions r where r.id = new.parent_id
                       union all
                           select r.id, r.parent_id, up.d + 1 from public.research_contributions r join up on r.id = up.parent_id where up.d < 12
                             )
                               update public.research_contributions t
                                    set thread_bumped_at = greatest(coalesce(t.thread_bumped_at, t.created_at), now())
                                       where t.id in (select id from up where parent_id is null);
                                         return new;
                                         end
                                         $function$;
CREATE OR REPLACE FUNCTION public.notify_on_contribution()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_parent public.research_contributions;
  v_parent_owner uuid;
  v_path uuid[]; v_visible boolean; v_root uuid; v_source text; v_link text;
begin

  if NEW.origin='community_2029' and NEW.parent_id is not null then
    if NEW.created_at < '2026-11-04 13:52:37.850713+00'::timestamptz then return NEW; end if;
    if coalesce(NEW.status,'') <> 'approved' or NEW.deleted_at is not null or NEW.thread_hidden_at is not null then return NEW; end if;
    if TG_OP='UPDATE' and OLD.status='approved' then return NEW; end if;
    select array_agg(c.id order by c.ordinality), bool_and(not c.is_deleted)
      into v_path,v_visible from public.community_message_context(NEW.id) with ordinality c;
    if not coalesce(v_visible,false) or coalesce(array_length(v_path,1),0)<2 then return NEW; end if;
    perform 1 from public.research_contributions r where r.id=any(v_path) order by r.id for share;
    select array_agg(c.id order by c.ordinality), bool_and(not c.is_deleted)
      into v_path,v_visible from public.community_message_context(NEW.id) with ordinality c;
    if not coalesce(v_visible,false) or coalesce(array_length(v_path,1),0)<2 then return NEW; end if;
    v_root:=v_path[1];
    v_source:='community:'||NEW.id::text;
    v_link:='/community/chat?thread='||v_root::text||'&reply='||NEW.id::text||'&path='||array_to_string(v_path,',');
    perform public.notify_topic('thread:'||v_root::text, 'תגובה חדשה בשרשור',
      coalesce(nullif(NEW.author_name,''),'חבר הקהילה')||' הוסיף תגובה לשרשור',
      v_link,'reply',v_source,NEW.author_user_id);
    select * into v_parent from public.research_contributions where id=NEW.parent_id;
    if found then
      v_parent_owner := coalesce(v_parent.author_user_id,
        (select c.user_id from public.contributors c where c.id = v_parent.author_contributor_id));
    else
      v_parent_owner := null;
    end if;
    if v_parent_owner is not null and v_parent_owner is distinct from NEW.author_user_id then
      insert into public.user_notifications
        (user_id,email,kind,title,body,link,source_topic,source_ref,channels_sent,dedupe_key)
      select u.id,lower(u.email),'reply','תגובה חדשה לתרומה שלך',
        coalesce(nullif(NEW.author_name,''),'חבר הקהילה')||' הגיב להודעה שלך',
        v_link,'thread:'||v_root::text,v_source,array['in_app'],u.id::text||'|reply|'||v_source
      from public.users u where u.id=v_parent_owner
        and not exists(select 1 from public.notification_prefs np where np.user_id=u.id and np.muted_until>now())
      on conflict(dedupe_key) where dedupe_key is not null do nothing;
    end if;
    return NEW;
  end if;
  if TG_OP <> 'INSERT' then return NEW; end if;
  if NEW.parent_id is not null and coalesce(NEW.status,'') not in ('hidden','rejected') and coalesce(current_setting('community.account_hold', true), '') <> '1' then
    select * into v_parent from public.research_contributions where id = NEW.parent_id;
    if found then
      v_parent_owner := coalesce(v_parent.author_user_id,
        (select c.user_id from public.contributors c where c.id = v_parent.author_contributor_id));
    else
      v_parent_owner := null;
    end if;
    if v_parent_owner is not null and v_parent_owner is distinct from NEW.author_user_id then
      insert into public.user_notifications (user_id, email, kind, title, body, link)
      select v_parent_owner, lower(u.email), 'reply',
             'תגובה חדשה לתרומה שלך 💬',
             format('%s הגיב: %s', coalesce(nullif(NEW.author_name,''),'חבר הקהילה'), left(coalesce(NEW.body,''),70)),
             case when NEW.origin = 'community_2029' then '/community/chat?message=' || NEW.id::text
                  else '/forum/' || v_parent.id::text end
      from public.users u where u.id = v_parent_owner;
    end if;
  end if;

  if NEW.parent_id is null and NEW.author_user_id is not null
     and coalesce(NEW.status,'') = 'approved'
     and coalesce(NEW.intent,'') <> 'תגובה'
     and coalesce(NEW.origin,'') <> 'broadcast' then
    insert into public.user_notifications (user_id, email, kind, title, body, link)
    select np.user_id, lower(u.email), 'writer_post',
           'כתב שאתה עוקב פרסם ✍️',
           format('%s פרסם: «%s»', coalesce(nullif(NEW.author_name,''),'כתב'),
                  coalesce(nullif(NEW.title,''), left(coalesce(NEW.body,''),50))),
           '/forum/' || NEW.id::text
    from public.notification_prefs np
    join public.users u on u.id = np.user_id
    where np.user_id is not null
      and np.user_id is distinct from NEW.author_user_id
      and ('author:' || NEW.author_name) = any(np.topics);
  end if;

  return NEW;
end $function$;
create trigger ce_award_after_insert after insert on public.contribution_events for each row execute function ce_award();
create trigger trg_community_thread_bump_v1 after insert or update of status on public.research_contributions for each row execute function fn_community_thread_bump_v1();
create trigger trg_rc_normalize_author before insert or update of author_user_id, author_name on public.research_contributions for each row execute function rc_normalize_author_name();
create trigger trg_rc_notify after insert or update of status on public.research_contributions for each row execute function notify_on_contribution();
revoke all on function public.get_or_create_entity_node(text,text,jsonb) from public; revoke all on function public.upsert_edge(uuid,uuid,text,jsonb) from public;
S
cat > $W/seed.sql <<'S'
insert into users values ('00000000-0000-4000-8000-00000000000a','admin@example.test','admin','מנהל'),('00000000-0000-4000-8000-0000000000b1','w1@example.test','user','חוקר אחד'),('00000000-0000-4000-8000-0000000000b2','w2@example.test','user','חוקרת שתיים');
insert into posts values (5130,'mivchan','המבחן האחרון',37056),(5137,'kadur','כדור הארץ מתפצל',37059),(5000,'old-no-wp','פוסט בלי מספר ישן',null),(5089,'sod-luz','סוד הלוז',37022);
insert into nodes(id,type,label,identity_key,metadata) values ('00000000-0000-4000-8000-0000000000c1','number','358',null,'{"value":358}'),('00000000-0000-4000-8000-0000000000c2','post','המבחן האחרון','wp:37056','{"post_id":5130}'),('00000000-0000-4000-8000-0000000000c3','convergence','358 — משיח','tc:x','{}'),('00000000-0000-4000-8000-0000000000c4','post','סוד הלוז',null,'{"post_id":5089}');
insert into topic_cards(slug,title,node_id) values ('358-mashiach','358 — משיח','00000000-0000-4000-8000-0000000000c3');
insert into research_contributions(id,origin,author_user_id,author_name,intent,target_type,target_id,body,gematria_claim,image_url) values
 ('00000000-0000-4000-8000-000000000001','community_2029','00000000-0000-4000-8000-0000000000b1','x','גימטריה','number','358','משיח = 358 כמו נחש','{"value":358,"claim":"משיח","method":"רגיל"}',null),
 ('00000000-0000-4000-8000-000000000002','community_2029','00000000-0000-4000-8000-0000000000b1','x','תגובה','post','5130','תודה רבה',null,null),
 ('00000000-0000-4000-8000-000000000003','community_2029','00000000-0000-4000-8000-0000000000b2','x','תצפית','topic','358-mashiach','ראיתי את זה גם בתהילים',null,null),
 ('00000000-0000-4000-8000-000000000004','community_2029','00000000-0000-4000-8000-0000000000b2','x','תגובה','post','5137','תודה רבה',null,null),
 ('00000000-0000-4000-8000-000000000005','community_2029','00000000-0000-4000-8000-0000000000b2','x','תגובה','number','358','להסתיר אותי',null,null),
 ('00000000-0000-4000-8000-000000000006','community_2029','00000000-0000-4000-8000-0000000000b1','x','חידוש','post','5000','חידוש בפוסט ישן',null,null),
 ('00000000-0000-4000-8000-000000000007','community_2029','00000000-0000-4000-8000-0000000000b1','x','חידוש','post','5089','חידוש על הלוז',null,null);
S
Q -f $W/fixture.sql >/dev/null; Q -f $W/helpers.sql >/dev/null
sed -e '/^DROP FUNCTION/d' "$HERE/01-approve-once.rollback.sql" > $W/live.sql; Q -f $W/live.sql >/dev/null   # the exact live texts, md5-checked by the file itself
Q -c "do \$\$ declare f text; begin foreach f in array array['public.approve_contribution(uuid,boolean,boolean)','public.moderate_contribution(uuid,text)','public.project_contribution_to_graph(uuid)'] loop
 execute format('revoke all on function %s from public', f); execute format('grant execute on function %s to authenticated', f); end loop; end \$\$;" >/dev/null
ACL0=$(Q -c "select string_agg(proname||proacl::text,' ' order by proname) from pg_proc where proname in ('approve_contribution','moderate_contribution','project_contribution_to_graph')")
Q -f $W/seed.sql >/dev/null
I=00000000-0000-4000-8000-00000000000; AD="select set_config('test.uid','${I}a',false) \\gset"
approve() { Q -c "$AD
select approve_contribution('$I$1',${2:-false},${3:-false})->>'already';" || true; }
moderate() { Q -c "$AD
select moderate_contribution('$I$1','$2');" || true; }
ev() { Q -c "select count(*) from contribution_events where ref='$I$1'"; }
nt() { Q -c "select count(*) from user_notifications where kind='contribution_approved'"; }
link() { Q -c "select link from user_notifications where dedupe_key='contribution_approved|$I$1'"; }
to() { Q -c "select t.type||':'||coalesce(t.identity_key,t.label)||':'||(e.metadata->>'space') from edges e join nodes t on t.id=e.to_node join research_contributions r on r.graph_node_id=e.from_node where r.id='$I$1'"; }
# --- today: the faults, on the live texts (rolled back)
r=$(Q -c "begin; $AD
select 1 from approve_contribution('${I}1',false,false); select 1 from approve_contribution('${I}1',false,false);
select 'E'||count(*) from contribution_events; select 'N'||count(*) from user_notifications; select 'C'||credits from profiles; rollback;"); has "$r" E2 'before: a repeat adds an event'; has "$r" N2 'before: a repeat adds a notification'; has "$r" C20 'before: a repeat pays twice'
is "$(Q -c 'select count(*) from contribution_events')" 0 'the before-run left nothing'
# --- apply
Q -f "$HERE/01-approve-once.sql" >/dev/null
r=$(Q -f "$HERE/01-approve-once.sql" || true); has "$r" 'is not the reviewed text' 'a second apply stops'
is "$(Q -c "select string_agg(proname||proacl::text,' ' order by proname) from pg_proc where proname in ('approve_contribution','moderate_contribution','project_contribution_to_graph')")" "$ACL0" 'permissions unchanged'
is "$(Q -c "select has_function_privilege('anon','contribution_place_node_v1(text,text)','execute') or has_function_privilege('authenticated','contribution_place_node_v1(text,text)','execute')")" f 'the helper is closed to visitors and members'
# --- only an administrator
r=$(Q -c "select approve_contribution('${I}1')" || true); has "$r" 'not authorized' 'a guest cannot approve'
r=$(Q -c "select set_config('test.uid','00000000-0000-4000-8000-0000000000b1',false); select approve_contribution('${I}1')" || true); has "$r" ERROR 'a member cannot approve'
# --- once
N0=$(Q -c "select count(*) from nodes")
is "$(approve 1)" false 'first approval'; is "$(approve 1)" true 'a repeat says already'; is "$(approve 1)" true 'a third too'
is "$(ev 1)" 1 'one event'; is "$(nt)" 1 'one notification'; is "$(Q -c "select credits||'/'||xp from profiles where user_id='00000000-0000-4000-8000-0000000000b1'")" 10/25 'points once'
is "$(Q -c "select count(*)-$N0 from nodes")" 1 'one new node: the contribution'; is "$(to 1)" 'number:358:core' 'number: the existing node'; is "$(link 1)" /number/358 'number: address'
is "$(Q -c "select count(*) from edges")" 1 'one edge after three approvals'; is "$(Q -c 'select count(*) from insights')" 0 'no copy of the contribution'
is "$(Q -c "select author_name||'|'||author_user_id||'|'||body from research_contributions where id='${I}1'")" "חוקר אחד|00000000-0000-4000-8000-0000000000b1|משיח = 358 כמו נחש" 'credit, writer and text kept'
is "$(Q -c "select user_id from user_notifications")" 00000000-0000-4000-8000-0000000000b1 'the notification goes to the writer'
# --- two approvals at the same moment
( Q -c "begin; $AD
select 1 from approve_contribution('${I}2',false,false); select pg_sleep(1.5); commit;" >/dev/null ) & sleep 0.5; is "$(approve 2)" true 'the second click waits and sees the first'; wait
is "$(ev 2)" 1 'same moment: one event'; is "$(nt)" 2 'same moment: one notification'
# --- places
is "$(to 2)" 'post:wp:37056:core' 'post: the existing node'; is "$(link 2)" /post/mivchan 'post: address'
is "$(approve 3)" false topic; is "$(to 3)" 'convergence:tc:x:core' 'topic: the existing node'; is "$(link 3)" /topic/358-mashiach 'topic: address'
is "$(approve 4)" false 'the same opening words are approved too'; is "$(to 4)" 'post:wp:37059:core' 'a post without a node gets its canonical identity'
is "$(approve 6)" false 'post without an old number'; is "$(to 6)" 'post:post:5000:core' 'its own identity'
is "$(approve 7)" false 'post with a keyless node'; is "$(to 7)" 'post:סוד הלוז:core' 'the keyless node is reused'
is "$(Q -c "select count(*) from nodes where type='post' and label ~ '^[0-9]+$'")" 0 'no node named after a number'; is "$(Q -c "select count(*) from nodes where type='topic'")" 0 'no node named after an address'
# --- hide: nothing deleted, out of the public tree, and approving again does not pay or notify again
moderate 5 hidden >/dev/null; is "$(Q -c "select status||'|'||body||'|'||author_name from research_contributions where id='${I}5'")" 'hidden|להסתיר אותי|חוקרת שתיים' 'hidden, not deleted'; is "$(ev 5)" 0 'hiding is silent'
moderate 1 hidden >/dev/null; is "$(to 1)" 'number:358:private' 'hidden after approval: private edge'; is "$(Q -c "select n.metadata->>'space' from nodes n join research_contributions r on r.graph_node_id=n.id where r.id='${I}1'")" private 'private node'
is "$(approve 1)" true 'approve again after hiding'; is "$(to 1)" 'number:358:core' 'public again'; is "$(ev 1)" 1 'still one event'
is "$(Q -c "select count(*) from user_notifications where dedupe_key='contribution_approved|${I}1'")" 1 'still one notification'
# --- the older path that also makes a finding: once as well, and never lost by a later approval
is "$(approve 7 false true)" true finding; is "$(approve 7 false true)" true 'finding again'; is "$(Q -c 'select count(*) from insights')" 1 'one finding'; approve 7 >/dev/null; is "$(Q -c "select projected_insight_id is not null from research_contributions where id='${I}7'")" t 'the link to the finding stays'
approve 7 true >/dev/null; approve 7 >/dev/null; is "$(Q -c "select research_state from research_contributions where id='${I}7'")" canonical 'a repeat does not lower the state'
# --- rollback: the exact earlier texts, rows stay
R0=$(Q -c "select count(*) from research_contributions"); Q -f "$HERE/01-approve-once.rollback.sql" >/dev/null
is "$(Q -c "select to_regprocedure('public.contribution_place_node_v1(text,text)') is null")" t 'helper removed'; is "$(Q -c "select count(*) from research_contributions")" "$R0" 'no row removed'
is "$(Q -c "select string_agg(proname||proacl::text,' ' order by proname) from pg_proc where proname in ('approve_contribution','moderate_contribution','project_contribution_to_graph')")" "$ACL0" 'permissions after rollback'
Q -f "$HERE/01-approve-once.sql" >/dev/null; is "$(approve 1)" true 'applies again after a rollback'
echo "passed $ok, failed $bad"; [ "$bad" = 0 ]
