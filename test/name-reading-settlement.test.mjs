import {test} from 'node:test';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {localPgBin,startLocalPg} from './helpers/els-matrix-reading-durable-jobs-local-pg.mjs';

const sql=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const pkg='docs/reviews/name-reading-20261204/settlement-337/';
const bin=localPgBin();
test('real PostgreSQL: the shared name gate, network ceiling, aborted and concurrent settlements, rollback', {skip:!bin},async()=>{
  const pg=startLocalPg(bin);
  try {
    const c=await pg.connect();
    await c.query(`
      create role anon;create role authenticated;create role service_role;
      create table public.ai_usage(day date,identity text,tier text,n int not null,updated_at timestamptz default now(),primary key(day,identity));
      create table public.site_flags(key text,enabled boolean,mode text,message text);
      insert into public.site_flags values ('lock_name_reading',false,'all','');
      create function public.fn_user_entitlement(text,text) returns jsonb language sql as $$select '{}'::jsonb$$;`);
    await c.query(sql('supabase/migrations/20260922194500_server_capability_execution_gate_v1.sql'));
    await c.query(sql(pkg+'apply.sql'));
    const once=async q=>{
      const a=await pg.connect();
      try {await a.query('set role service_role');return JSON.parse((await a.query('select public.'+q))[0][0]);}
      finally {a.close();}
    };
    const address="ip:203.0.113.1:n";
    async function hold(k) {
      const t=randomUUID();
      const guest=k.startsWith('v:');
      const g={p_identity:k,p_capability:"ai-analyze:name_lab",p_flag_key:"lock_name_reading",p_budget_tier:guest?"anon":"user",p_budget_limit_override:1};
      const other=guest?"'"+JSON.stringify({p_identity:address,p_budget_tier:"anon",p_budget_limit_override:3})+"'":"null";
      const gate=await once(`name_reading_hold_v1('${t}','${JSON.stringify(g)}',${other})`);
      return {gate,finish:(valid,keys=guest?[k,address]:[k])=>once(`name_reading_finish_v1('${t}','${gate.hold_day}',array['${keys.join("','")}'],${valid})`)};
    }
    const used=async k=>Number((await c.query(`select coalesce(sum(n),0) from public.ai_usage where identity='${k}'`))[0][0]);
    const k='u:fixture:n';
    for (const role of ['authenticated','anon']) for(const fn of ['hold','finish']) {
      assert.deepEqual(await c.query(`select has_function_privilege('${role}',oid,'execute') from pg_proc where proname='name_reading_${fn}_v1'`),[['f']]);
    }
    await c.query('update public.site_flags set enabled=true');
    assert.equal((await hold(k)).gate.allowed,false);
    assert.equal(await used(k),0);
    await c.query('update public.site_flags set enabled=false');
    const race=await Promise.all(Array.from({length:12},()=>hold(k)));
    const won=race.filter(r=>r.gate.allowed);
    assert.equal(won.length,1);
    assert.equal(await used(k),0);
    const settled=await Promise.all([won[0].finish(true),won[0].finish(true)]);
    assert.equal(settled.filter(r=>r.settled).length,1);
    assert.equal((await won[0].finish(false)).settled,false);
    assert.equal(await used(k),1);
    const guests=await Promise.all(Array.from({length:6},(_,i)=>hold('v:'+i+':n')));
    const active=guests.filter(r=>r.gate.allowed);
    assert.equal(active.length,3);
    assert.equal(await used(address),0);
    for(const a of active) assert.equal((await a.finish(false)).consumed,false);
    const guest=await hold('v:new:n');
    assert.equal((await guest.finish(true,['v:new:n','ip:wrong:n'])).settled,false);
    assert.equal(await used('v:new:n'),0);
    assert.equal((await guest.finish(true)).consumed,true);
    assert.equal(await used(address),1);
    const exp=await hold('v:abandoned:n');
    await assert.rejects(c.query(sql(pkg+'rollback.sql')),/in flight/);
    await c.query('rollback');
    await c.query("update public.ai_usage set name_holds=(select jsonb_object_agg(key,'2000-01-01T00:00:00Z'::text) from jsonb_each_text(name_holds))");
    assert.equal((await exp.finish(true)).settled,false);
    const retry=await hold('v:abandoned:n');
    assert.equal(retry.gate.allowed,true);
    assert.equal((await retry.finish(false)).settled,true);
    await c.query(sql(pkg+'rollback.sql'));
    assert.equal(await used(address),1);
    assert.equal(await used(k),1);
  } finally {pg.stop();}
});
