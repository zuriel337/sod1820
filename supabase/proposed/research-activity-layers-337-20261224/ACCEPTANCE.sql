-- Read-only acceptance after an approved apply of 01-readers. Runs inside a read-only transaction, changes nothing.
begin transaction read only;
select 'findings add up' as check, (s->>'findings_approved')::int+(s->>'findings_pending')::int=(s->>'research_public')::int as ok from (select public.discovery_center_stats_v1() s) x
union all select 'findings can be recounted', (s->>'findings_approved')::int = (select count(*) from public.research_objects o
    left join public.channel_updates cu on split_part(coalesce(o.source_ref,''),'#',1)='channel_updates:'||cu.id::text
    where o.privacy_scope='public' and o.status in ('approved','canonical') and coalesce(o.meta #>> '{ext,personal_scope,scope}','')<>'person_only'
      and (split_part(coalesce(o.source_ref,''),'#',1) not like 'channel_updates:%' or cu.id is not null)) from (select public.discovery_center_stats_v1() s) x
union all select 'producer server-only', not has_function_privilege('anon','public.fn_ti_activity_pulse2029(integer)','execute')
union all select 'public wrapper open', has_function_privilege('anon','public.research_pulse_2029(integer)','execute');
rollback;
-- Then, as a visitor (the pulse writes its own 60 second cache row, so it is not part of the read-only block):
--   select public.research_pulse_2029(168)->'agents';   -- three numbers; materials >= 0; findings >= verified
-- Save that full answer and run: node scripts/check-pulse-shape-before-sql-2029.mjs --live <file> <sql>
