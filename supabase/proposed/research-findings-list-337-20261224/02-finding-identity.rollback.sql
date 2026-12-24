-- Rollback of 02-finding-identity.sql: drops only the three pure functions it created.
drop function if exists public.fn_finding_identity_v1(text);
drop function if exists public.fn_finding_terms_v1(text);
drop function if exists public.fn_finding_norm_v1(text);
