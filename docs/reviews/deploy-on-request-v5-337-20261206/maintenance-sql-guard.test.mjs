import assert from 'node:assert/strict';
import { decide } from './maintenance-sql-guard.proposed.mjs';
const t = q => decide({ tool_name: 'mcp__Supabase__execute_sql', tool_input: { query: q } });
const ok = ['select public.refresh_traffic_daily(120)', ' SELECT public.refresh_traffic_daily( 7 ) ; ', 'select public.refresh_traffic_daily(1);'];
const no = ['select public.refresh_traffic_daily(0)', 'select public.refresh_traffic_daily(121)', 'select public.refresh_traffic_daily(-5)', 'select public.refresh_traffic_daily(120); drop table x',
  'select public.refresh_traffic_daily(120) union select 1', 'select refresh_traffic_daily(120)', 'select public.refresh_traffic_daily_range_v1(current_date-1,current_date)',
  'select public.refresh_traffic_daily(120)--', 'select public.refresh_traffic_daily(1200)', 'delete from posts', 'select public.refresh_traffic_daily(null)', 'select public.refresh_traffic_daily(1e2)'];
for (const q of ok) assert.equal(t(q)?.hookSpecificOutput.permissionDecision, 'allow', q);
for (const q of no) assert.equal(t(q), null, q);
assert.equal(decide({ tool_name: 'mcp__Supabase__apply_migration', tool_input: { query: 'select public.refresh_traffic_daily(5)' } }), null);
console.log('guard ok', ok.length, 'allowed,', no.length + 1, 'left to normal flow');
