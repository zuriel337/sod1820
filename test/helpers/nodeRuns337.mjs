// The preservation run (ZURIEL 337, 30.12.2026): every node test and check that no workflow names, offline, in one minute.
// The rule and the waiting list are in test/node-runs-337.json; `node test/helpers/nodeRuns337.mjs` runs the rest.   ONLY=<part of a name>
import { spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = new URL('../../', import.meta.url);
/** What the workflows really start: their own text, and each package script that one of them calls. */
export function startedByWorkflows(at = root) {
  const read = file => readFileSync(new URL(file, at), 'utf8');
  const flows = readdirSync(new URL('.github/workflows/', at)).map(name => read(`.github/workflows/${name}`)).join('\n');
  const scripts = JSON.parse(read('package.json')).scripts, called = name => new RegExp(`npm run ${name.replace(/[^\w-]/g, '\\$&')}(?![\\w:-])`).test(flows);
  // `npm run build` brings its prebuild and postbuild with it
  return flows + Object.entries(scripts).filter(([name]) => called(name) || called(name.replace(/^(pre|post)/, ''))).map(([, line]) => line).join('\n');
}
export const waiting = (at = root) => JSON.parse(readFileSync(new URL('test/node-runs-337.json', at), 'utf8')).waiting;
/** Every node test and check that is left for this run. Browser tests have their own list (test/browser-runs-337.json). */
export function nodeRuns(at = root) {
  const list = (dir, wanted) => readdirSync(new URL(dir, at)).filter(name => wanted.test(name)).map(name => dir + name);
  const started = startedByWorkflows(at), held = new Set(Object.values(waiting(at)).flatMap(group => group.files));
  return [...list('test/', /\.test\.mjs$/).filter(file => !/browser(\.test)?\.mjs$/.test(file)), ...list('scripts/', /^test-.*\.mjs$/)]
    .filter(file => !started.includes(file) && !held.has(file));
}

async function main() {
  const queue = nodeRuns().filter(file => file.includes(process.env.ONLY || '')), results = [], from = Date.now();
  if (!queue.length) throw new Error('nothing to run');
  const env = { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --import ${new URL('nodeLocalOnly337.mjs', import.meta.url).href}`.trim() };
  delete env.NODE_TEST_CONTEXT;
  const one = file => new Promise(done => {
    let tail = ''; const keep = part => { tail = (tail + part).slice(-5000); };
    const child = spawn(process.execPath, file.startsWith('test/') ? ['--test', file] : [file], { cwd: fileURLToPath(root), env, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', keep); child.stderr.on('data', keep);
    const stop = setTimeout(() => { keep('\nstopped after two minutes'); child.kill('SIGKILL'); }, 120000);
    child.on('close', code => { clearTimeout(stop); done({ file, ok: code === 0, tail }); });
  });
  await Promise.all(Array.from({ length: Math.max(2, availableParallelism() * 2) }, async () => { while (queue.length) results.push(await one(queue.shift())); }));
  const failed = results.filter(result => !result.ok);
  for (const { file, tail } of failed) console.log(`\n===== ${file}\n${tail}`);
  console.log(`\n${results.length - failed.length} of ${results.length} passed in ${Math.round((Date.now() - from) / 1000)}s`);
  for (const { file } of failed) console.log(`FAIL ${file}`);
  process.exitCode = failed.length ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
