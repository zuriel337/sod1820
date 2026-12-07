-- C3c: cron job for notify-member-push (PROPOSED, NOT RUN). Separate approval; run only AFTER C1, C2, C3b and the edge deploy.
-- Same pattern as cron 102: pg_net + FB_ADMIN_KEY read from vault (never printed). Every minute, max 50 notifications per tick.
-- Rollback: select cron.unschedule('notify-member-push-auto');
select cron.schedule('notify-member-push-auto', '* * * * *', $job$
  select net.http_get(
    url := 'https://linswmnnkjxvweumprav.supabase.co/functions/v1/notify-member-push?max=50',
    headers := jsonb_build_object('x-fb-admin-key', (select decrypted_secret from vault.decrypted_secrets where name = 'FB_ADMIN_KEY' limit 1))
  );
$job$);
