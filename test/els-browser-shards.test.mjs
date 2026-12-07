import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plan, verify, verifyFrame, NATIVE_FILE } from '../scripts/els-browser-shards.mjs';

const manifest = plan(readFileSync(NATIVE_FILE, 'utf8'));
const reports = () => manifest.groups.map((passed, i) => ({ shard: i + 1, sourceHash: manifest.sourceHash, ok: true, passed: [...passed] }));
test('the real native suite is partitioned completely, disjointly and evenly', () => {
  verify(manifest, reports());
  assert.ok(Math.max(...manifest.groups.map(g => g.length)) - Math.min(...manifest.groups.map(g => g.length)) <= 1);
});
test('aggregation rejects missing, duplicate, stale, failed, skipped and extra coverage', () => {
  for (const mutate of [r => r.pop(), r => { r[1] = r[0]; }, r => { r[0].sourceHash = 'old'; },
    r => { r[0].ok = false; }, r => r[0].passed.pop(), r => r[0].passed.push(r[0].passed[0]),
    r => r[0].passed.push('unassigned')]) {
    const result = reports(); mutate(result); assert.throws(() => verify(manifest, result));
  }
});
test('new dynamic, duplicate or focused registrations fail closed', () => {
  for (const source of ["test.only('new', () => {});", "for (const name of ['new']) test(name, () => {});", "test(`dynamic`, () => {});",
    "const alias = test; alias('hidden', () => {});", "const { test: alias } = await import('node:test'); alias('hidden', () => {});"])
    assert.throws(() => plan(readFileSync(NATIVE_FILE, 'utf8') + '\n' + source));
  assert.throws(() => plan("import test from 'node:test'; test('same',()=>{}); test('same',()=>{}); test('third',()=>{});"));
});
test('the focused frame check is exactly the native scenarios that mount the real shared frame, and rejects partial coverage', () => {
  assert.ok(manifest.frameNames.length >= 1);
  for (const name of manifest.frameNames) assert.ok(manifest.names.includes(name));
  assert.ok(manifest.frameNames.includes('native UI: actual SystemFrame dock owns search, tools, Raziel and registration cleanup'));
  const good = { shard: 'frame', sourceHash: manifest.sourceHash, ok: true, passed: [...manifest.frameNames] };
  verifyFrame(manifest, good);
  for (const mutate of [r => r.passed.pop(), r => { r.ok = false; }, r => { r.sourceHash = 'old'; }, r => r.passed.push('unassigned'), r => { r.shard = 1; }]) {
    const report = structuredClone(good); mutate(report); assert.throws(() => verifyFrame(manifest, report));
  }
  const synthetic = plan("import test from 'node:test'; test('a',()=>{}); test('b',()=>run({fullFrame:true})); test('c',()=>run({fullFrame:false}));");
  assert.deepEqual(synthetic.frameNames, ['b']);
});
