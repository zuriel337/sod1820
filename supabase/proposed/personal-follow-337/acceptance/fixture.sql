-- Isolated synthetic schema from historical C1 acceptance at 1e3e5e25. Never apply to a project.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon') $$;
grant usage on schema auth, public to anon, authenticated, service_role;
grant execute on function auth.uid(), auth.role() to anon, authenticated, service_role;
-- Supabase default privileges: everything created in public is open to the three API roles until REVOKEd
alter default privileges in schema public grant all on tables    to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

create table public.users (id uuid primary key, email text, role text default 'member', display_name text);
create table public.notification_prefs (id uuid primary key default gen_random_uuid(), user_id uuid references public.users(id) on delete cascade, visitor_id text, email text,
  topics text[] not null default '{}', channels text[] not null default '{}', updated_at timestamptz not null default now(), created_at timestamptz not null default now(),
  intensity text not null default 'normal', muted_until timestamptz);
create unique index notification_prefs_user_uidx on public.notification_prefs (user_id);
create unique index notification_prefs_visitor_uidx on public.notification_prefs (visitor_id);
create table public.user_notifications (id uuid primary key default gen_random_uuid(), user_id uuid references public.users(id) on delete cascade, email text not null,
  kind text not null default 'general', title text not null, body text, link text, read_at timestamptz, created_at timestamptz not null default now(),
  source_topic text, source_ref text, channels_sent text[] not null default '{}', dedupe_key text);
create index user_notifications_user_idx on public.user_notifications (user_id, created_at desc);
create table public.push_subscriptions (id uuid primary key default gen_random_uuid(), user_id uuid, visitor_id text, endpoint text not null unique, p256dh text not null, auth text not null,
  topics text[] not null default '{}', user_agent text, created_at timestamptz not null default now(), last_seen timestamptz not null default now());
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
create table public.wa_account_links (id bigserial primary key, user_id uuid not null, phone text not null unique, verified_at timestamptz not null default now(),
  created_at timestamptz not null default now(), credited_msgs int not null default 0, welcomed_at timestamptz);
create table public.subscribers (id bigserial primary key, email text not null, name text, source text not null default 'site', active boolean not null default true,
  created_at timestamptz not null default now(), acquisition jsonb, unsubscribed_at timestamptz, token text default replace(gen_random_uuid()::text, '-', ''),
  email_purposes text[] not null default array['general'], opening_updates_consented_at timestamptz, site_updates_consented_at timestamptz);
create unique index subscribers_email_uniq on public.subscribers (lower(email));
create table public.bot_outbox (done_key text primary key, bot text not null, chat_id text not null, reply text not null, msg_in text, attempts int not null default 0,
  status text not null default 'pending', first_at timestamptz not null default now(), last_at timestamptz not null default now(), sent_msg_id text, payload jsonb not null default '{}');

