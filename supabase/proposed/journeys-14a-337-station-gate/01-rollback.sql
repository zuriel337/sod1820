-- Rollback of the station-gate addendum (proposal, not applied). Runs AFTER the rollback of 01-journeys.sql, which calls it.
drop function if exists public.fn_research_path_public_gate_steps_v1(jsonb);
drop function if exists public.fn_research_path_station_gate_v1(jsonb);
drop function if exists public.fn_research_path_station_gate_one_v1(jsonb);
drop function if exists public.fn_research_path_station_gate_open_v1();
