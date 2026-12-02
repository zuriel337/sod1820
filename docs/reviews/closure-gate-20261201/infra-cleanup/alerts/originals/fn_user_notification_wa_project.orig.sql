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
end $function$
