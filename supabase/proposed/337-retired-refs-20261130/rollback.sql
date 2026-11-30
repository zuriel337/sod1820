\set ON_ERROR_STOP on
begin;
set local sod337.operation = 'rollback';
\ir versions.sql
commit;
