\set ON_ERROR_STOP on
begin;
set local sod337.operation = 'rollback';
set local sod337.batch = 'b';
\ir prepare.sql
\ir second.sql
\ir versions.sql
commit;
