-- Columns the feed readers use that the shared shape stand-in does not carry (throwaway database only).
alter table public.contributors add column display_name text, add column avatar_url text;
alter table public.research_contributions add column reactions jsonb not null default '{}'::jsonb, add column thread_bumped_at timestamptz;
