-- Removes the two command-room functions. Decisions already made stay, with their receipts.
begin;
drop function if exists public.admin_material_bulk_v1(text, uuid[], jsonb, text);
drop function if exists public.admin_material_queue_v1(jsonb, integer, text);
commit;
