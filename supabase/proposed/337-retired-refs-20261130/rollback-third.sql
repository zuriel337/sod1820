\set ON_ERROR_STOP on
begin;
set local sod337.operation = 'rollback';
set local sod337.batch = 'c';
\ir prepare.sql
\ir third.sql
\ir versions.sql
commit;
