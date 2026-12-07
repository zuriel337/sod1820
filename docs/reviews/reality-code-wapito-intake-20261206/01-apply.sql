-- CANDIDATE — NOT APPLIED. Requires ZURIEL's exact approval (CLAUDE.md §0.4: DB/SQL/migrations).
-- Scope: extend the existing channel_ingest_sources registry with a provider column and register
-- ONE Wapito newsletter source, disabled. No new table, no cron change, no Green source touched.
begin;

alter table public.channel_ingest_sources
  add column if not exists provider text not null default 'green';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'channel_ingest_sources_provider_check') then
    alter table public.channel_ingest_sources
      add constraint channel_ingest_sources_provider_check check (provider in ('green','wapito'));
  end if;
end $$;

-- Source row: disabled until the read-only probe has been reviewed (step 4 of the approval list).
-- intake_mode='off' keeps wa-channel-research-intake away from these rows (it skips off-sources),
-- so nothing is promoted to the research tree. Community display is separate: the Edge code writes status='live' for this owner-designated public channel. poll_every_min=180 = every three hours.
insert into public.channel_ingest_sources
  (channel, chat_id, provider, enabled, poll_every_min, priority, intake_mode, admin_only, display_name)
values
  ('reality-code', '120363404452607314@newsletter', 'wapito', false, 180, 50, 'off', false, 'קוד המציאות')
on conflict (channel) do nothing;

-- Post-condition (must be exactly one row, disabled, wapito, off):
select channel, provider, enabled, poll_every_min, intake_mode from public.channel_ingest_sources where channel = 'reality-code';
commit;
