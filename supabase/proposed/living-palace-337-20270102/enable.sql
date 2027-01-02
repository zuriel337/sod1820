-- The separate opening step, after apply.sql, after the protected terms were loaded into
-- public.live_participation_blocked_terms outside the repository, and after the screens that ask for consent are live.
-- Without at least one protected term the stream stays closed whatever this says.
update public.live_participation_config set enabled = true where id;
