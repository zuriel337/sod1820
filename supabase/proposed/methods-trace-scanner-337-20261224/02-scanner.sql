-- PROPOSAL. Not applied. Needs ZURIEL's exact approval of this file (CLAUDE.md §0.4).
-- Two administrator scanners compute Reverse Reduction one place off (A=9 … Z=2 instead of A=8 … Z=1). They get the registered formula.
-- The two bridges that rest on that error leave the approved list. Nothing is deleted: the rows, their notes and the review date stay.
-- «טוב = good» was marked human-verified on 2026-07-20, so withdrawing it is the owner's decision, not a technical clean-up.
begin;
set local lock_timeout = '3s';
do $do$
declare
  wrong constant text := '((26-(ascii(c)-97))%9)+1';
  fixed constant text := '((25-(ascii(c)-97))%9)+1';
  f record; def text;
begin
  if md5(pg_get_functiondef('public.fn_en_reverse_reduction(text)'::regprocedure)) <> 'b5afad7804c6b7f394e5747eb7e6338d'
     or public.fn_en_reverse_reduction('good') <> 13 or public.fn_en_reverse_reduction('promise') <> 40
  then raise exception 'scanner-337: the registered method changed; stop and re-read'; end if;
  for f in select * from (values
    ('public.direct_bridge_scan(jsonb)', '346ba2f90e6447779728d49b5935c5e5', '45c8c66cc0afd38de8785494bcbe2b24'),
    ('public.run_direct_scan(text,text,jsonb)', '2e0ac9dff32beba00f46b97525d243c4', 'd037d0ecde4386714f86548a2469b6e4')) v(sig, was, becomes)
  loop
    def := pg_get_functiondef(f.sig::regprocedure);
    if md5(def) <> f.was then raise exception 'scanner-337: % changed; stop and re-read', f.sig; end if;
    execute replace(def, wrong, fixed);
    if md5(pg_get_functiondef(f.sig::regprocedure)) <> f.becomes then raise exception 'scanner-337: % is not the reviewed function; stop', f.sig; end if;
  end loop;
end $do$;
do $do$
declare n int;
begin
  update public.language_links set status = 'rejected'
   where (id, hebrew, foreign_word, gematria_he) in (('5384cd04-c3b5-41fb-ab0b-b6252226369c'::uuid, 'טוב', 'good', 17), ('123494f4-4892-4cbc-bf5a-7095e6d76db8'::uuid, 'הבטחה', 'promise', 29))
     and method = 'Reverse Reduction' and status = 'approved';
  get diagnostics n = row_count;
  if n <> 2 then raise exception 'scanner-337: expected the two approved bridges, found %; stop', n; end if;
  update public.discoveries set status = 'rejected'
   where ref_table = 'language_links' and ref_id in ('5384cd04-c3b5-41fb-ab0b-b6252226369c', '123494f4-4892-4cbc-bf5a-7095e6d76db8') and status = 'active';
  get diagnostics n = row_count;
  if n <> 2 then raise exception 'scanner-337: expected their two discovery rows, found %; stop', n; end if;
  update public.nodes set is_active = false
   where type = 'language_bridge' and metadata ->> 'link_id' in ('5384cd04-c3b5-41fb-ab0b-b6252226369c', '123494f4-4892-4cbc-bf5a-7095e6d76db8') and is_active;
  get diagnostics n = row_count;
  if n <> 2 then raise exception 'scanner-337: expected their two bridge nodes, found %; stop', n; end if;
end $do$;
commit;
