-- Restores the two functions to the reviewed bodies (md5 0d6fb209… and 6bd429be…). Idempotent; stops if a live body is neither the proposed nor the original.
BEGIN;
do $cipher$
declare
  g text := pg_get_functiondef('public.rc_place_contribution_guard_v2()'::regprocedure);
  p text := pg_get_functiondef('public.community_place_public_v2(text,text)'::regprocedure);
  f text := pg_get_functiondef('public.community_feed_page(integer,integer,text)'::regprocedure);
  g2 text; p2 text; f2 text;
begin
  if position('CIPHER_PLACE_337' in g) = 0 and position('CIPHER_PLACE_337' in p) = 0 and position($q$'journey', 'els'$q$ in f) = 0 then raise notice 'CIPHER_PLACE_337 not applied; nothing to roll back'; return; end if;
  g2 := replace(g, $a$'book', 'journey', 'els') then return NEW;$a$, $b$'book', 'journey') then return NEW;$b$);
  g2 := replace(g2, $a$  if NEW.target_type = 'els' and NEW.intent <> 'תגובה' then raise exception 'place_kind_not_allowed'; end if;  -- CIPHER_PLACE_337
$a$, '');
  p2 := regexp_replace(p, E'    when ''els'' then exists \\(select 1 from public\\.els_records e [^\\n]*-- CIPHER_PLACE_337\\n', '');
  f2 := replace(f, $a$'book', 'journey', 'els'$a$, $b$'book', 'journey'$b$);
  if md5(f2) <> 'c0d5fc0564aee2f00ad6e7dc46462160' then raise exception 'CIPHER_PLACE_337 rollback: feed is not the reviewed original; nothing changed'; end if;
  if md5(g2) <> '0d6fb20904fc3a51903b61f256f73307' or md5(p2) <> '6bd429bebcb24d25134533271bf3ce54' then
    raise exception 'CIPHER_PLACE_337 rollback: result is not the reviewed original; nothing changed';
  end if;
  execute g2; execute p2; execute f2;
end
$cipher$;
COMMIT;
