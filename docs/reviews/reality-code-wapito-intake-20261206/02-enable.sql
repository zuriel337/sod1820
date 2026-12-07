-- CANDIDATE — NOT APPLIED. Separate approval, only after the probe (step 3) was reviewed and the
-- Edge Function was deployed. Single-row, reversible.
update public.channel_ingest_sources set enabled = true, last_run_at = null
 where channel = 'reality-code' and provider = 'wapito' and chat_id = '120363404452607314@newsletter';
