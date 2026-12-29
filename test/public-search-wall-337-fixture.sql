-- The live shape of the search store on 26.12.2026 (policies and writer), with synthetic rows only.
create role anon; create role authenticated;
create table public.search_log(id bigserial primary key, term text, value integer, created_at timestamptz default now());
grant select, insert on public.search_log to anon, authenticated; grant usage on sequence search_log_id_seq to anon, authenticated;
alter table public.search_log enable row level security;
create policy "anon insert search" on public.search_log for insert to anon, authenticated with check (true);
create policy "anyone read search" on public.search_log for select to anon, authenticated using (true);
create policy ti_search_history_server_only on public.search_log as restrictive for select to anon, authenticated using (false);
create policy ti_search_no_new_raw on public.search_log as restrictive for insert to anon, authenticated with check (false);
create function public.rd_is_admin() returns boolean language sql stable as $$ select coalesce(current_setting('test.admin', true), '') = 'yes' $$;
create table public.gematria_words(id bigserial primary key, phrase text, ragil integer, is_published boolean, is_verified boolean, is_encrypted boolean);
insert into public.gematria_words(phrase, ragil, is_published, is_verified, is_encrypted) values ('משיח', 358, true, true, false), ('ביטוי מוסתר', 743, false, true, false), ('ביטוי מוצפן', 594, true, true, true), ('ביטוי שלא אומת', 1212, true, false, false);
create table public.tanach_verses(book text, chapter int, verse int, text text);
insert into public.tanach_verses values ('בראשית', 1, 1, 'בראשית ברא אלהים את השמים ואת הארץ');
