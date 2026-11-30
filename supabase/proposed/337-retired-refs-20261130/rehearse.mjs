// Native PostgreSQL 17 standalone backend in a fresh private directory. No network listener.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseLawsSnapshot, compareLawsSnapshots } from '../../../scripts/lib/g1LawsSnapshotRules.mjs';
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const bin=resolve(process.argv[2]), fixture=JSON.parse(readFileSync(process.argv[3], 'utf8'));
const work=mkdtempSync(join(tmpdir(),'sod337-pg-'));
const env={PATH:process.env.PATH, HOME:work, LC_ALL:'C', TZ:'UTC'};
function run(name,args,input) {
  const r=spawnSync(join(bin,name),args,{cwd:work,env,input,encoding:'utf8',maxBuffer:16*1024*1024});
  if(r.error) throw r.error;
  if(r.status!==0) throw Error(name+' failed: '+r.stderr.split('STATEMENT:')[0].slice(-1800));
  return r.stdout.trim();
}
function backend(sql) {
  return run('postgres',['--single','-j','-D','data','-c','exit_on_error=on','postgres'],sql+'\n');
}
const db={exec:async sql=>backend('do $run$ begin execute convert_from(decode(\''+
  Buffer.from(sql).toString('hex')+"','hex'),'UTF8'); end $run$;")};
async function query(sql) {
  const out=backend("select encode(convert_to(coalesce(json_agg(t),'[]')::text,'UTF8'),'hex') as hex_result from ("+
    sql.trim().replace(/;$/,'')+") t;");
  return JSON.parse(Buffer.from(out.match(/hex_result = "([a-f0-9]+)"/)[1],'hex').toString('utf8'));
}
async function transaction(op) {
  const entry=read(op+'.sql');
  assert.ok(entry.includes('\\set ON_ERROR_STOP on') && entry.includes('\\ir versions.sql'));
  const sql=entry.replace('\\set ON_ERROR_STOP on','').replace('\\ir versions.sql',()=>read('versions.sql'));
  // -j treats semicolon + two newlines as an input delimiter even inside a dollar-quoted function.
  // Whitespace-only lines prevent premature submission of the DO block.
  return backend(sql.replace(/;\n\n/g,';\n \n'));
}
const apply=()=>transaction('apply'), undo=()=>transaction('rollback');
const snapshot = () => query(read('../../../scripts/sql/g1_laws_snapshot.sql'));
const active = () => query("select rule_id, to_jsonb(n) as body from public.nodes n where type='rule' and is_active order by rule_id");
const history = () => query('select to_jsonb(n) as body from public.nodes n order by id');
const activeView = () => query('select "מזהה_חוק" as family, "תלוי_ב" as deps from public.rules_active order by 1');
const histRefCount = () => query(`select "תלוי_בחוק" as dep,count(*)::int as n from public.rules_dependency_tree
  where "תלוי_בחוק" in ('unified_graph_law','gematria_methods_catalog') group by 1 order by 1`);
