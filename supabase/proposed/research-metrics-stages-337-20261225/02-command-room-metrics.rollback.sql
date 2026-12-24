-- Removes the one reader of 02-command-room-metrics.sql. Nothing existed under this name before.
drop function if exists public.admin_research_metrics_v1(integer);
