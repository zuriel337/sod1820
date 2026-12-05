#!/usr/bin/env node
// Window payload builder for the #1621 server cutover (6.12.2026 02:00 Israel = 2026-12-06T00:00:00Z).
// Input: the files pinned by docs/reviews/measurement-closure-20261127/RELEASE-337.sha256 (verified first).
// Output: payloads/NN-*.sql for Supabase execute_sql (no psql). The ONLY differences from each source file are asserted below:
//   - psql meta lines (\if/\else/\endif/\set/\ir) are removed,   - :'cutover' becomes the approved literal,   - \ir fixtures are inlined verbatim.
// Usage: node build-payloads.mjs [--cutover 2026-12-06T00:00:00Z]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '..');
const cutover = process.argv.includes('--cutover') ? process.argv[process.argv.indexOf('--cutover') + 1] : '2026-12-06T00:00:00Z';
if (!/^\d{4}-\d{2}-\d{2}T00:00:00Z$/.test(cutover)) throw new Error('cutover must be a UTC midnight');
const sha = text => createHash('sha256').update(text).digest('hex');
const manifest = new Map(readFileSync(resolve(root, '../../docs/reviews/measurement-closure-20261127/RELEASE-337.sha256'), 'utf8').trim().split('\n').map(line => { const [h, p] = line.split(/\s+/); return [p.replace('supabase/proposed/', ''), h]; }));
const APPLY = [ // order = HANDOVER.md steps 3-4 (steps 1-2 are already live: v14, ingest_event 7abbb423, allowlist/READING-FLOW)
  ['page-views-v6-20261129/PROPOSAL.sql', 'rollback:page-views-v6-20261129/ROLLBACK.sql'],
  ['measurement-reliability-20261127/02-classifier-activity-proof.sql', 'rollback:measurement-reliability-20261127/02-classifier-activity-proof.rollback.sql'],
  ['measurement-reliability-20261127/03-floors-by-visitor.sql', 'rollback:measurement-reliability-20261127/03-floors-by-visitor.rollback.sql'],
  ['open-activity-20261127/PROPOSAL.sql', 'rollback:open-activity-20261127/ROLLBACK.sql'],
  ['measurement-domain-actions-20261127/PROPOSAL.sql', 'rollback:measurement-domain-actions-20261127/ROLLBACK.sql'],
  ['page-views-v6-20261129/READING-FLOW-PRODUCER.sql', 'rollback:page-views-v6-20261129/READING-FLOW-PRODUCER.rollback.sql'],
  ['measurement-reliability-20261127/06-reliability-watch-support-reports.sql', 'rollback:measurement-reliability-20261127/06-reliability-watch-support-reports.rollback.sql'],
];
function derive(rel) {
  const dir = dirname(rel), src = readFileSync(join(root, rel), 'utf8');
  if (manifest.get(rel) !== sha(src)) throw new Error(`manifest hash mismatch: ${rel}`);
  const out = []; let skipping = 0;
  for (const line of src.split('\n')) {
    if (/^\\ir\s/.test(line)) { const file = line.replace(/^\\ir\s+/, '').trim(); const inc = readFileSync(join(root, dir, file), 'utf8'); if (manifest.get(join(dir, file)) !== sha(inc)) throw new Error(`manifest hash mismatch: ${join(dir, file)}`); out.push(inc.replace(/\n$/, '')); continue; }
    if (/^\\(if|else|endif|set|echo)\b/.test(line)) { if (/^\\set\s+cutover\b/.test(line)) continue; if (!/^\\(if|else|endif)\b/.test(line) && !/^\\set\s+ON_ERROR_STOP\b/.test(line)) throw new Error(`unexpected psql meta line in ${rel}: ${line}`); continue; }
    if (/^\\/.test(line)) throw new Error(`unhandled psql meta line in ${rel}: ${line}`);
    out.push(line.replaceAll(":'cutover'", `'${cutover}'`));
  }
  return { text: out.join('\n'), src };
}
mkdirSync(join(here, 'payloads'), { recursive: true });
const lines = []; let n = 0;
for (const [file, rollback] of APPLY) {
  n++; const tag = String(n).padStart(2, '0'), base = file.split('/').slice(-2).join('-').replace(/\.sql$/, '');
  const a = derive(file), r = derive(rollback.replace('rollback:', ''));
  if (/:'cutover'|\\if|\\set/.test(a.text)) throw new Error('meta left in ' + file);
  writeFileSync(join(here, 'payloads', `${tag}-apply-${base}.sql`), a.text + '\n'); writeFileSync(join(here, 'payloads', `${tag}-rollback-${base}.sql`), r.text + '\n');
  lines.push(`${sha(a.text + '\n')}  payloads/${tag}-apply-${base}.sql   (source ${file} ${sha(a.src).slice(0, 12)})`, `${sha(r.text + '\n')}  payloads/${tag}-rollback-${base}.sql   (source ${rollback.replace('rollback:', '')} ${sha(r.src).slice(0, 12)})`);
}
writeFileSync(join(here, 'PAYLOADS.sha256'), `# cutover=${cutover}\n` + lines.join('\n') + '\n');
console.log(`built ${n} apply + ${n} rollback payloads, cutover ${cutover}`);
