-- Minimal replica of the live shapes used by the budget functions (live columns read 18.12.2026). Local test only.
create role service_role nologin; create role anon nologin; create role authenticated nologin;
create table public.ai_usage (day date not null, identity text not null, tier text, n integer not null default 0, updated_at timestamptz default now(), name_holds jsonb not null default '{}'::jsonb, primary key (day, identity));
alter table public.ai_usage enable row level security;
create table public.api_pricing (id uuid default gen_random_uuid(), model text, usd_per_m_input numeric, usd_per_m_output numeric, usd_to_ils numeric, valid_from date, valid_until date);
insert into public.api_pricing(model,usd_per_m_input,usd_per_m_output,usd_to_ils,valid_from,valid_until) values
 ('claude-haiku-4-5',1,5,3.010,'2026-01-01',null),('claude-sonnet-5',3,15,3.010,'2026-09-01',null),('gemini-2.5-flash',0.3,2.5,3.010,'2026-01-01',null);