-- production grants and policies as read 2.12.2026
alter table public.notification_prefs enable row level security;
alter table public.user_notifications enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.wa_account_links enable row level security;
alter table public.bot_outbox enable row level security;
revoke all on public.users, public.notification_prefs, public.user_notifications, public.push_subscriptions, public.wa_account_links, public.bot_outbox from anon, authenticated;
grant select, insert, update, delete on public.notification_prefs, public.push_subscriptions to authenticated;
grant select on public.user_notifications, public.wa_account_links to authenticated;
create policy np_auth_select on public.notification_prefs for select to authenticated using (user_id = auth.uid());
create policy np_auth_insert on public.notification_prefs for insert to authenticated with check (user_id = auth.uid());
create policy np_auth_update on public.notification_prefs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy np_auth_delete on public.notification_prefs for delete to authenticated using (user_id = auth.uid());
create policy ps_auth_select on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
create policy ps_auth_insert on public.push_subscriptions for insert to authenticated with check (user_id = auth.uid());
create policy un_owner_read on public.user_notifications for select to authenticated using (user_id = auth.uid());
create policy wa_links_owner_read on public.wa_account_links for select using (auth.uid() = user_id);
-- test-fixtures/prod-originals-20261202.sql
-- Verbatim copies of four production functions, as returned by pg_get_functiondef on project linswmnnkjxvweumprav on 2.12.2026 (PostgreSQL 17.6).
-- Used ONLY by test-db-proposals-realpg.sh in a throwaway local PostgreSQL. The test asserts md5(pg_get_functiondef()) of each equals the production md5:
--   fn_user_notification_wa_project()                              935373b5ec737523b9e45b7930687046
--   push_subscription_upsert_v1(text,text,text,text[],text,text)   3ea7bc8be3266300e8f66b964f719b18
--   verify_wa_link_code(text,text)                                 2ca92dcc7aeef1d2b6fe99ca96fe8959
--   outbox_mark_system(text,text,text)                             45c3bcec90e9e2c6bdf184a539a3d62d
CREATE OR REPLACE FUNCTION public.fn_user_notification_wa_project()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_prefs public.notification_prefs%rowtype;
  v_phone text;
  v_text text;
