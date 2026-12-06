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
async function transaction(op, approval='') {
  const entry=read(op+'.sql');
  assert.ok(entry.includes('\\set ON_ERROR_STOP on') && entry.includes('\\ir versions.sql'));
  const sql=entry.replace('\\set ON_ERROR_STOP on','').replace(/^\\ir ([a-z]+[.]sql)$/gm,(_,file)=>read(file));
  // -j treats semicolon + two newlines as an input delimiter even inside a dollar-quoted function.
  // Whitespace-only lines prevent premature submission of the DO block.
  return backend((approval ? "set sod337.owner_approval='"+approval+"';\n" : '')+sql.replace(/;\n\n/g,';\n \n'));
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
  if (row.id && row.metadata?.owner_routing?.human_gate==='work_log:00000000-0000-4000-8000-000000000002') {
    // Only the five restored ownership decisions must carry a new approval, validated by the live guard.
    assert.ok(['brand_spelling_law','logo_integrity_law','canonical_colors_law','sod1820_canonical_identity_law','worlds_color_law'].includes(row.rule_id));
    assert.equal(row.metadata.owner_routing.resolution,'SUPERSEDE_EXISTING');
    const original=fixture.rows.find(r=>r.rule_id===row.rule_id && r.is_active).metadata.owner_routing;
    fields.metadata=structuredClone(fields.metadata);
    delete fields.metadata.owner_routing.human_gate;
    fields.metadata.owner_routing.resolution=original.resolution;
    if(original.human_gate) fields.metadata.owner_routing.human_gate=original.human_gate;
  }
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
    create table public.project_codex (slug text primary key, id bigint unique, body text);
    create table public.work_log (id uuid primary key,topic text,what_we_did text,from_actor text,
      task_key text,release_authorization_state text,archived boolean,superseded_by_id uuid,
      assignment_scope text,dispatch_context jsonb);
    create view public.work_log_current as select * from public.work_log where archived is not true and superseded_by_id is null;`);
  const jsonLiteral=value=>"convert_from(decode('"+Buffer.from(JSON.stringify(value)).toString('hex')+"','hex'),'UTF8')::jsonb";
  await db.exec('insert into public.nodes select * from jsonb_populate_recordset(null::public.nodes,'+jsonLiteral(fixture.rows)+')');
  await db.exec('insert into public.project_codex(slug) select jsonb_array_elements_text('+jsonLiteral(fixture.codex)+')');
  if (fixture.pointers) await db.exec('insert into public.project_codex(id,slug,body) select id,slug,body from jsonb_to_recordset('+jsonLiteral(fixture.pointers)+') as p(id bigint,slug text,body text)');
  await db.exec(fixture.guard);
  // Prove the lock and time bounds at write time using only the disposable database.
  await db.exec(`create function public.check_package_lock() returns trigger language plpgsql as $$
    begin
      if current_setting('sod337.batch',true) in ('a','b','c','d','e') and (
        current_setting('lock_timeout') <> '2s' or current_setting('statement_timeout') <> '15s' or
        not exists (select from pg_locks where relation='public.nodes'::regclass and granted
          and pid=pg_backend_pid() and mode='ShareRowExclusiveLock'))
      then raise exception 'package wrote without the bounded lock'; end if;
      return null;
    end $$;
    create trigger fixture_lock after insert or update on public.nodes
    for each statement execute function public.check_package_lock()`);
  for(const t of fixture.triggers) await db.exec(t);
  for(const v of ['rules_active','rules_dependency_tree','rules_layer']) await db.exec('create view public.'+v+' as '+fixture.views[v]);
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
  const applyB=()=>transaction('apply-second'), undoB=()=>transaction('rollback-second');
  await refused(applyB,/target owner or version drift|missing exact package predecessor/);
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
  // Run with --first-only to check the original short rollback path as well.
  const joint=!process.argv.includes('--first-only');
  const group=new Set(remaining.filter(r=>r.stage<4).map(r=>r.source));
  const overlap=new Set([...group].filter(name=>expected.has(name)));
  assert.equal(group.size,8);
  assert.equal(overlap.size,4);
  const close=joint&&!process.argv.includes('--second-only');
  const runCycles=close&&!process.argv.includes('--third-only');
  const cDeps=new Map([['big_number',['essence_appendix']],['shitat_haechad_alef_law',['messiah_frequency_in_every_person_law']]]);
  const dDeps=new Map([
    ['truth_axes_foundation_law',['research_intake_foundation_contract_law','content_translation_law','person_foundation_contract_law']],
    ['experience_governance_foundation_v1_law',['sod1820_canonical_identity_law','content_translation_law','research_gold_hints_law']],
    ['research_strategy_layer_law',['research_workspace_law']],
    ['platform_tiers_law',['raziel_companion_layer_law']],['raziel_routing_law',['system_suggestions_law']]
  ]);
  const acceptance=runCycles && process.argv.includes('--acceptance');
  const eFamilies=new Set(['ai_analyze_contract','brand_spelling_law','logo_integrity_law','canonical_colors_law','sod1820_canonical_identity_law','worlds_color_law','legacy_content_protocol']);
  const eDelta=name=>acceptance && eFamilies.has(name)?2:0;
  const extra=name=>(close && cDeps.has(name)) || (runCycles && dDeps.has(name))?2:0;
  const applyC=()=>transaction('apply-third'), undoC=()=>transaction('rollback-third');
  const applyD=()=>transaction('apply-cycles'), undoD=()=>transaction('rollback-cycles');
  function assertStep(before,after,changes) {
    assert.equal(before.length,after.length);
    for(let i=0;i<before.length;i++){
      const a=before[i].body,b=after[i].body,removed=changes.get(a.rule_id);
      if(!removed){assert.deepEqual(a,b);continue;}
      assert.equal(b.rule_version,a.rule_version+1);
      assert.equal(b.supersedes_version,a.rule_version);
      assert.deepEqual(b.depends_on,a.depends_on.filter(dep=>!removed.includes(dep)));
      assert.deepEqual(unchangedPayload({...b,description:a.description}),unchangedPayload(a));
      assert.ok(b.description.startsWith(a.description+'\n\n'));
      for(const dep of removed) assert.ok(b.description.slice(a.description.length).includes(dep),dep);
    }
  }
  let beforeUndoA=snap1;
  if(joint) {
    await refused(undoB,/rollback requires exact applied/);
    // A return path to the source one hop beyond the pinned entitlement owner.
    await db.exec("update public.nodes set depends_on=array_append(depends_on,'raziel_routing_law') where rule_id='site_flags_lock_law' and is_active");
    await refused(applyB,/new dependency cycle/);
    await db.exec("update public.nodes set depends_on=array_remove(depends_on,'raziel_routing_law') where rule_id='site_flags_lock_law' and is_active");
    // Preserve the null-vs-empty distinction if the fixture had no dependencies.
    const flags=after.find(r=>r.rule_id==='site_flags_lock_law').body;
    if(flags.depends_on===null) await db.exec("update public.nodes set depends_on=null where rule_id='site_flags_lock_law' and is_active");
    await applyB();
    const bRows=await active(), snapB=await snapshot(), viewB=await activeView();
    assert.deepEqual(viewB,preview);
    const stillLinked=remaining.filter(r=>viewB.find(v=>v.family===r.source).deps.includes(r.from));
    assert.deepEqual(stillLinked,remaining.filter(r=>r.stage===4));
    assert.deepEqual(cyclePairs(viewB),cycles);
    assert.deepEqual(compareLawsSnapshots(summary(snap1),summary(snapB)),[]);
    assert.equal((await history()).length,oldHistory.length+13);
    for(let i=0;i<after.length;i++) {
      const a=after[i].body,b=bRows[i].body;
      if(!group.has(a.rule_id)){assert.deepEqual(b,a);continue;}
      assert.equal(b.rule_version,a.rule_version+1);
      assert.equal(b.supersedes_version,a.rule_version);
      assert.ok(b.description.startsWith(a.description+'\n\n'));
      assert.deepEqual(unchangedPayload({...b,description:a.description}),unchangedPayload(a));
    }
    await refused(undo,/rollback requires exact applied/);
    await refused(applyB,/apply requires exact original/);
    await db.exec("update public.nodes set depends_on=array_append(depends_on,'test_drift') where rule_id='raziel_full_answer_and_route_law' and is_active");
    await refused(undoB,/rollback requires exact applied/);
    await db.exec("update public.nodes set depends_on=array_remove(depends_on,'test_drift') where rule_id='raziel_full_answer_and_route_law' and is_active");
    let beforeUndoB=snapB;
    if(close) {
      await refused(applyD,/missing preceding package/);
      await applyC();
      const cRows=await active(),cView=await activeView(),snapC=await snapshot();
      assertStep(bRows,cRows,cDeps);
      assert.deepEqual(compareLawsSnapshots(summary(snapB),summary(snapC)),[]);
      // Follow both locators in the successor text back to the complete historical bodies.
      assert.equal(cView.filter(r=>r.deps?.some(dep=>remaining.some(change=>change.from===dep)||dep===oldGraph||dep===catalog)).length,0);
      const refs=await query(`select consumer.rule_id,source.id,source.rule_version,md5(v."תיאור") as hash
        from public.nodes consumer join public.nodes source on position(source.id::text in consumer.description)>0
        join public.rules_layer v on v."תיאור"=source.description and v."הגדרות"=source.metadata and v.created_at=source.created_at
        where consumer.is_active and consumer.rule_id in ('big_number','shitat_haechad_alef_law')
          and source.id in ('53b3cd70-9bc2-4c99-882c-12e3bae21689','358b2186-27b2-4f70-a1ab-4e360aaff004')
          and not source.is_active order by consumer.rule_id`);
      assert.deepEqual(refs.map(r=>[r.rule_id,r.rule_version,r.hash]),[
        ['big_number',1,'5ce9a4c379c958b251c20a53581155a8'],['shitat_haechad_alef_law',3,'e0f71457b161b63425e58c6e4aa91042']]);
      await refused(undoB,/rollback requires exact applied order/);
      let snapUndoD=snapC;
      if(runCycles) {
        // A newly introduced loop must abort all five writes, including those before the final check.
        await db.exec("update public.nodes set depends_on=array_append(depends_on,'site_flags_lock_law') where rule_id='site_flags_lock_law' and is_active");
        await refused(applyD,/remaining hard dependency cycle/);
        await db.exec("update public.nodes set depends_on=array_remove(depends_on,'site_flags_lock_law') where rule_id='site_flags_lock_law' and is_active");
        await applyD();
        const dRows=await active(),snapD=await snapshot();
        assertStep(cRows,dRows,dDeps);
        assert.deepEqual(cyclePairs(await activeView()),[]);
        assert.deepEqual(compareLawsSnapshots(summary(snapC),summary(snapD)),[]);
        await refused(undoC,/rollback requires exact applied order/);
        let beforeUndoD=snapD;
        if(acceptance) {
          const pointers=()=>query("select id,slug,body from public.project_codex where id in (1,9) order by id");
          const originals=await pointers();
          const originalReleaseHistory=await query("select to_jsonb(n) as body from public.nodes n where rule_id='deploy_on_request' order by rule_version,id");
          assert.equal(originals.length,2);
          const gateA='00000000-0000-4000-8000-000000000001', gateR='00000000-0000-4000-8000-000000000002';
          const applyE=()=>transaction('apply-acceptance','work_log:'+gateA);
          const undoE=()=>transaction('rollback-acceptance','work_log:'+gateR);
          await refused(()=>transaction('apply-acceptance'),/missing owner change approval/);
          let fingerprint;
          try { await applyE(); } catch (err) {
            fingerprint=String(err).match(/missing exact owner decision for 337\/E\/apply\/([a-f0-9]{64})/)?.[1];
          }
          assert.ok(fingerprint,'the refusal identifies the exact package for independent owner review');
          assert.equal(fingerprint,'5e06a5fa13ed69b04dad68ed0cbe61dc5193d01cacb73874b902515f2dd9ce0e','exact split core manifest');
          console.log('337/E SHA256',fingerprint);
          const scope=op=>'337/E/'+op+'/'+fingerprint;
          const phrase=op=>'אני מאשר '+(op==='apply'?'החלה':'חזרה')+' במסד של חבילה ה׳ '+fingerprint+' בלבד';
          for(const [id,op] of [[gateA,'apply'],[gateR,'rollback']]){
            await db.exec("insert into public.work_log values ('"+id+"','ISOLATED','"+
              [...eFamilies].join(' ')+"','ZURIEL','337-retired-refs-20261130','EXPLICIT_AUTHORIZED_BY_ZURIEL',false,null,'"+
              scope(op)+"',jsonb_build_object('authorized_phrase','"+phrase(op)+"'))");
          }
          for(const edit of ["from_actor='GPT'","archived=true","superseded_by_id='"+gateR+"'",
              "assignment_scope='337/E/apply/43c89f1831db5cff31f0694dbd130be778d6613309ebf0f0ce2b9360bb90fe90'", "task_key='other'", "release_authorization_state='PREVIEW_ONLY_AUTHORIZED'",
              "assignment_scope='"+scope('rollback')+"'", "assignment_scope='"+scope('apply')+"0'",
              "dispatch_context=jsonb_build_object('authorized_phrase','מאשר נוסח בלבד ללא החלה')"]){
            await db.exec("update public.work_log set "+edit+" where id='"+gateA+"'");
            await refused(applyE,/missing exact owner decision/);
            assert.deepEqual(await pointers(),originals);
            await db.exec("update public.work_log set from_actor='ZURIEL',archived=false,superseded_by_id=null,"+
              "task_key='337-retired-refs-20261130',release_authorization_state='EXPLICIT_AUTHORIZED_BY_ZURIEL',"+
              "assignment_scope='"+scope('apply')+"',dispatch_context=jsonb_build_object('authorized_phrase','"+phrase('apply')+"') where id='"+gateA+"'");
          }
          await refused(()=>transaction('apply-acceptance','work_log:'+gateR),/missing exact owner decision/);
          // A later codex drift must undo all seven node transitions and the earlier pointer update.
          await db.exec("update public.project_codex set body=body||'!' where id=9");
          const drift=await pointers();
          await refused(applyE,/codex pointer drift/);
          assert.deepEqual(await pointers(),drift);
          await db.exec("update public.project_codex set body=left(body,-1) where id=9");
          await applyE();
          const eRows=await active(), installed=await pointers(),snapE=await snapshot();
          assert.deepEqual(compareLawsSnapshots(summary(snapD),summary(snapE)),[]);
          assert.equal(eRows.length,dRows.length);
          assert.deepEqual(cyclePairs(await activeView()),[]);
          const byId=id=>eRows.find(r=>r.rule_id===id).body;
          for(const [i,{body}] of eRows.entries()){
            const old=dRows[i].body;
            if(!eFamilies.has(body.rule_id)){assert.deepEqual(body,old); continue;}
            assert.equal(body.rule_version,old.rule_version+1);
            assert.equal(body.supersedes_version,old.rule_version);
            assert.doesNotMatch(JSON.stringify([body.description, body.depends_on, body.metadata.compaction_v1.canonical_owner]), /SOD1820_DESIGN_CONTRACT_V1\.md|research_intake_foundation_contract_law@13|src\/lib\/supabase\.js/);
            assert.equal(body.metadata.compaction_v1.canonical_owner,body.metadata.owner_routing.canonical_owner);
          }
          for(const id of ['sod1820_canonical_identity_law','worlds_color_law','canonical_colors_law'])
            assert.equal(byId(id).metadata.compaction_v1.canonical_owner,'SOD1820_DESIGN_CONTRACT_V2.md');
          for(const id of ['brand_spelling_law','logo_integrity_law'])
            assert.equal(byId(id).metadata.compaction_v1.canonical_owner,'sod1820_canonical_identity_law');
          assert.deepEqual(byId('legacy_content_protocol').depends_on,['research_intake_foundation_contract_law']);
          assert.match(byId('ai_analyze_contract').description,/getAiAnalysis ב-src\/lib\/supabaseApi2029\.js/);
          assert.match(installed[0].body,/Public web-product visual language.*SOD1820_DESIGN_CONTRACT_V2/);
          assert.match(installed[1].body,/active deploy_on_request and CLAUDE\.md §0\.4/);
          assert.match(installed[0].body,/Work \/ ChatGPT \/ Codex \/ Claude:.*docs\/site-check-2029\.md/);
          const releaseHistory=()=>query("select to_jsonb(n) as body from public.nodes n where rule_id='deploy_on_request' order by rule_version,id");
          assert.equal(byId('deploy_on_request').rule_version,4);
          assert.deepEqual(await releaseHistory(),originalReleaseHistory);
          assert.equal(installed[1].body, originals[1].body.replace('CLAUDE.md rule 7','the active deploy_on_request and CLAUDE.md §0.4'));
          await refused(undoD,/rollback requires exact applied order/);
          await refused(applyE,/apply requires exact original|newer history/);
          await db.exec("update public.project_codex set body=body||'!' where id=9");
          const rollbackDrift=await pointers();
          await refused(undoE,/codex pointer drift/);
          assert.deepEqual(await pointers(),rollbackDrift);
          await db.exec("update public.project_codex set body=left(body,-1) where id=9");
          await undoE();
          beforeUndoD=await snapshot();
          assert.deepEqual(compareLawsSnapshots(summary(snapE),summary(beforeUndoD)),[]);
          assert.deepEqual(await pointers(),originals);
          assert.deepEqual(await releaseHistory(),originalReleaseHistory);
          assert.deepEqual(await activeView(),dRows.map(r=>({family:r.rule_id,deps:r.body.depends_on})));
          for(const [i,{body}] of (await active()).entries()){
            assert.deepEqual(unchangedPayload(body),unchangedPayload(dRows[i].body));
          }
        }
        await undoD();
        assert.deepEqual(await activeView(),cView);
        snapUndoD=await snapshot();
        assert.deepEqual(compareLawsSnapshots(summary(beforeUndoD),summary(snapUndoD)),[]);
      }
      await undoC();
      assert.deepEqual(await activeView(),viewB);
      beforeUndoB=await snapshot();
      assert.deepEqual(compareLawsSnapshots(summary(snapUndoD),summary(beforeUndoB)),[]);
    }
    await undoB();
    const restored=await active();
    assert.deepEqual(await activeView(),v1);
    beforeUndoA=await snapshot();
    assert.deepEqual(compareLawsSnapshots(summary(beforeUndoB),summary(beforeUndoA)),[]);
    for(let i=0;i<after.length;i++){
      const a=after[i].body,b=restored[i].body;
      const delta=(group.has(a.rule_id)?2:0)+extra(a.rule_id)+eDelta(a.rule_id);
      if(!delta){assert.deepEqual(b,a);continue;}
      assert.equal(b.rule_version,a.rule_version+delta);
      assert.equal(b.supersedes_version,b.rule_version-1);
      assert.deepEqual(unchangedPayload(b),unchangedPayload(a));
    }
    await refused(undoB,/rollback requires exact applied/);
  }
  await undo();
  const back=await active(), finalHistory=await history();
  assert.deepEqual(compareLawsSnapshots(summary(beforeUndoA),summary(await snapshot())),[]);
  assert.deepEqual(await activeView(),v0);
  assert.deepEqual(cyclePairs(await activeView()),cycles);
  assert.equal(finalHistory.length,oldHistory.length+(acceptance?54:runCycles?40:close?30:joint?26:10));
  for(let i=0;i<base.length;i++){
    const a=base[i].body,b=back[i].body;
    const delta=(expected.has(a.rule_id)?2:0)+(joint&&group.has(a.rule_id)?2:0)+extra(a.rule_id)+eDelta(a.rule_id);
    if(!delta){assert.deepEqual(a,b);continue;}
    assert.deepEqual(unchangedPayload(b),unchangedPayload(a));
    assert.deepEqual(b.depends_on,a.depends_on);
    assert.equal(b.rule_version,a.rule_version+delta); assert.equal(b.supersedes_version,b.rule_version-1);
  }
  for(const {body:original} of oldHistory) {
    const saved=finalHistory.find(r=>r.body.id===original.id).body;
    if((expected.has(original.rule_id) || (joint&&group.has(original.rule_id)) || extra(original.rule_id) || eDelta(original.rule_id)) && original.is_active) {
      const restored=structuredClone(saved);
      assert.equal(restored.is_active,false); restored.is_active=true;
      assert.ok(restored.metadata.rule_guard.deactivated_in_xact); delete restored.metadata.rule_guard;
      assert.deepEqual(restored,original);
    } else assert.deepEqual(saved,original);
  }
  await refused(undo,/rollback requires exact applied/);
  console.log('PASS',JSON.stringify({active:base.length,firstFamilies:expected.size,historicalRowsAdded:acceptance?54:runCycles?40:close?30:joint?26:10,secondFamilies:joint?group.size:0,
    scopedRetiredEdgesAtBaseline:18,scopedRetiredEdgesAtLastApply:close?0:joint?2:13,
    cyclePairsAtBaseline:cycles.length,cyclePairsAtLastApply:runCycles?0:cycles.length,
    sourceLocatorsVerified:close?2:0,conditionalReferences:runCycles?9:0,
    acceptanceRules:acceptance?7:0, codexPointers:acceptance?2:0, guardedLockAtWrite:true}));
 } finally {
  rmSync(work,{recursive:true,force:true});
}
