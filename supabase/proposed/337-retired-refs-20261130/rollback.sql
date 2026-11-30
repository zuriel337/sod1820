\set ON_ERROR_STOP on
begin;
set local sod337.operation = 'rollback';
set local sod337.batch = 'a';
\ir prepare.sql
\ir first.sql
\ir versions.sql
commit;