const graph='reality_graph_law', catalog='gematria_methods_catalog', oldGraph='unified_graph_law';
const expected = new Map([
  ['cross_vs_convergence_criteria',oldGraph], ['gematria_auto_registry_law',oldGraph],
  ['research_object_identity_invariant_law',oldGraph], ['truth_axes_foundation_law',oldGraph],
  ['engine_governance_registry_authority_law',catalog]
]);
function cyclePairs(rows) {
  const edges=new Map(rows.map(r=>[r.family,r.deps ?? []]));
  function reach(a) {
    const q=[...(edges.get(a) ?? [])], seen=new Set();
    while(q.length) {const x=q.pop(); if(seen.has(x)) continue; seen.add(x); q.push(...(edges.get(x) ?? []));}
    return seen;
  }
  const reachability=new Map([...edges.keys()].map(a=>[a,reach(a)]));
  return [...edges.keys()].flatMap(a=>[...reachability.get(a)].filter(b=>reachability.get(b)?.has(a))
    .map(b=>a+'|'+b)).sort();
}
function unchangedPayload(row) {
  const {id, rule_version, supersedes_version, created_at, is_active, depends_on, ...fields}=row;
  return fields;
}
async function refused(fn, pattern) {
  const before=await history();
  await assert.rejects(fn,pattern);
  // The backend exits on the error. Disconnect rolls back the failed transaction.
  assert.deepEqual(await history(),before);
}
try {
  assert.ok(run('postgres',['-V']).includes('(PostgreSQL) 17.'));
  run('initdb',['-D','data','-U','fixture','--no-locale','-E','UTF8','-A','trust']);
  // Same column types/order and rule indexes as public.nodes; includes only contract inputs.
  await db.exec(`create table public.nodes (
    id uuid primary key,type text not null,label text not null,description text,metadata jsonb,is_active boolean,
    created_at timestamptz,rule_id text,rule_version int,depends_on text[],supersedes_version int,weight smallint,
    hebrew_date text,axis_theme text,gallery_id uuid,identity_key text);
    create unique index rule_v on public.nodes(rule_id,rule_version) where type='rule' and rule_id is not null;
    create unique index active_rule on public.nodes(rule_id) where type='rule' and is_active and rule_id is not null;
    create table public.project_codex (slug text primary key);
    create table public.work_log (id uuid primary key,topic text,what_we_did text);`);
  const jsonLiteral=value=>"convert_from(decode('"+Buffer.from(JSON.stringify(value)).toString('hex')+"','hex'),'UTF8')::jsonb";
  await db.exec('insert into public.nodes select * from jsonb_populate_recordset(null::public.nodes,'+jsonLiteral(fixture.rows)+')');
  await db.exec('insert into public.project_codex select jsonb_array_elements_text('+jsonLiteral(fixture.codex)+')');
  await db.exec(fixture.guard);
  for(const t of fixture.triggers) await db.exec(t);
  for(const v of ['rules_active','rules_dependency_tree']) await db.exec('create view public.'+v+' as '+fixture.views[v]);
  console.log((await query('select version() as version'))[0].version);
  const base=await active(), oldHistory=await history(), v0=await activeView(), hist=await histRefCount();
  const snap0=await snapshot(), cycles=cyclePairs(v0);
  assert.equal(v0.filter(r=>r.deps?.includes(oldGraph)).length,4);
  assert.equal(v0.filter(r=>r.deps?.includes(catalog)).length,1);
  await refused(undo,/rollback requires exact applied/);
  // Alter the last manifest row. Earlier transitions must also roll back.
  await db.exec("update public.nodes set depends_on=depends_on||array['test_drift'] where is_active and rule_id='truth_axes_foundation_law'");
  await refused(apply,/source or owner drift/);
  await db.exec("update public.nodes set depends_on=array_remove(depends_on,'test_drift') where is_active and rule_id='truth_axes_foundation_law'");
  // Create the reverse dependency in the isolated fixture. The pinned owner guard must refuse.
  await db.exec("update public.nodes set depends_on=array['cross_vs_convergence_criteria'] where is_active and rule_id='reality_graph_law'");
  await refused(apply,/target owner or version drift/);
  await db.exec("update public.nodes set depends_on=null where is_active and rule_id='reality_graph_law'");
  await db.exec("delete from public.project_codex where slug='gematria_engine'");
  await refused(apply,/codex entry .* does not exist/);
  await db.exec("insert into public.project_codex values ('gematria_engine')");
  await apply();
  const after=await active(), v1=await activeView(), snap1=await snapshot();
  assert.equal(after.length,base.length);
  assert.deepEqual(cyclePairs(v1),cycles);
  // Rehearse the remaining routing choices in memory only. Held rows must keep their old edges.
  const remaining=JSON.parse(read('remaining.json'));
  assert.equal(remaining.length,13);
  assert.equal(new Set(remaining.map(r=>r.source+'|'+r.from)).size,13);
  const preview=structuredClone(v1);
  const changedByStage={};
  for(const r of remaining) {
    const source=preview.find(v=>v.family===r.source);
    const contract=after.find(v=>v.rule_id===r.source).body;
    assert.equal(contract.metadata.owner_routing.canonical_owner,r.owner);
    assert.equal(source.deps.filter(d=>d===r.from).length,1);
    assert.ok(!preview.some(v=>v.family===r.from));
    for(const target of [...r.context,...(r.to?[r.to]:[])])
      assert.ok(preview.some(v=>v.family===target),'unresolved reference '+target);
    if(r.stage===4) continue;
    source.deps=source.deps.flatMap(d=>d!==r.from?[d]:r.to?[r.to]:[]);
    assert.equal(new Set(source.deps).size,source.deps.length);
    assert.deepEqual(cyclePairs(preview),cycles);
    changedByStage[r.stage]=(changedByStage[r.stage]??0)+1;
  }
  assert.deepEqual(changedByStage,{1:3,2:3,3:5});
  assert.equal(v1.filter(r=>r.deps?.some(d=>d===oldGraph||d===catalog)).length,0);
  assert.deepEqual(await histRefCount(),hist);
  for(let i=0;i<base.length;i++){
    const a=base[i].body,b=after[i].body,old=expected.get(a.rule_id);
    if(!old){assert.deepEqual(a,b);continue;}
    assert.ok(b.description.startsWith(a.description+'\n\n'));
    assert.equal(b.description.slice(a.description.length).trim().split('\n').length,1);
    assert.deepEqual(unchangedPayload({...b,description:a.description}),unchangedPayload(a));
    assert.equal(b.rule_version,a.rule_version+1); assert.equal(b.supersedes_version,a.rule_version);
    assert.deepEqual(b.depends_on,old===catalog ? a.depends_on.filter(d=>d!==old) : a.depends_on.map(d=>d===old?graph:d));
    assert.deepEqual(v1.find(r=>r.family===a.rule_id).deps,b.depends_on);
  }
  const activeLines = snapshotRows=>snapshotRows.filter(r=>r.line.startsWith('L|')).map(r=>r.line.split('|'));
  const summary=rows=>parseLawsSnapshot(rows.map(r=>r.line).join('\n'));
  assert.deepEqual(compareLawsSnapshots(summary(snap0),summary(snap1)),[]);
  const projected=activeLines(snap0).map(([kind,f,v,owner,family])=>[kind,f,expected.has(f)?String(Number(v)+1):v,owner,family]);
  assert.deepEqual(activeLines(snap1).map(row=>row.slice(0,5)),projected);
  await refused(apply,/apply requires exact original/);
  await db.exec("update public.nodes set depends_on=depends_on||array['test_drift'] where is_active and rule_id='truth_axes_foundation_law'");
  await refused(undo,/rollback requires exact applied/);
  await db.exec("update public.nodes set depends_on=array_remove(depends_on,'test_drift') where is_active and rule_id='truth_axes_foundation_law'");
  await undo();
  const back=await active(), finalHistory=await history();
  assert.deepEqual(compareLawsSnapshots(summary(snap1),summary(await snapshot())),[]);
  assert.deepEqual(await activeView(),v0);
  assert.deepEqual(cyclePairs(await activeView()),cycles);
  assert.equal(finalHistory.length,oldHistory.length+10);
  for(let i=0;i<base.length;i++){
    const a=base[i].body,b=back[i].body;
    if(!expected.has(a.rule_id)){assert.deepEqual(a,b);continue;}
    assert.deepEqual(unchangedPayload(b),unchangedPayload(a));
    assert.deepEqual(b.depends_on,a.depends_on);
    assert.equal(b.rule_version,a.rule_version+2); assert.equal(b.supersedes_version,a.rule_version+1);
  }
  for(const {body:original} of oldHistory) {
    const saved=finalHistory.find(r=>r.body.id===original.id).body;
    if(expected.has(original.rule_id) && original.is_active) {
      const restored=structuredClone(saved);
      assert.equal(restored.is_active,false); restored.is_active=true;
      assert.ok(restored.metadata.rule_guard.deactivated_in_xact); delete restored.metadata.rule_guard;
      assert.deepEqual(restored,original);
    } else assert.deepEqual(saved,original);
  }
  await refused(undo,/rollback requires exact applied/);
  console.log('PASS',JSON.stringify({active:base.length,changed:expected.size,historicalRowsAdded:10,
    cyclicOrderedPairs:cycles.length,retiredEdgesBefore:5,retiredEdgesAfter:0,remaining:13,
    furtherEdgesRehearsed:11,held:2,
    scopedG1RetiredBefore:snap0.filter(r=>r.line.startsWith('R|')).map(r=>r.line),
    scopedG1RetiredAfter:snap1.filter(r=>r.line.startsWith('R|')).map(r=>r.line)}));
 } finally {
  rmSync(work,{recursive:true,force:true});
}
