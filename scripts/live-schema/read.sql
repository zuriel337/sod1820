-- Read only. The definitions of the public schema, never a row of content. Run the parts one by one (each answers with one JSON value) and keep the answers
-- outside the repository. A cron command is answered as a digest only, because it may hold a key.
-- PART functions  (run once for each range, for example p.proname < 'c', then >= 'c' and < 'g', then >= 'g')
select json_agg(json_build_object('n', p.proname, 'a', pg_get_function_identity_arguments(p.oid), 'd', pg_get_functiondef(p.oid), 'b', md5(p.prosrc), 'acl', p.proacl::text) order by p.proname, p.oid) j
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prokind in ('f', 'p') and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e') and p.proname < 'c';
-- PART schema
select json_build_object(
  'tables', (select json_agg(json_build_object('t', c.relname, 'rls', c.relrowsecurity, 'force', c.relforcerowsecurity, 'acl', c.relacl::text,
      'cols', (select json_agg(json_build_object('n', a.attname, 'ty', format_type(a.atttypid, a.atttypmod), 'nn', a.attnotnull, 'def', pg_get_expr(d.adbin, d.adrelid), 'gen', a.attgenerated, 'id', a.attidentity) order by a.attnum)
        from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped),
      'cons', (select json_agg(json_build_object('n', k.conname, 't', k.contype, 'd', pg_get_constraintdef(k.oid)) order by k.contype desc, k.conname) from pg_constraint k where k.conrelid = c.oid),
      'idx', (select json_agg(json_build_object('n', ic.relname, 'd', pg_get_indexdef(i.indexrelid), 'con', exists (select 1 from pg_constraint k where k.conindid = i.indexrelid and k.contype in ('p', 'u', 'x'))) order by ic.relname)
        from pg_index i join pg_class ic on ic.oid = i.indexrelid where i.indrelid = c.oid)) order by c.relname)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r', 'p') and not exists (select 1 from pg_depend d where d.objid = c.oid and d.deptype = 'e')),
  'views', (select json_agg(json_build_object('v', c.relname, 'kind', c.relkind, 'opts', c.reloptions::text, 'acl', c.relacl::text, 'd', pg_get_viewdef(c.oid), 'idx', (select json_agg(pg_get_indexdef(i.indexrelid)) from pg_index i where i.indrelid = c.oid)) order by c.oid)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('v', 'm')),
  'policies', (select json_agg(json_build_object('s', schemaname, 't', tablename, 'n', policyname, 'perm', permissive, 'roles', roles::text, 'cmd', cmd, 'q', qual, 'w', with_check) order by schemaname, tablename, policyname) from pg_policies where schemaname in ('public', 'storage')),
  'triggers', (select json_agg(json_build_object('t', c.relname, 's', n.nspname, 'n', t.tgname, 'd', pg_get_triggerdef(t.oid), 'on', t.tgenabled) order by c.relname, t.tgname)
    from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace where not t.tgisinternal and (n.nspname = 'public' or (n.nspname = 'auth' and pg_get_triggerdef(t.oid) like '%public.%'))),
  'sequences', (select json_agg(json_build_object('n', sequencename, 'start', start_value, 'inc', increment_by, 'ty', data_type::text)) from pg_sequences where schemaname = 'public'),
  'cron', (select json_agg(json_build_object('n', jobname, 's', schedule, 'c', md5(command), 'on', active) order by jobname) from cron.job)) j;
