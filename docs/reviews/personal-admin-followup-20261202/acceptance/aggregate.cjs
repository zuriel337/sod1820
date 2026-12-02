// merges results/*.json into results.json (+ prints a compact summary)
const fs = require('fs'); const path = require('path');
const dir = path.join(__dirname, 'results');
const files = fs.readdirSync(dir).filter(f => /^(pr|main)__.*\.json$/.test(f)).sort();
const INJECTED_FLOWS = new Set(['research-fail', 'follows-read-failed', 'follows-unfollow-failed', 'messages-failed']);
const out = { generatedAt: new Date().toISOString(), runs: {}, totals: {} };
const strip = (u) => u.replace(/\?.*$/, '').replace(/^https?:\/\/[^/]+/, '');
const tot = { pr: {}, main: {} };
for (const f of files) {
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const key = `${r.label}|${r.device}|${r.preset}`;
  const run = { file: f, label: r.label, device: r.device, preset: r.preset, base: r.base, checks: { total: r.checks.length, pass: r.checks.filter(c => c.pass).length, failed: r.checks.filter(c => !c.pass).map(c => ({ flow: c.flow, name: c.name, detail: c.detail })) },
    flowErrors: r.errors, screens: r.screens.length, flows: {} };
  // flow verdicts
  const byFlow = {};
  for (const c of r.checks) { (byFlow[c.flow] = byFlow[c.flow] || { pass: 0, fail: 0 })[c.pass ? 'pass' : 'fail']++; }
  for (const e of r.errors) (byFlow[e.flow] = byFlow[e.flow] || { pass: 0, fail: 0 }).error = e.error.slice(0, 160);
  run.flows = byFlow;
  // screen metrics
  const sc = r.screens;
  run.metrics = {
    overflowScreens: sc.filter(s => s.overflowX).map(s => ({ id: s.id, rootSw: s.rootSw, vw: s.vw, culprits: s.culprits.slice(0, 3) })),
    smallTargetScreens: sc.filter(s => s.small.length).map(s => ({ id: s.id, small: s.small.map(x => `${x.label} ${x.w}x${x.h}`) })),
    smallFrame: [...new Set(sc.flatMap(s => s.smallFrame.map(x => `${x.label} ${x.w}x${x.h}`)))],
    barSmall: [...new Set(sc.flatMap(s => s.barSmall.map(x => `${x.label} ${x.w}x${x.h}`)))],
    barOverlapScreens: sc.filter(s => s.bar && s.bar.overlaps && s.bar.overlaps.length).map(s => ({ id: s.id, overlaps: s.bar.overlaps })),
    barGaps: sc.filter(s => s.bar && s.bar.ctrlGapToBar != null).map(s => ({ id: s.id, ctrlGap: s.bar.ctrlGapToBar, contentGap: s.bar.contentGapToBar })),
    clippedBad: sc.filter(s => s.clippedBad.length).map(s => ({ id: s.id, items: s.clippedBad.map(c => `${c.tag}.${c.cls} ${c.dir} ${c.t}`) })),
    textOverlap: sc.filter(s => s.textOverlap.length).map(s => ({ id: s.id, n: s.textOverlap.length, sample: s.textOverlap.slice(0, 3) })),
    offscreenText: sc.filter(s => s.offscreenText.length).map(s => ({ id: s.id, sample: s.offscreenText.slice(0, 3) })),
    ctrlOverlap: sc.filter(s => s.ctrlOverlap.length).map(s => ({ id: s.id, sample: s.ctrlOverlap.slice(0, 3) })),
    dupLabels: sc.filter(s => s.dupLabels.length).map(s => ({ id: s.id, dups: s.dupLabels })),
    lookBad: sc.filter(s => s.look.some(l => l !== 'sapphire') || (s.nLook === 0 && !/^(panel)$/.test(s.id) && s.url && /\/2029\/me\//.test(s.url))).map(s => ({ id: s.id, look: s.look, n: s.nLook, url: s.url })),
    presetApplied: [...new Set(sc.map(s => s.presetApplied))],
    contrastFails: sc.filter(s => s.contrast && s.contrast.fails && s.contrast.fails.length).map(s => ({ id: s.id, fails: s.contrast.fails.map(f => `${f.text} [${f.kind}] ${f.ratio}:1 need ${f.need} (${f.px}px) ${f.chain}`) })),
    contrastFrameFails: sc.filter(s => s.contrast && s.contrast.frameFails && s.contrast.frameFails.length).map(s => ({ id: s.id, fails: s.contrast.frameFails.map(f => `${f.text} [${f.zone}/${f.kind}] ${f.ratio}:1 need ${f.need}`) })),
    contrastByKindMin: (() => { const m = {}; for (const s of sc) { const c = s.contrast && s.contrast.byKind; if (!c) continue; for (const [k, v] of Object.entries(c)) { if (!m[k] || v.min < m[k].min) m[k] = { min: v.min, text: v.minText, screen: s.id, n: (m[k]?.n || 0) + v.n }; } } return m; })(),
    palette: sc.filter(s => s.contrast && s.contrast.palette).map(s => ({ id: s.id, ...s.contrast.palette })),
    shots: sc.filter(s => s.shot).map(s => s.shot),
  };
  // network
  const unexpected = {}, consoleAgg = { blockedExternal: 0, injected500: 0, other: [] }, pageErrors = [], failed = [];
  for (const [flow, v] of Object.entries(r.flows)) {
    for (const u of v.unexpected || []) { const k = `${u.kind} ${u.method} ${strip(u.url)}`; unexpected[k] = (unexpected[k] || 0) + 1; }
    for (const c of v.console || []) {
      if (/ERR_BLOCKED_BY_CLIENT/.test(c.text)) consoleAgg.blockedExternal++;
      else if (INJECTED_FLOWS.has(flow) && /status of 500/.test(c.text)) consoleAgg.injected500++;
      else consoleAgg.other.push({ flow, text: c.text, url: c.url });
    }
    for (const e of v.pageErrors || []) pageErrors.push({ flow, text: e.text });
    for (const x of v.failed || []) if (!/ERR_BLOCKED_BY_CLIENT/.test(x.err || '')) failed.push({ flow, ...x });
  }
  run.unexpected = unexpected; run.console = consoleAgg; run.pageErrors = pageErrors; run.requestFailed = failed;
  out.runs[key] = run;
}
fs.writeFileSync(path.join(__dirname, 'results.json'), JSON.stringify(out, null, 1));
// compact print
for (const [k, r] of Object.entries(out.runs)) {
  const m = r.metrics;
  console.log(`\n== ${k}  checks ${r.checks.pass}/${r.checks.total}  flowErrors ${r.flowErrors.length}  screens ${r.screens}`);
  console.log('  overflow screens:', m.overflowScreens.length, m.overflowScreens.map(s => s.id).join(','));
  console.log('  small-target screens:', m.smallTargetScreens.length, ' unique small:', [...new Set(m.smallTargetScreens.flatMap(s => s.small))].slice(0, 8).join(' | '));
  console.log('  bar overlaps:', m.barOverlapScreens.length, ' min ctrl gap:', Math.min(...m.barGaps.map(g => g.ctrlGap)), ' min content gap:', Math.min(...m.barGaps.map(g => g.contentGap)));
  console.log('  clipped:', m.clippedBad.length, 'textOverlap:', m.textOverlap.length, 'offscreen:', m.offscreenText.length, 'ctrlOverlap:', m.ctrlOverlap.length, 'lookBad:', m.lookBad.length, 'preset:', m.presetApplied.join(','));
  console.log('  contrast area fails:', m.contrastFails.map(s => `${s.id}: ${s.fails.join('; ')}`).join(' || ') || 'none');
  console.log('  contrast frame fails:', m.contrastFrameFails.length);
  console.log('  console other:', r.console.other.length, 'pageErrors:', r.pageErrors.length, 'unexpected kinds:', Object.keys(r.unexpected).length);
  if (r.checks.failed.length) for (const c of r.checks.failed) console.log('  CHECK FAIL', c.flow, c.name.slice(0, 100));
  if (r.flowErrors.length) for (const e of r.flowErrors) console.log('  FLOW ERROR', e.flow, e.error.slice(0, 120));
}
