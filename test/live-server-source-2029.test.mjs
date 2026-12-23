import test from 'node:test';
import assert from 'node:assert/strict';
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
