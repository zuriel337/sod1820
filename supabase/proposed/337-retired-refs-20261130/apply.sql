\set ON_ERROR_STOP on
begin;
set local sod337.operation = 'apply';
\ir versions.sql
commit;
