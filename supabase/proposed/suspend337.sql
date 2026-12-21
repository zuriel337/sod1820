-- Separate authorization only. Suspend both projections, never reopen UUID access.
begin;
drop function public.writer_rank_public_337(text),public.writer_rank_self_337() restrict;
commit;
