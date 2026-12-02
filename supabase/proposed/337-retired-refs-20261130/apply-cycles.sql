\set ON_ERROR_STOP on
begin;
set local sod337.operation = 'apply';
set local sod337.batch = 'd';
\ir prepare.sql
\ir cycles.sql
\ir versions.sql
commit;
