-- Candidate, apply only upon release approval. The service gateway uses its existing JWT configuration.
-- Reuse the established half-hour pulse and its existing vault key. No new scheduler or subscription.
do $$
declare j record;
begin
 select jobid,command into strict j from cron.job where jobname='reply-email-auto';
 if strpos(j.command,'resume_approved')>0 then
   if strpos(j.command,'?channel=')>0 then return; end if;
   raise exception 'existing pulse is partially configured';
 end if;
 if strpos(j.command,'/notify-reply-email')=0 or strpos(j.command,'FB_ADMIN_KEY')=0 then raise exception 'pulse has changed'; end if;
 perform cron.alter_job(j.jobid,command:=rtrim(j.command,' ;')||$append$;
 with secrets as (select decrypted_secret k from vault.decrypted_secrets where name='FB_ADMIN_KEY' order by created_at desc limit 1)
 select net.http_post(url:='https://linswmnnkjxvweumprav.supabase.co/functions/v1/notify-reply-email?newsletter=1',
 headers:=jsonb_build_object('Content-Type','application/json','x-fb-admin-key',s.k),
 body:=jsonb_build_object('action','resume_approved','campaign_key',n.campaign),timeout_milliseconds:=115000)
 from public.newsletter_sends n cross join secrets s where n.email='~campaign-lock' and n.auto_payload is not null and nullif(s.k,'') is not null;
 with s as (select decrypted_secret k from vault.decrypted_secrets where name='FB_ADMIN_KEY' order by created_at desc limit 1)
 select net.http_post(url:='https://linswmnnkjxvweumprav.supabase.co/functions/v1/notify-reply-email?channel='||ch,
 headers:=jsonb_build_object('Content-Type','application/json','x-fb-admin-key',s.k),body:='{}'::jsonb,timeout_milliseconds:=100000)
 from s cross join unnest(array['whatsapp','push']) ch where nullif(s.k,'') is not null and public.personal_mail_active_since_337() is not null;
 $append$);
end $$;
