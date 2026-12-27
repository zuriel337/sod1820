-- the two tables the live ownership check of an edit reads (empty here: an account that wrote the message is its own author)
create table public.persons (person_id uuid primary key default gen_random_uuid(), account_user_id uuid);
create table public.identity_edges (person_id uuid, kind text, legacy_id text, confidence integer, meta jsonb);
