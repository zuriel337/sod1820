CREATE OR REPLACE FUNCTION public.notify_admin(p_text text, p_image_url text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  r record; sent jsonb := '[]'::jsonb; v_queued int := 0;
  v_payload jsonb := case when coalesce(p_image_url,'') <> '' then jsonb_build_object('image_url', p_image_url) else '{}'::jsonb end;
begin
  for r in select channel, target from public.admin_notify where enabled and coalesce(target,'') <> '' loop
    begin
      if r.channel = 'whatsapp' then
        insert into public.bot_outbox(done_key, bot, chat_id, reply, payload)
        values ('na:' || gen_random_uuid()::text, 'system', r.target, p_text, v_payload);
        v_queued := v_queued + 1;
        sent := sent || jsonb_build_object('channel','whatsapp','target',r.target,'ok',true,'queued',true,'sent',false);
      elsif r.channel = 'email' then
        sent := sent || jsonb_build_object('channel','email','target',r.target,'ok',false,'note','no_generic_email_edge_yet');
      else
        sent := sent || jsonb_build_object('channel',r.channel,'ok',false,'note','unknown_channel');
      end if;
    exception when others then
      sent := sent || jsonb_build_object('channel',r.channel,'ok',false,'error','enqueue_failed');
    end;
  end loop;
  return jsonb_build_object('sent', sent, 'queued', v_queued, 'provider_sent', false, 'preview', left(p_text, 80));
end; $function$
