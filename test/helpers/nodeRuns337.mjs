// The preservation run (ZURIEL 337, 30.12.2026): every node test and check that no workflow starts in one of its commands, offline, in one minute.
// The rule and the waiting list are in test/node-runs-337.json; `node test/helpers/nodeRuns337.mjs` runs the rest.   ONLY=<part of a name>
// A run counts by what its tests said, not by its exit code: a file in which nothing passed, a test that skipped and is not on the list of allowed
// skips, a test the matrix names as evidence that skipped or never ran, and a plain script that never says it passed, all fail the run. The weekly
// browser run is read by the same words (fileJudge). Both print one line for every title and case the matrix names, for the ledger of its results.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = new URL('../../', import.meta.url);
const NAME_PATTERN = /--test-name-pattern[= ](?:'([^']*)'|"([^"]*)"|(\S+))/;

/** The real commands of one workflow: what its `run:` steps execute, each with its job, the variables its step is given and its name pattern.
 *  A comment, the name of a step and a path filter start nothing. A folded block, and a line that ends in `\`, are one command. A variable
 *  that the workflow gives in plain words is read as its value: a gate may start its file as "$ELS_COMPANION_TEST". */
export function commandsOf(text) {
  const lines = String(text).split('\n').map(raw => ({ indent: raw.search(/\S/), text: raw.trim() })).filter(line => line.text && !line.text.startsWith('#'));
  const below = (at, indent) => { const found = []; while (lines[at + 1] && lines[at + 1].indent > indent) found.push(lines[++at].text); return found; };
  const names = block => block.map(line => /^([A-Za-z_]\w*):/.exec(line)?.[1]).filter(Boolean);
  const values = block => Object.fromEntries(block.map(line => /^([A-Za-z_]\w*):\s*(['"]?)([^'"]+)\2$/.exec(line)).filter(hit => hit && !hit[3].includes('${{')).map(hit => [hit[1], hit[3].trim()]));
  const out = []; let job = null, jobs = false, outer = [], item = -1, step = null;
  const close = () => { const given = Object.assign({}, ...outer.map(block => block.values), ...(step?.values || []));
    for (const line of (step?.runs || []).map(command => command.replace(/\$(?:\{(\w+)\}|(\w+))/g, (whole, braced, bare) => given[braced || bare] ?? whole))) out.push({ line, job, env: [...new Set([...outer.flatMap(block => block.names), ...step.env, ...[...line.matchAll(/(?:^|\s)([A-Za-z_]\w*)=/g)].map(hit => hit[1])])],
    pattern: (found => found ? found[1] ?? found[2] ?? found[3] : null)(NAME_PATTERN.exec(line)) }); step = null; };
  for (let at = 0; at < lines.length; at++) {
    let { indent, text: line } = lines[at];
    if (indent === 0) jobs = line === 'jobs:';
    if (jobs && indent === 2 && /^[\w-]+:$/.test(line)) { close(); job = line.slice(0, -1); item = -1; outer = outer.filter(block => block.indent < 4); continue; }
    if (line === 'steps:') { item = lines[at + 1]?.indent ?? -1; continue; }
    if (item >= 0 && indent === item && line.startsWith('- ')) { close(); step = { env: [], values: [], runs: [] }; line = line.slice(2).trim(); indent += 2; }
    else if (item >= 0 && indent <= item) { close(); item = -1; }
    if (line === 'env:') { const block = below(at, indent); if (step && indent === item + 2) { step.env.push(...names(block)); step.values.push(values(block)); } else if (!step) outer.push({ indent, names: names(block), values: values(block) }); continue; }
    const run = step && indent === item + 2 && /^run:\s*(.*)$/.exec(line); if (!run) continue;
    const body = below(at, indent), block = /^([|>])[+-]?$/.exec(run[1]);
    const whole = !block ? [run[1].replace(/^(['"])(.*)\1$/, '$2')] : block[1] === '>' ? [body.join(' ')] : body.join('\n').replace(/\\\n/g, ' ').split('\n');
    // What follows ` # ` on a command line is a note, unless the mark stands inside a quoted word.
    step.runs.push(...whole.map(command => { const [head] = command.split(/\s#\s/); return (head.match(/['"]/g) || []).length % 2 ? command : head; }).map(command => command.replace(/\s+/g, ' ').trim()).filter(Boolean));
  }
  close();
  return out;
}

/** Every command of every workflow, with the workflow it is in. */
export function workflowCommands(at = root) {
  return readdirSync(new URL('.github/workflows/', at)).flatMap(flow => commandsOf(readFileSync(new URL(`.github/workflows/${flow}`, at), 'utf8')).map(command => ({ ...command, flow })));
}
/** What the workflows really start: their commands, and each package script that one of them calls. */
export function startedByWorkflows(at = root) {
  const flows = workflowCommands(at).map(command => command.line).join('\n');
  const scripts = JSON.parse(readFileSync(new URL('package.json', at), 'utf8')).scripts, called = name => new RegExp(`npm run ${name.replace(/[^\w-]/g, '\\$&')}(?![\\w:-])`).test(flows);
  // `npm run build` brings its prebuild and postbuild with it
  return flows + '\n' + Object.entries(scripts).filter(([name]) => called(name) || called(name.replace(/^(pre|post)/, ''))).map(([, line]) => line).join('\n');
}
const registry = at => JSON.parse(readFileSync(new URL('test/node-runs-337.json', at), 'utf8'));
export const waiting = (at = root) => registry(at).waiting;
/** What changes files of the repository while it runs, and so runs after all the others, one at a time. */
export const alone = (at = root) => registry(at).alone?.files || [];
/** The tests that may skip in one of the two runs, `file · title`, each with its reason. */
export const skips = (at = root) => registry(at).skips || {};
/** A check that never starts alone: the test that loads and runs it, which a workflow starts. */
export const through = (at = root) => registry(at).through || {};
/** Every node test and check there is. Browser tests have their own list (test/browser-runs-337.json). */
export function nodeCandidates(at = root) {
  const list = (dir, wanted) => readdirSync(new URL(dir, at)).filter(name => wanted.test(name)).map(name => dir + name);
  return [...list('test/', /\.test\.mjs$/).filter(file => !/browser(\.test)?\.mjs$/.test(file)), ...list('scripts/', /^test-.*\.mjs$/)];
}
/** Every node test and check that is left for this run: no workflow starts it, and it is not waiting. */
export function nodeRuns(at = root) {
  const started = startedByWorkflows(at), held = new Set([...Object.values(waiting(at)).flatMap(group => group.files), ...Object.keys(through(at))]);
  return nodeCandidates(at).filter(file => !started.includes(file) && !held.has(file));
}
const loads = at => (by, file) => [...readFileSync(new URL(by, at), 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)].some(hit => new URL(hit[1], new URL(by, at)).href === new URL(file, at).href);
/** One place for every node test and check, by name: a workflow starts it, or the preservation run does, or it waits with its reason. */
export function placeProblems({ candidates = nodeCandidates(), started = startedByWorkflows(), waiting: groups = waiting(), through: by = through(), exists = file => existsSync(new URL(file, root)), imports = loads(root) } = {}) {
  const out = [], seen = new Set(), known = new Set(candidates);
  for (const [name, group] of Object.entries(groups)) {
    if (!(group.why?.length > 20 && group.files?.length)) out.push(`${name}: no reason, or no file`);
    for (const file of group.files || []) {
      if (seen.has(file)) out.push(`${file}: is listed twice`);
      else if (!exists(file)) out.push(`${file}: is waiting and does not exist`);
      else if (started.includes(file)) out.push(`${file}: is waiting and a workflow starts it`);
      else if (!known.has(file)) out.push(`${file}: is waiting and is not a node test or check`);
      seen.add(file);
    }
  }
  for (const [file, test] of Object.entries(by)) {
    if (seen.has(file) || started.includes(file) || !known.has(file)) out.push(`${file}: has another place, or is not a node test or check`);
    else if (!started.includes(test)) out.push(`${file}: ${test} is not started by a workflow`);
    else if (!imports(test, file)) out.push(`${file}: ${test} does not load it`);
  }
  return out;
}

const HOLE = /\$\{[^}]*\}/;
/** A title as it is declared, with any text where a template fills it at run time. */
export const titlePattern = title => new RegExp(`^${String(title).split(HOLE).map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`);
/** The title of one case as it runs. A case is the value that fills the one place of a template, or the whole title. */
export function caseTitle(title, value) {
  const parts = String(title).split(HOLE);
  return value === '' ? title : parts.length === 2 && !titlePattern(title).test(value) ? parts.join(value) : value;
}
const WORST = ['failed', 'skipped', 'todo', 'passed'];
/** What a run said about one title, case by case: passed, failed, skipped, todo or missing. A title that ran more than once counts by its worst. */
export function caseStates(title, cases, seen) {
  return Object.fromEntries((cases?.length ? cases : ['']).map(value => {
    const wanted = caseTitle(title, value), found = seen.filter(one => one.title === wanted).map(one => one.state);
    return [value, WORST.find(state => found.includes(state)) || 'missing'];
  }));
}
/** What a run says about cases of a template that `cases` does not list: a register that asks for less than its test runs. Another title that the
 *  same `source` declares is not a case of this one. */
export function strayCases(title, cases, seen, source) {
  if (!cases?.length) return [];
  const known = new Set(cases.map(value => caseTitle(title, value))), wide = titlePattern(title);
  const others = [...source.matchAll(/\b(?:test|it)\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)].map(hit => hit[2].replace(/\\(.)/g, '$1')).filter(other => other !== title).map(titlePattern);
  return seen.filter(one => wide.test(one.title) && !known.has(one.title) && !others.some(other => other.test(one.title)));
}

/** Whether a file reports its tests one by one (node:test). A plain script does not: it says in its own words what passed. */
export const reportsTests = file => /['"]node:test['"]/.test(readFileSync(new URL(file, root), 'utf8'));
/** Whether a line of a plain script says that it passed: PASS, OK, so many passed. "0 passed" and "not ok" say the opposite. */
export const saysPassed = line => /\bPASS(?:ED)?\b|\bOK\b|"passed":\s*[1-9]|\b[1-9]\d* (?:\w+ )?passed\b|(?<!\b(?:not|0|0 \w+))\s(?:ok|passed)\s*$/.test(line);

/** Every test that the TAP of a run reports. `whole` is one that only holds other tests, and it passed only if one of them did. */
export function tapResults(output) {
  const seen = [], alive = new Map(); let closed = null;
  for (const line of String(output).split('\n')) {
    const plan = /^(\s*)1\.\.\d+\s*$/.exec(line); if (plan) { closed = { indent: plan[1].length, passed: alive.get(plan[1].length) || 0 }; alive.delete(plan[1].length); continue; }
    const hit = /^(\s*)(not ok|ok) \d+ - (.*?)( # (SKIP|TODO)\b.*)?$/.exec(line); if (!hit) continue;
    const indent = hit[1].length, parent = closed && closed.indent > indent ? closed : null; closed = null;
    const state = hit[5] === 'SKIP' ? 'skipped' : hit[5] === 'TODO' ? 'todo' : hit[2] !== 'ok' ? 'failed' : parent && !parent.passed ? 'skipped' : 'passed';
    if (state === 'passed') alive.set(indent, (alive.get(indent) || 0) + 1);
    seen.push({ title: hit[3].replace(/\\(.)/g, '$1'), state, whole: Boolean(parent) });
  }
  return seen;
}
/** What a plain script reports: each line that says it passed. A title is the beginning of such a line, so `titles` are looked for there. */
export const plainResults = (output, titles) => String(output).split('\n').map(line => line.trim()).filter(saysPassed)
  .flatMap(line => titles.filter(title => line.startsWith(title) && !/^\w/.test(line.slice(title.length))).map(title => ({ title, state: 'passed' })));
const caseTitles = titles => titles.flatMap(({ title, cases }) => (cases?.length ? cases.map(value => caseTitle(title, value)) : [title]));

/** What one run really said. A skip is not a pass: nothing counts unless a test passed, none failed and none skipped without leave (`skips`, by its
 *  exact title), and every test in `titles` passed in every one of its cases. `output` is the TAP of a node test; `tap: false` is a plain script: it
 *  has its exit code and the lines it prints, and one of them must say that it passed. Pure. */
export function judgeRun(output, { code = 0, titles = [], tap = true, skips = [] } = {}) {
  const wanted = titles.map(one => (typeof one === 'string' ? { title: one } : one));
  const seen = tap ? tapResults(output) : plainResults(output, caseTitles(wanted)), of = state => (tap ? seen.filter(one => !one.whole && one.state === state) : []);
  const count = { passed: of('passed').length, skipped: of('skipped').length, failed: of('failed').length }, problems = new Set();
  if (count.failed) problems.add(`${count.failed} failed`); else if (code !== 0) problems.add(`ended with code ${code}`);
  if (tap && !count.passed && !count.failed) problems.add(`no test passed (${count.skipped} skipped)`);
  if (!tap && code === 0 && !String(output).split('\n').some(saysPassed)) problems.add('it did not say that it passed');
  for (const one of of('skipped')) if (!skips.includes(one.title)) problems.add(`"${one.title}" skipped`);
  for (const { title, cases } of wanted) for (const [value, state] of Object.entries(caseStates(title, cases, seen))) {
    if (state !== 'passed') problems.add(`"${value ? caseTitle(title, value) : title}" ${{ todo: 'is a todo', missing: 'did not run' }[state] || state}`);
  }
  return { ...count, problems: [...problems] };
}

/** The line a run prints for one case of one title of the matrix, also for a case that the register does not list. The ledger reads it, and only from a
 *  command that starts one of the two runs. */
export const EVIDENCE_LINE = 'EVIDENCE_337 ';
/** One reading of a file for both runs: `named` is every title of the matrix by file (evidenceByFile), and a title that a proven cell leans on must
 *  pass. `unused(files)` are the allowed skips of these files that did not skip: such a line comes off the list. */
export function fileJudge(named, allowed = skips()) {
  const used = new Set(), leave = file => Object.keys(allowed).filter(key => key.startsWith(`${file} · `)).map(key => key.slice(file.length + 3));
  const judge = (file, output, code) => {
    const tap = reportsTests(file), mine = named.get(file) || [], seen = tap ? tapResults(output) : plainResults(output, caseTitles(mine));
    for (const { entry, title, cases } of mine) {
      for (const [value, state] of Object.entries(caseStates(title, cases, seen))) console.log(EVIDENCE_LINE + JSON.stringify({ entry, case: value, state }));
      for (const one of strayCases(title, cases, seen, readFileSync(new URL(file, root), 'utf8'))) console.log(EVIDENCE_LINE + JSON.stringify({ entry, case: one.title, state: one.state }));
    }
    for (const one of seen) if (one.state === 'skipped') used.add(`${file} · ${one.title}`);
    return { file, tap, ...judgeRun(output, { code, tap, skips: leave(file), titles: mine.filter(one => one.needed) }) };
  };
  judge.unused = files => Object.keys(allowed).filter(key => files.includes(key.split(' · ')[0]) && !used.has(key));
  return judge;
}

async function main() {
  const all = nodeRuns().filter(file => file.includes(process.env.ONLY || '')), results = [], from = Date.now(), last = alone();
  if (!all.length) throw new Error('nothing to run');
  const queue = all.filter(file => !last.includes(file)), after = all.filter(file => last.includes(file));
  const { evidenceByFile } = await import('../../scripts/lib/palaceMatrix2029.mjs'), judge = fileJudge(evidenceByFile(fileURLToPath(root)));
  const env = { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --import ${new URL('nodeLocalOnly337.mjs', import.meta.url).href}`.trim() };
  delete env.NODE_TEST_CONTEXT;
  const one = file => new Promise(done => {
    let all = ''; const keep = part => { all += part; };
    // A node test reports each of its tests; a plain check runs as the script it is, and says itself that it passed.
    const child = spawn(process.execPath, [...(reportsTests(file) ? [...(file.startsWith('test/') ? ['--test'] : []), '--test-reporter=tap'] : []), file], { cwd: fileURLToPath(root), env, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', keep); child.stderr.on('data', keep);
    const stop = setTimeout(() => { keep('\nstopped after two minutes'); child.kill('SIGKILL'); }, 120000);
    child.on('close', code => { clearTimeout(stop); done({ tail: all.slice(-5000), ...judge(file, all, code ?? 1) }); });
  });
  await Promise.all(Array.from({ length: Math.max(2, availableParallelism() * 2) }, async () => { while (queue.length) results.push(await one(queue.shift())); }));
  for (const file of after) results.push(await one(file));
  const failed = results.filter(result => result.problems.length), skipped = results.filter(result => result.skipped);
  for (const { file, tail, problems } of failed) console.log(`\n===== ${file}: ${problems.join('; ')}\n${tail}`);
  if (skipped.length) console.log(`\n${skipped.reduce((sum, result) => sum + result.skipped, 0)} tests skipped; none of them is counted as a proof: ${skipped.map(result => `${result.file} (${result.skipped})`).sort().join(', ')}`);
  console.log(`\n${results.length - failed.length} of ${results.length} passed in ${Math.round((Date.now() - from) / 1000)}s`);
  for (const { file, problems } of failed) console.log(`FAIL ${file}: ${problems.join('; ')}`);
  const unused = judge.unused(all); for (const key of unused) console.log(`FAIL ${key}: may skip, and did not: take it off \`skips\` in test/node-runs-337.json`);
  process.exitCode = failed.length || unused.length ? 1 : 0;
}
// Not awaited: the matrix module, which main loads, imports this one and would wait for it for ever.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
