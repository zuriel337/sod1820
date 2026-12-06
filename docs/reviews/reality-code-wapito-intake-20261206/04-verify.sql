-- READ-ONLY acceptance queries (run after steps 4–5).
-- V1: public community rows only for the designated channel; research marker closed (expect 0)
select count(*) as bad from public.channel_updates where ext_msg_id like 'wapito:%' and ((channel <> 'reality-code' and status <> 'private') or (channel = 'reality-code' and status <> 'live') or group_source_intake_public);
-- V1b: research intake stays closed for this source (expect one row: intake_mode = off)
select channel, intake_mode from public.channel_ingest_sources where provider = 'wapito';
-- V2: no duplicate external ids (expect 0 rows)
select ext_msg_id, count(*) from public.channel_updates where ext_msg_id like 'wapito:%' group by 1 having count(*) > 1;
-- V3: ingested volume and date range (source dates, not ingest dates)
select count(*) as rows, min(created_at) as oldest, max(created_at) as newest from public.channel_updates where ext_msg_id like 'wapito:%';
-- V4: no media, no contributor guess, auto source (expect 0)
select count(*) from public.channel_updates where ext_msg_id like 'wapito:%' and (image_url is not null or contributor_id is not null or source <> 'auto');
-- V5: the pre-existing reality-code rows are untouched (expect live 9)
select status, source, count(*) from public.channel_updates where channel = 'reality-code' and ext_msg_id not like 'wapito:%' group by 1,2;
-- V6: source state and cooldown
select channel, enabled, poll_every_min, last_run_at from public.channel_ingest_sources where provider = 'wapito';
-- V7: Green sources unchanged (compare last_run_at/poll_every_min with the pre-change snapshot)
select channel, enabled, poll_every_min, last_run_at from public.channel_ingest_sources where provider = 'green' order by channel;
