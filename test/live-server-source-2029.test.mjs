import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const record = JSON.parse(readFileSync(new URL('docs/reviews/live-server-source-337-20261223/live-functions.json', root), 'utf8'));

test('every live server function has a source in the repository, or waits for a written decision', () => {
  const waiting = new Set(Object.keys(record.waiting_for_owner_decision));
  const missing = record.live.filter((name) => !waiting.has(name) && !existsSync(new URL(`supabase/functions/${name}/index.ts`, root)));
  assert.deepEqual(missing, []);
  for (const name of waiting) assert.ok(record.live.includes(name), name);
});

test('a function folder that is not live is named as such', () => {
  const live = new Set(record.live);
  const folders = readdirSync(new URL('supabase/functions/', root), { withFileTypes: true }).filter((entry) => entry.isDirectory() && !entry.name.startsWith('_')).map((entry) => entry.name);
  assert.deepEqual(folders.filter((name) => !live.has(name)), record.in_repository_not_live);
});

test('the files verified against the live server keep their recorded fingerprint', () => {
  for (const [path, expected] of Object.entries(record.verified_files)) {
    assert.equal(createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex'), expected, path);
  }
});

test('a live function that imports a pinned commit still finds the exact recorded bytes there, and so does its way back', (t) => {
  for (const [name, live] of Object.entries(record.pinned_sources)) {
    assert.ok(record.live.includes(name), name);
    for (const source of [live, live.rollback]) {
      assert.match(source.commit, /^[0-9a-f]{40}$/);
      let bytes;
      try { bytes = execFileSync('git', ['show', `${source.commit}:${source.path}`], { cwd: root, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }); }
      catch { if (process.env.CI) assert.fail(`${name} v${source.live_version}: the pinned commit was not fetched, or no longer exists`); t.skip('the pinned commit is not in this clone'); return; }
      assert.equal(createHash('sha256').update(bytes).digest('hex'), source.sha256, `${name} v${source.live_version}`);
    }
  }
});
