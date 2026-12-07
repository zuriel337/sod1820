-- Review after the measurement release (#1621). This proposal changes only
-- the existing ELS field allowlist and makes no change to the release window.
begin;
do $$
declare
  fn text := pg_get_functiondef('public.ingest_event(text,text,text,text,text,text,text,text,text,text,smallint,jsonb,jsonb,boolean)'::regprocedure);
  old_els constant text := '"els":{"events":["search","cross_search","ui_action","operation_started","operation_phase","operation_finished","cancel_requested"],"fields":{"kind":"token","scope":"token","skip":"int","mode":"token","region":"token","control":"token","control_index":"int","gesture":"token","operation":"token","operation_id":"token","phase":"token","outcome":"token","elapsed_ms":"int","count":"int"}}';
  new_els constant text := left(old_els, -2) || ',"reason":"token"}}';
begin
  if position(new_els in fn) > 0 then return; end if;
  if length(fn) - length(replace(fn, old_els, '')) <> length(old_els) then
    raise exception 'ELS measurement contract changed; review identity and allowlist before applying';
  end if;
  execute replace(fn, old_els, new_els);
end $$;
commit;
