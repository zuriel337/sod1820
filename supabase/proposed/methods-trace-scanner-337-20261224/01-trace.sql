-- PROPOSAL. Not applied. Needs ZURIEL's exact approval of this file (CLAUDE.md §0.4).
-- The letter-by-letter trace learns the Atbach of Rabenu Hananel: each letter is replaced by that method's own transform, as the two
-- existing substitution methods already are. No value changes. Safe before the Atbach switch: an inactive method still gets no trace.
begin;
set local lock_timeout = '3s';
do $do$
declare
  sig constant regprocedure := 'public.gematria_method_trace(text,text)';
  def text := pg_get_functiondef(sig);
begin
  if md5(def) <> '86f655b1538a1b22dd127c57c9afb0fe'
     or md5(pg_get_functiondef('public.fn_atbach_rabenu_hananel_transform(text)'::regprocedure)) <> '118c452cb97aa8f9ddc187753e3560ad'
  then raise exception 'trace-337: a function changed; stop and re-read'; end if;
  def := replace(def, $a$in ('אטבח','איק בכר')$a$, $a$in ('אטבח','אטבח_רבנו_חנאל','איק בכר')$a$);
  def := replace(def, $a$when 'אטבח' then 'fn_atbach_transform' else$a$,
                      $a$when 'אטבח' then 'fn_atbach_transform' when 'אטבח_רבנו_חנאל' then 'fn_atbach_rabenu_hananel_transform' else$a$);
  execute def;
  if md5(pg_get_functiondef(sig)) <> '7de4a24eecefb7023beb3277df021a9b' then raise exception 'trace-337: the result is not the reviewed function; stop'; end if;
end $do$;
commit;
