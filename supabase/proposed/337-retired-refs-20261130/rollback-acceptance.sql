\set ON_ERROR_STOP on
begin;
set local sod337.operation = 'rollback';
set local sod337.batch = 'e';
\ir prepare.sql
\ir acceptance.sql
\ir versions.sql
\ir codex.sql
commit;
