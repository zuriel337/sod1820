-- PROPOSAL. Rollback of 02-scanner.sql: the exact previous functions and the previous state of the same rows.
begin;
set local lock_timeout = '3s';
do $do$
declare
  wrong constant text := '((26-(ascii(c)-97))%9)+1';
  fixed constant text := '((25-(ascii(c)-97))%9)+1';
  ids constant text[] := array['5384cd04-c3b5-41fb-ab0b-b6252226369c', '123494f4-4892-4cbc-bf5a-7095e6d76db8'];
  f record; def text; a int; b int; c int;
begin
  for f in select * from (values
    ('public.direct_bridge_scan(jsonb)', '45c8c66cc0afd38de8785494bcbe2b24', '346ba2f90e6447779728d49b5935c5e5'),
    ('public.run_direct_scan(text,text,jsonb)', 'd037d0ecde4386714f86548a2469b6e4', '2e0ac9dff32beba00f46b97525d243c4')) v(sig, was, becomes)
  loop
    def := pg_get_functiondef(f.sig::regprocedure);
    if md5(def) <> f.was then raise exception 'scanner-337: % changed; stop and re-read', f.sig; end if;
    execute replace(def, fixed, wrong);
    if md5(pg_get_functiondef(f.sig::regprocedure)) <> f.becomes then raise exception 'scanner-337: % was not restored; stop', f.sig; end if;
  end loop;
  update public.language_links set status = 'approved' where id::text = any(ids) and status = 'rejected';
  get diagnostics a = row_count;
  update public.discoveries set status = 'active' where ref_table = 'language_links' and ref_id = any(ids) and status = 'rejected';
  get diagnostics b = row_count;
  update public.nodes set is_active = true where type = 'language_bridge' and metadata ->> 'link_id' = any(ids) and not is_active;
  get diagnostics c = row_count;
  if a <> 2 or b <> 2 or c <> 2 then raise exception 'scanner-337: the withdrawn rows changed (% % %); stop', a, b, c; end if;
end $do$;
commit;