begin
  if new.user_id is null then return new; end if;
  begin
    select * into v_prefs from public.notification_prefs where user_id = new.user_id;
    if not found then return new; end if;
    if not ('whatsapp' = any(coalesce(v_prefs.channels, '{}'::text[]))) then return new; end if;
    if v_prefs.muted_until is not null and v_prefs.muted_until > now() then return new; end if;
    -- event-specific preference gate: admin:* notifications need the matching admin:* topic opt-in
    if coalesce(new.source_topic, '') like 'admin:%'
       and not (new.source_topic = any(coalesce(v_prefs.topics, '{}'::text[]))) then
      return new;
    end if;
    select l.phone into v_phone from public.wa_account_links l
     where l.user_id = new.user_id and l.verified_at is not null and coalesce(l.phone, '') ~ '^[0-9]{8,15}$'
     order by l.verified_at desc limit 1;
    if v_phone is null then return new; end if;
    v_text := left(trim(both E' \n' from concat_ws(E'\n', nullif(trim(new.title), ''), nullif(trim(new.body), ''))), 600);
    if v_text = '' then return new; end if;
    insert into public.bot_outbox(done_key, bot, chat_id, reply, payload)
    values ('un-wa:' || new.id::text, 'system', v_phone || '@c.us', v_text,
            jsonb_build_object('notification_id', new.id))
    on conflict (done_key) do nothing;
  exception when others then
    null; -- delivery projection must never block the in-app notification insert
  end;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.push_subscription_upsert_v1(p_endpoint text, p_p256dh text, p_auth text, p_topics text[] DEFAULT NULL::text[], p_user_agent text DEFAULT NULL::text, p_visitor text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_endpoint text := btrim(coalesce(p_endpoint, ''));
  v_visitor text := nullif(lower(btrim(coalesce(p_visitor, ''))), '');
  v_topics text[] := coalesce(p_topics, '{}'::text[]);
begin
  if v_endpoint !~ '^https://' or length(v_endpoint) > 2048 then raise exception 'invalid endpoint'; end if;
  if length(coalesce(p_p256dh, '')) not between 1 and 512 or length(coalesce(p_auth, '')) not between 1 and 512 then
    raise exception 'invalid keys';
  end if;
  if v_visitor is not null and v_visitor !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'bad visitor identity';
  end if;
  if cardinality(v_topics) > 100 or exists (select 1 from unnest(v_topics) t where btrim(t) = '' or length(t) > 160) then
    raise exception 'invalid topics';
  end if;

  insert into public.push_subscriptions (endpoint, p256dh, auth, user_id, visitor_id, topics, user_agent, last_seen)
  values (v_endpoint, p_p256dh, p_auth, v_uid, case when v_uid is null then v_visitor end, v_topics,
          left(p_user_agent, 512), now())
  on conflict (endpoint) do update
    set p256dh = excluded.p256dh,
        auth = excluded.auth,
        user_id = excluded.user_id,
        visitor_id = excluded.visitor_id,
        topics = excluded.topics,
        user_agent = excluded.user_agent,
        last_seen = excluded.last_seen
    where public.push_subscriptions.user_id is null or public.push_subscriptions.user_id = v_uid;
end
$function$;

CREATE OR REPLACE FUNCTION public.verify_wa_link_code(p_phone text, p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_phone text;
  v_rec record;
begin
  if v_uid is null then return jsonb_build_object('ok',false,'error','auth_required'); end if;
  v_phone := public.wa_norm_phone(p_phone);
  select * into v_rec from public.wa_link_codes
    where user_id=v_uid and phone=v_phone and consumed_at is null
    order by created_at desc limit 1;
  if not found then return jsonb_build_object('ok',false,'error','no_code'); end if;
  if v_rec.expires_at < now() then return jsonb_build_object('ok',false,'error','expired'); end if;
  if v_rec.attempts >= 5 then return jsonb_build_object('ok',false,'error','too_many_attempts'); end if;
  if v_rec.code <> regexp_replace(coalesce(p_code,''),'[^0-9]','','g') then
    update public.wa_link_codes set attempts=attempts+1 where id=v_rec.id;
    return jsonb_build_object('ok',false,'error','wrong_code');
  end if;
  update public.wa_link_codes set consumed_at=now() where id=v_rec.id;
  insert into public.wa_account_links(user_id, phone) values (v_uid, v_phone)
    on conflict (phone) do update set user_id=excluded.user_id, verified_at=now();
  perform public.award_credits_once(v_uid, 100, 'wa_link', jsonb_build_object('phone', v_phone));
  return jsonb_build_object('ok',true,'linked',true,'phone',v_phone,
    'bonus', (select coalesce(sum(amount),0) from public.credit_ledger where user_id=v_uid and reason='wa_link'));
end $function$;

CREATE OR REPLACE FUNCTION public.outbox_mark_system(p_key text, p_outcome text, p_sent_msg_id text DEFAULT NULL::text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_row public.bot_outbox%rowtype;
  v_new text;
  v_nid uuid;
begin
  select * into v_row from public.bot_outbox
   where done_key = p_key and bot in ('system','link-code') and status = 'sending' for update;
  if not found then return 'ignored'; end if;
  if p_outcome = 'sent' then
    v_new := 'sent';
  elsif p_outcome = 'retry' then
    v_new := case when v_row.attempts >= 5 then 'failed' else 'pending' end;
  else
    v_new := 'failed';
  end if;
  update public.bot_outbox set status = v_new, last_at = now(),
         sent_msg_id = case when v_new = 'sent' then left(p_sent_msg_id, 200) else sent_msg_id end,
         -- OTP text is scrubbed on EVERY terminal state (sent/failed); pending (retry) keeps it for delivery
         reply = case when bot = 'link-code' and v_new = 'sent' then '[delivered]'
                      when bot = 'link-code' and v_new = 'failed' then '[failed]' else reply end,
         payload = case when bot = 'link-code' and v_new in ('sent','failed') then '{}'::jsonb else payload end
   where done_key = p_key;
  if v_new = 'sent' and v_row.bot = 'system' and v_row.done_key like 'un-wa:%'
     and (v_row.payload->>'notification_id') ~ '^[0-9a-fA-F-]{36}$' then
    begin
      v_nid := (v_row.payload->>'notification_id')::uuid;
      update public.user_notifications
         set channels_sent = array_append(coalesce(channels_sent, '{}'::text[]), 'whatsapp')
       where id = v_nid and not ('whatsapp' = any(coalesce(channels_sent, '{}'::text[])));
    exception when others then null; end;
  end if;
  return v_new;
end $function$;
