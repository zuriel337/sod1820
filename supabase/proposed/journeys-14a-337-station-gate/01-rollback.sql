-- Rollback of the station-gate addendum (proposal, not applied). Restore the three edits in 01-journeys.sql from its own file.
drop function if exists public.fn_research_path_public_gate_steps_v1(jsonb);
drop function if exists public.fn_research_path_station_gate_v1(jsonb);
drop function if exists public.fn_research_path_station_gate_one_v1(jsonb);
drop function if exists public.fn_research_path_station_gate_open_v1();
