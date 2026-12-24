-- PROPOSAL. Rollback of 01-trace.sql: the exact previous function.
begin;
set local lock_timeout = '3s';
do $do$
declare
  sig constant regprocedure := 'public.gematria_method_trace(text,text)';
  def text := pg_get_functiondef(sig);
begin
  if md5(def) <> '7de4a24eecefb7023beb3277df021a9b' then raise exception 'trace-337: the applied function changed; stop and re-read'; end if;
  def := replace(def, $a$in ('אטבח','אטבח_רבנו_חנאל','איק בכר')$a$, $a$in ('אטבח','איק בכר')$a$);
  def := replace(def, $a$when 'אטבח' then 'fn_atbach_transform' when 'אטבח_רבנו_חנאל' then 'fn_atbach_rabenu_hananel_transform' else$a$,
                      $a$when 'אטבח' then 'fn_atbach_transform' else$a$);
  execute def;
  if md5(pg_get_functiondef(sig)) <> '86f655b1538a1b22dd127c57c9afb0fe' then raise exception 'trace-337: the previous function was not restored; stop'; end if;
end $do$;
commit;
