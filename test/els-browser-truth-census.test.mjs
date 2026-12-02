// Browser occurrence-path census: the tzofen tool has NO reachable path that promotes an occurrence to governed
// output (state / save / lens / search log / matrix marks) without a canonical server MATCH (h.v==="MATCH").
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const tpl = readFileSync(root + 'tools/els/els-code.template.html', 'utf8');
const code = tpl.split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');

test('only canonical verifier and ordered core replies promote a hit', () => {
  const matches = [...code.matchAll(/\.v\s*=\s*[^=;\n]*"MATCH"/g)].map((m) => m[0]);
  assert.equal(matches.length, 2, matches.join(' | ')); // promoteVerified + healRun (both derived from vr.verified)
  assert.match(code, /h\.v="MATCH";else\{h\.v="MISMATCH"/);
  assert.match(code, /h\.v=vr\.ok\?\(vr\.verified\.has\(hitKey\(h\)\)\?"MATCH":"MISMATCH"\):"CANDIDATE"/);
  const page = code.slice(code.indexOf('async function orderedSearchPage('),code.indexOf('function mergeOrderedHits('));
  assert.equal([...code.matchAll(/v:\s*"MATCH"/g)].length,1,'object promotion is confined to the canonical page adapter');
  assert.match(page,/r\.contract!=="els_search_page_v1"/);
  assert.match(page,/r\.scope!==scope/);
  assert.match(page,/r\.corpus_id!==CORPUS_ID\[scope\]/);
  assert.match(page,/r\.input\?\.normalized!==norm\(term\)/);
  assert.match(page,/!r\.completion\?\.executed/);
  assert.equal([...code.matchAll(/verified\.add\(/g)].length, 1, '`verified` is only filled from the bridge reply');
  assert.match(code, /for\(const o of r\.result\.verified\|\|\[\]\)verified\.add\(/);
});

test('a redraw keeps only the canonical verdict of the identical occurrence (ZURIEL 18.11.2026)', () => {
  // recomputeWords rebuilds every list on each render (zoom, pinch, adding a word). It may keep a verifier reply, never make one:
  // only MATCH/MISMATCH, only for the same word object, corpus (scope), skip, direction, start and cells, and only onto a hit with no verdict.
  const fn = code.slice(code.indexOf('function recomputeWords('), code.indexOf('function suggestCluster('));
  assert.match(fn, /if\(w\.verdictScope===st\.scope\)for\(const h of \(w\.hits\|\|\[\]\)\)if\(h\.v==="MATCH"\|\|h\.v==="MISMATCH"\)priorVerdicts\.set\(hitKey\(h\)\+"\|"\+h\.positions\.join\(","\),h\.v\)/);
  assert.match(fn, /const verdict=priorVerdicts\.get\(hitKey\(h\)\+"\|"\+h\.positions\.join\(","\)\);if\(verdict&&h\.v===undefined\)h\.v=verdict;/);
  assert.match(fn, /w\.verdictScope=st\.scope;/);
  assert.equal([...code.matchAll(/\.v=verdict\b/g)].length, 1, 'the carry-over is the only copied verdict');
  assert.equal([...code.matchAll(/priorVerdicts\.set\(/g)].length, 1);
});

test('every st.res assignment is census-classified (verified-eager, cache-verified, or scratch+restore)', () => {
  const allowed = [
    /st\.res=res;/, // autoTerms scratch (finally-restored)
    /st\.res=save\.res;/, /st\.res=sv\.res;/, /st\.res=findAll\(item\.term,4000\);/, // scratch + restore
    /st\.res=discovered;/, // regular/search restore: verified discovery, latest-request guard below
    /st\.res=\{\.\.\.extra,hits\};/, // saved opening: verified background discovery, same request and selected occurrence
    /st\.res=resA;/, // cross: resA from faVerified cache
    /st\.res=R\.resA;/, // cross-simple: prefetchVerified([A,B])
    /st\.res=st\.crossResCache\[z\.axis\];/, // free-cross: resCache from faVerified
    /st\.res=faMemo\(a\.term\);/, // discovery seed: lazily healed, exits gated
    /st\.res=mergeOrderedHits\(result,page,key\);/, // canonical ordered page, epoch guarded continuation
    /st\.res=null;/, // saved corpus/anchor mismatch: clear the result instead of substituting another hit
    // commitEmptyCross (18.11.2026): a crossed search that ran to its end with no meeting commits an empty local no-hit. It has no hit,
    // discoveryComplete:false and vstate LOCAL_NO_HIT, so elsState emits status "empty" with negative_authority:false (never a canonical negative).
    /st\.res=\{hits:\[\],capped:0,t:norm\(axis\),scope:st\.scope,strategy:null,discoveryComplete:false,vstate:"LOCAL_NO_HIT",vtrace:\[\]\};/,
  ];
  const found = [...code.matchAll(/st\.res=[^;\n]*;?/g)].map((m) => m[0]);
  for (const f of found) assert.ok(allowed.some((a) => a.test(f)), `unclassified st.res assignment: ${f}`);
  assert.equal(found.length, 17, 'st.res assignment census changed - classify the new site');
  const emptyCross=code.slice(code.indexOf('function commitEmptyCross('),code.indexOf('function startNameSearch('));
  assert.equal([...code.matchAll(/vstate:"LOCAL_NO_HIT",vtrace:\[\]\}/g)].length,1,'the empty local no-hit literal exists only in commitEmptyCross');
  assert.match(emptyCross,/st\.res=\{hits:\[\],capped:0,[^}]*discoveryComplete:false,vstate:"LOCAL_NO_HIT",vtrace:\[\]\};/);
  assert.match(code,/if\(!r\|\|!r\.hits\.length\)return Object\.assign\(base,\{status:"empty",verification:\{state:\(r&&r\.vstate\)\|\|"NONE",negative_authority:false\}\}\);/,
    'an empty result is emitted as status empty without negative authority');
  // 18.11.2026: between the epoch check and the commit a person's stop may keep what is already verified (no await in between).
  const regular=code.slice(code.indexOf('let [sample,page]=await Promise.all([discoverVerified(w,4000'),code.indexOf('logSearch("regular",w)'));
  const commitAt=regular.indexOf('const discovered=mergeOrderedHits(sample,page);');
  assert.ok(regular.length>0&&commitAt>0,'regular search commits the merged verified discovery');
  const commitGap=regular.slice(regular.indexOf('if(requestSeq!==_matrixRequestSeq)return;'),commitAt);
  assert.match(commitGap,/^if\(requestSeq!==_matrixRequestSeq\)return;/);
  assert.doesNotMatch(commitGap,/\bawait\b/,'no async gap between the epoch check and the committed result');
  assert.doesNotMatch(commitGap,/st\.res=/);
  assert.match(commitGap,/sample=\{hits:\(sample\.hits\|\|\[\]\)\.filter\(isGov\),/,'a stopped search keeps only verified occurrences');
  assert.match(commitGap,/if\(!hasGov\(mergeOrderedHits\(sample,page\)\)\)\{\+\+_matrixRequestSeq;invalidateSearchOperation\(\);return;\}/,
    'a stop with nothing verified keeps the earlier matrix');
  const loadStart=code.indexOf('async function loadMatrix(');
  const restoreStart=code.indexOf('async function restoreMatrix(');
  const background=code.slice(loadStart,restoreStart);
  assert.match(background,/await discoverVerified\(item\.term,4000,operation,selected,true,true\)/);
  assert.match(background,/if\(!extra\|\|requestSeq!==_matrixRequestSeq\|\|st\.res!==result\|\|occ\(\)!==selected\|\|extra\.vstate!=="VERIFIED"\)return;/);
  assert.match(background,/if\(!hits\.includes\(selected\)\)return;\s*st\.res=\{\.\.\.extra,hits\};/);
  const restore=code.slice(restoreStart,code.indexOf('let idx=-1;',restoreStart));
  assert.match(restore,/await promoteVerified\(\{t,hits:\[anchor\],.*\},st\.scope,operation\)/,'the exact saved anchor reaches the verifier before showing the axis');
  assert.match(restore,/await promoteVerified\(/,'targeted legacy skip still uses canonical admission');
  const guarded=restore.slice(restore.lastIndexOf('if(requestSeq!==_matrixRequestSeq)return;'));
  assert.ok(guarded.includes('st.res=discovered;'));
  assert.doesNotMatch(guarded,/\bawait\b/,'no async gap after final restore epoch check');
  const continuation=code.slice(code.indexOf('async function continueNativeSearch('),code.indexOf('async function promoteVerified('));
  assert.match(continuation,/if\(epoch!==_matrixRequestSeq\|\|operation\?\.status==="cancelled"\)return;/);
  assert.match(continuation,/if\(!page\|\|page.state.error\)/);

});

test('regular/cross/FORMS/free-cross/load prefetch no longer call the raw discovery kernels directly', () => {
  for (const re of [
    /st\.res=_slow\?/,
    /Promise\.all\(words\.map\(w=>findAllAdaptive/,
    /Promise\.all\(Tn\.map\(w=>findAllAdaptive/,
    /const r=deep\?await findAllAdaptive/,
    /st\.res=st\.scope==="tanakh"\?await findAllAdaptive/,
  ]) assert.doesNotMatch(code, re);
  assert.match(code, /await Promise\.all\(words\.map\(w=>faVerified\(w\)/);
  assert.match(code, /await Promise\.all\(Tn\.map\(w=>faVerified\(w\)/);
  assert.match(code, /const r=await discoverVerified\(p\.probe\.w,FORMS_CAP\)/);
  assert.match(code, /await prefetchVerified\(\[A,B\],operation\)/);
  assert.match(code, /await prefetchVerified\(\[axis,\.\.\.terms\]\)/);
});

test('governed exits are gated on isGov / verification', () => {
  const stateFn = code.slice(code.indexOf('function elsState()'), code.indexOf('function emitState()'));
  assert.match(stateFn, /if\(!isGov\(h\)\)return Object\.assign\(base,\{status:"candidate"/);
  assert.match(stateFn, /negative_authority:false/);
  assert.match(stateFn, /findings:st.words.map\(nativeFindingResults\)/);
  const findings=code.slice(code.indexOf('function nativeFindingResults('),code.indexOf('function elsState('));
  assert.match(findings,/shown:\[\.\.\.shown\]\.filter\(isGov\)\.map\(hitKey\)/);
  assert.match(code, /if\(!gov\.has\(idx\)\)return;/);
  const save = code.slice(code.indexOf('function performSaveToGallery'), code.indexOf('function removeFromGallery'));
  assert.ok(save.indexOf('await healGoverned()') > 0 && save.indexOf('await healGoverned()') < save.indexOf('postHost({type:"save"'));
  assert.match(save, /if\(!isGov\(h\)\)\{/);
  assert.match(save, /filter\(isGov\)\.map\(hitKey\)/);
  assert.match(code, /if\(!hit\|\|!isInspectableHit\(hit,t\)\)\{postHost\(\{type:"lens"/);
  assert.match(code, /return isGov\(h\)\|\|target\?\.kind==="source-sequence"&&isSourceHit\(h,target.term\)/);
  assert.match(code, /sourceShown:selectedHitsOf\(st.words\[i\]\)\.filter\(h=>isSourceHit\(h,w.t\)\)\.map\(hitKey\)/);
  assert.match(code, /return isGov\(h\)\?Math\.abs\(h\.skip\):0;/);
});

test('every host message type is classified (coordinate-bearing ones are gated above)', () => {
  const types = new Set([...code.matchAll(/postHost\(\{type:"([a-z-]+)"/g)].map((m) => m[1]));
  const carrying = new Set(['save', 'lens', 'search', 'exact-skip-probe-result']);
  const nonCoord = new Set(['delete', 'navigate', 'gate', 'ready', 'load-error', 'contribute', 'quality', 'engine-request', 'engine-cancel']);
  const termOnly = new Set(['forms-preview-result']); // deterministic FORMS labels only; no occurrence coordinates or search claim
  const uiAccessOnly = new Set(['onboarding-required', 'operation', 'native-save-result']);
  for (const t of types) assert.ok(carrying.has(t) || nonCoord.has(t) || termOnly.has(t) || uiAccessOnly.has(t), `unclassified host message type: ${t}`);
  const formsPreview = code.slice(code.indexOf('if(d.type==="preview-forms-batch")'), code.indexOf('if(d.type==="probe-exact-skip")'));
  assert.match(formsPreview, /formsOf\("splitjoin",source\)/);
  assert.doesNotMatch(formsPreview, /findAll|discoverVerified|hitId|positions|skip:/);
  const exactProbe = code.slice(code.indexOf('if(d.type==="probe-exact-skip")'), code.indexOf('if(d.type==="tier"'));
  assert.match(exactProbe, /promoteVerified\(/);
  assert.match(exactProbe, /result\.hits\.find\(isGov\)/);
  assert.match(code, /if\(!ensureOnboarded\(\)\)\{postHost\(\{type:"onboarding-required"\}\);operationStatus\(operation,"error",[^;]+\);return;\}/,
    'native search uses the shared onboarding policy and emits UI/access-only messages before blocked searches');
  const operation = code.slice(code.indexOf('function operationStatus('), code.indexOf('function beginOperation('));
  // 18.11.2026: the operation also carries how many occurrences or meetings were found so far (an integer) and whether the search was
  // stopped partway (a flag). Neither is a coordinate; every message of the operation is pinned to exactly these fields.
  assert.match(operation, /postHost\(\{type:"operation",kind:operation\.kind,requestId:operation\.requestId,status,\.\.\.\(message\?\{message\}:\{\} \),\s*elapsedMs:Math.max\(0,Date.now\(\)-operation.startedAt\),progress:progress\|\|null,\.\.\.\(reason\?\{reason\}:\{\}\),\s*\.\.\.\(Number\.isInteger\(operation\.found\)\?\{found:operation\.found\}:\{\}\),\.\.\.\(\(operation\.partialStop\|\|operation\.degradedReason\)\?\{partial:true\}:\{\}\)\}\)/,
    'operation acknowledges a request and its status without transmitting candidate coordinates');
  assert.match(operation, /if\(!operation\|\|operation\.terminal\|\|!Number\.isInteger\(count\)\|\|count===operation\.found\)return;/, 'the found value is an integer count only');
  assert.match(operation, /postHost\(\{type:"operation",kind:operation\.kind,requestId:operation\.requestId,status:operation\.status\|\|"searching",\s*elapsedMs:Math\.max\(0,Date\.now\(\)-operation\.startedAt\),progress:operation\.lastProgress\|\|null,found:count\}\)/);
  assert.equal([...operation.matchAll(/postHost\(/g)].length, 2, 'the operation sends exactly two message shapes');
  assert.doesNotMatch(operation, /positions|hitId|start_index|start:|skip:/);
  const emitState = code.slice(code.indexOf('function emitState('), code.indexOf('let _healBusy'));
  assert.match(emitState, /const s=elsState\(\).*postHost\(s\)/);
  assert.match(emitState, /if\(verify\)try\{healGoverned\(\)/);
});

test('iframe accepts every sod-host command only from the exact parent window', () => {
  const i = code.indexOf('window.addEventListener("message"');
  const j = code.indexOf('if(EMBED){st.tier="anon"', i);
  const listener = code.slice(i, j);
  assert.ok(i > 0 && j > i, 'host message listener located');
  assert.match(listener, /d\.source!=="sod-host"\|\|e\.source!==window\.parent/);
  assert.doesNotMatch(listener, /d\.type==="engine-result"\)\{if\(e\.source!==window\.parent\)/,
    'source binding must guard every host command, not only engine-result');
});

test('sampled/local no-hit is never emitted as a canonical negative', () => {
  assert.doesNotMatch(code, /(?:status|vstate|reason)\s*[:=]\s*"(?:EXECUTED_EMPTY|NOT_FOUND)"/, 'browser never mints canonical negative states');
  assert.equal([...code.matchAll(/EXECUTED_EMPTY/g)].length,1,'only the canonical page status is consumed');
  assert.match(code, /if\(!cand\.hits\.length\)\{out\.vstate="LOCAL_NO_HIT";return out;\}/);
});

test('corpus identity is injected by build.py from the exact tk-letters source', () => {
  const py = readFileSync(root + 'tools/els/build.py', 'utf8');
  assert.match(py, /hashlib\.sha256\(tk\.encode\("utf-8"\)\)\.hexdigest\(\)/);
  assert.match(py, /corpus_torah\s*=\s*corpus_tanakh\[:16\]/);
  assert.match(tpl, /CORPUS_ID=\{torah:"__CORPUS_ID_TORAH__",tanakh:"__CORPUS_ID_TANAKH__"\}/);
  const out = readFileSync(root + 'public/tzofen.html', 'utf8');
  assert.ok(out.includes('CORPUS_ID={torah:"0b022e8eef6f9c16",tanakh:"0b022e8eef6f9c16a20c3836c11e652e5cac45469016766f7f4fc670c9f84e1b"}'));
  assert.doesNotMatch(out, /__CORPUS_ID_|__TORAH_DATA__|__ELS_LOGO__/);
});

test('deterministic template -> public/tzofen.html and lazy lexicon asset build sync', () => {
  // Build into a temp dir (ELS_BUILD_OUT_DIR) and compare with the tracked files; the test never rewrites public/.
  const outDir = mkdtempSync(join(tmpdir(), 'els-build-'));
  try {
    const r = spawnSync('python3', ['tools/els/build.py'], { cwd: root, encoding: 'utf8', env: { ...process.env, ELS_BUILD_OUT_DIR: outDir } });
    assert.equal(r.status, 0, r.stderr);
    assert.ok(readFileSync(root + 'public/tzofen.html').equals(readFileSync(join(outDir, 'tzofen.html'))), 'public/tzofen.html is stale vs tools/els/els-code.template.html - run tools/els/build.py');
    assert.ok(readFileSync(root + 'public/els-dynamic-lexicon-v1.gz64.txt').equals(readFileSync(join(outDir, 'els-dynamic-lexicon-v1.gz64.txt'))), 'lazy dynamic lexicon asset is stale vs its declared sources');
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});
