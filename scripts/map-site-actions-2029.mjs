// Site action map (ZURIEL 26.11.2026): every route, the guard that protects it, the role it needs, the writes and RPCs its code can
// reach, the buttons it renders, and the existing tests that mention it. Static analysis of src/App2029.jsx and the import graph;
// no runtime, no network, no new infrastructure. Output: docs/site-action-map-2029.json. Usage: node scripts/map-site-actions-2029.mjs [--check]
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { readActionRoutes } from './lib/siteActionRoutes2029.mjs';
import { PUBLIC_HISTORICAL_LECTURE_PATHS } from '../src/lib/publicReadingRelease2029.js';

const root = new URL('..', import.meta.url).pathname;
const read = (file) => readFileSync(join(root, file), 'utf8');
const app = read('src/App2029.jsx');

const asFile = (spec, from = 'src') => {
  const base = resolve(join(root, from), spec);
  for (const candidate of [base, `${base}.jsx`, `${base}.js`, `${base}.mjs`, join(base, 'index.jsx'), join(base, 'index.js')]) if (existsSync(candidate) && statSync(candidate).isFile()) return relative(root, candidate);
  return null;
};

// ── import-graph crawl (relative imports only, bounded depth) ──
const cache = new Map();
// A module that wraps many RPCs (supabaseApi2029.js has 125) must not credit all of them to every importer: only the exports an importer
// actually names are attributed to it.
const wrappers = new Map();
const wrapperMap = (file) => {
  if (wrappers.has(file)) return wrappers.get(file);
  const text = read(file), rpcCount = new Set([...text.matchAll(/\.rpc\(\s*["'`]([a-z_0-9]+)/g)].map((x) => x[1])).size, map = new Map();
  if (rpcCount > 8) for (const part of text.split(/\n(?=export )/)) { const name = (/^export\s+(?:async\s+)?(?:function\s+|const\s+|let\s+)(\w+)/.exec(part) || [])[1]; if (name) map.set(name, [...new Set([...part.matchAll(/\.rpc\(\s*["'`]([a-z_0-9]+)/g)].map((x) => x[1]))]); }
  const result = rpcCount > 8 ? map : null; wrappers.set(file, result); return result;
};
const analyse = (file) => {
  if (cache.has(file)) return cache.get(file);
  const text = read(file), info = { file, deps: [], rpcs: new Set(), writes: new Set(), buttons: new Set(), admin: /\bisAdmin\b/.test(text), auth: /\buseAuth\s*\(/.test(text) };
  for (const m of text.matchAll(/(?:import\s[^'"]*?from\s*|import\()\s*["'](\.[^"']+)["']/g)) { const dep = asFile(m[1], dirname(file)); if (dep && /\.(jsx?|mjs)$/.test(dep)) info.deps.push(dep); }
  if (!wrapperMap(file)) for (const m of text.matchAll(/\.rpc\(\s*["'`]([a-z_0-9]+)["'`]/g)) info.rpcs.add(m[1]);
  for (const m of text.matchAll(/import\s*\{([^}]+)\}\s*from\s*["'](\.[^"']+)["']/g)) {
    const dep = asFile(m[2], dirname(file)), wrap = dep && wrapperMap(dep);
    if (wrap) for (const spec of m[1].split(',')) { const name = spec.trim().split(/\s+as\s+/)[0]; for (const rpc of wrap.get(name) || []) info.rpcs.add(rpc); }
  }
  for (const m of text.matchAll(/\.from\(\s*["'`]([a-z_0-9]+)["'`]\s*\)\s*\.(insert|update|upsert|delete)/g)) info.writes.add(`${m[1]}.${m[2]}`);
  for (const m of text.matchAll(/<button\b[^>]*>\s*([^<{}\n]{1,60}?)\s*<\/button>/g)) info.buttons.add(m[1].trim());
  for (const m of text.matchAll(/<(?:button|a|Link|RoyalTile2029|RoyalRow2029)\b[^>]*?\b(?:aria-label|title)=["']([^"'{}]{2,60})["']/g)) info.buttons.add(m[1].trim());
  cache.set(file, info);
  return info;
};
// The shell/frame is shared by every page: it is mapped once as "frame", not attributed to each route.
const FRAME = /Sod2029Shell|SystemFrame2029|SystemToolDock|SystemBar|NavigationIcon|RazielSession|SiteFooter|Opening2029|Awakening2029/;
const crawl = (start, depth = 3, allowFrame = false) => {
  const seen = new Set(), queue = [[start, 0]], out = [];
  while (queue.length) {
    const [file, d] = queue.shift();
    if (seen.has(file) || !existsSync(join(root, file)) || (d > 0 && !allowFrame && FRAME.test(file))) continue;
    seen.add(file); const info = analyse(file); out.push(info);
    if (d < depth) for (const dep of info.deps) queue.push([dep, d + 1]);
  }
  return out;
};

// ── tests index (names only; nothing is run here) ──
const testFiles = [];
const walk = (dir) => { for (const name of readdirSync(join(root, dir)).sort()) { const p = `${dir}/${name}`; const s = statSync(join(root, p)); if (s.isDirectory()) { if (!['node_modules', 'fixtures'].includes(name)) walk(p); } else if (/\.(test|spec)?\.?(mjs|cjs|js|jsx|py)$/.test(name) && /(test|spec|browser)/.test(name)) testFiles.push(p); } };
for (const dir of ['test', 'tests']) if (existsSync(join(root, dir))) walk(dir);
const testText = new Map(testFiles.map((file) => [file, read(file)]));
const testsMentioning = (needles) => [...testText].filter(([, text]) => needles.some((n) => n && text.includes(n))).map(([file]) => file);

// ── routes ──
const SECTION = [[/^\/2029\/control/, 'admin'], [/^\/2029\/me|^\/community\/researcher\/me/, 'personal'], [/^\/(login|auth)/, 'auth'], [/^\/(post|posts|verified|tag|category|cross|languages)(\/|$)|^\/2029\/posts/, 'posts'],
  [/^\/(community|members|forum)/, 'community'], [/^\/(code|codes|els)(\/|$)/, 'ciphers'], [/^\/(gematria|number|2029\/gematria|2029\/number|2029\/calculator|research)/, 'gematria-numbers'],
  [/^\/(world|topic|researcher|gallery|heichal|היכל|video|or-geula|findings|reality|timeline|broadcasts|archive)/, 'world-library'], [/^\/(books|book|beit-midrash)/, 'books'],
  [/^\/(privacy|unsubscribe|updates|map|contact|stats|start|early-access|melech)/, 'services'], [/^\/?$|^\/2029$/, 'home']];
const sectionOf = (path) => (SECTION.find(([re]) => re.test(path)) || [null, 'other'])[1];
const routes = [];
for (const { path, guards, components: comps, sources } of readActionRoutes(app, { PUBLIC_HISTORICAL_LECTURE_PATHS })) {
  const files = sources.map(source => {
    const file = asFile(source);
    if (!file) throw new Error(`Cannot resolve ${source} on ${path}`);
    return file;
  });
  const reach = files.flatMap((f) => crawl(f));
  const uniq = (key) => [...new Set(reach.flatMap((info) => [...info[key]]))].sort();
  const section = sectionOf(path);
  const role = section === 'admin' ? 'admin' : section === 'personal' ? 'member' : reach.some((i) => i.admin) ? 'guest+member+admin-actions' : reach.some((i) => i.auth) ? 'guest+member-actions' : 'guest';
  routes.push({ path, section, role, guards, components: comps, files, rpcs: uniq('rpcs'), writes: uniq('writes'), buttons: uniq('buttons').slice(0, 80),
    tests: testsMentioning([`'${path}'`, `"${path}"`, `\`${path}`, ...comps]).slice(0, 12) });
}

// ── the shared system shell (ZURIEL, 4.12.2026; document 30 asks for every site surface AND the shared shell) ──
// The frame is excluded from every route above on purpose (it is not a route), so until now NO gate recorded what the shell lets a visitor do. It is mapped here once,
// as the section "shell": the RPCs and table writes its components reach, plus LANDMARKS: the functional anchors a visitor uses on every page (the side navigation,
// the context panel, the bottom bar, the "כאן" button, share, "עוד", the research feed, the assistant orb). A landmark is identified by what it does (its id, role or
// component), never by how it looks: colour, shape, composition and label text stay free. A landmark that disappears needs a ZURIEL decision like a route would.
const SHELL_START = ['src/components/experience2029/Sod2029Shell.jsx', 'src/components/experience2029/SystemFrame2029.jsx'];
const SHELL_FILES = readdirSync(join(root, 'src/components/experience2029')).filter((f) => /^(?:SystemFrame2029|SystemToolDock2029|SurfaceContextRail2029|SurfaceMapBar2029|ReadingContextRail2029|MorePanel2029|GlobalLivingRibbon2029|Sod2029Shell)\.jsx$/.test(f)).map((f) => `src/components/experience2029/${f}`).sort();
const LANDMARKS = [
  ['side-navigation', /id="sod29-desktop-navigation"/],
  ['context-panel', /<SurfaceContextRail2029\b/],
  ['reading-rail', /ReadingContextRail2029/],
  ['bottom-bar', /sod29-command-island[^"]*"[^>]*role="toolbar"|role="toolbar"[^>]*sod29-command-island/],
  ['here-button', /className="sod29-dock-here"/],
  ['share-button', /className="sod29-dock-share"/],
  ['more-button', /onClick=\{openMore\}/],
  ['research-feed-button', /openAttention\}/],
  ['assistant-orb', /<RazielOrb\b/],
  ['tool-dock-actions', /<SystemToolDockActions2029\b/],
  ['surface-map-bar', /SurfaceMapBar2029/],
  ['living-ribbon', /GlobalLivingRibbon2029/],
];
const shellInfos = SHELL_START.flatMap((f) => crawl(f, 2, true));
const shellUniq = (key) => [...new Set(shellInfos.flatMap((info) => [...info[key]]))].sort();
const shellText = SHELL_FILES.map(read).join('\n');
const shell = { section: 'shell', role: 'guest+member+admin-actions', files: SHELL_FILES, landmarks: LANDMARKS.filter(([, re]) => re.test(shellText)).map(([id]) => id).sort(), rpcs: shellUniq('rpcs'), writes: shellUniq('writes'), buttons: shellUniq('buttons').slice(0, 120),
  tests: testsMentioning(['SystemFrame2029', 'SystemToolDock2029', 'SurfaceContextRail2029', 'sod29-dock-here', 'sod29-command-island', 'sod29-desktop-navigation']).slice(0, 16) };
const rpcIndex = {};
for (const route of routes) for (const rpc of route.rpcs) (rpcIndex[rpc] ??= { routes: [] }).routes.push(route.path);
for (const rpc of Object.keys(rpcIndex)) rpcIndex[rpc].tests = testsMentioning([`'${rpc}'`, `"${rpc}"`, `${rpc}(`, `rpc/${rpc}`]).slice(0, 8);
const bySection = {};
for (const r of routes) { const s = (bySection[r.section] ??= { routes: 0, withTests: 0, rpcs: new Set(), writes: new Set(), buttons: 0 }); s.routes++; if (r.tests.length) s.withTests++; r.rpcs.forEach((x) => s.rpcs.add(x)); r.writes.forEach((x) => s.writes.add(x)); s.buttons += r.buttons.length; }
const summary = Object.fromEntries(Object.entries(bySection).map(([k, v]) => [k, { routes: v.routes, routesWithAnyTest: v.withTests, rpcs: v.rpcs.size, tableWrites: v.writes.size, buttonLabels: v.buttons }]));
summary.shell = { landmarks: shell.landmarks.length, rpcs: shell.rpcs.length, tableWrites: shell.writes.length, buttonLabels: shell.buttons.length };
const map = { as_of: '2026-11-30', capability_evidence: 'docs/system-map-gate.md#capability-check', source: 'src/App2029.jsx (JSX) + import graph (depth 3) + tests index; static analysis, nothing executed', routes, shell, rpcs: rpcIndex, summary,
  caveat: 'Reachable-by-import is an upper bound of what a route can do (shared components appear on many routes). Button labels are the literal JSX texts and aria-labels. A test listed here only mentions the route, component or RPC; it is not proof the action works end to end.' };
const json = JSON.stringify(map, null, 1) + '\n';
// The check compares what the CODE determines (routes, guards, roles, RPCs, writes, buttons). The lists of tests that mention a route change whenever any
// test file is added anywhere, so they are informational and do not make the map stale.
const withoutTests = (text) => JSON.stringify(JSON.parse(text, (key, value) => (key === 'tests' ? undefined : value)));
if (process.argv.includes('--check')) { const current = existsSync(join(root, 'docs/site-action-map-2029.json')) ? read('docs/site-action-map-2029.json') : ''; if (!current || withoutTests(current) !== withoutTests(json)) { console.error('docs/site-action-map-2029.json is stale: run node scripts/map-site-actions-2029.mjs'); process.exit(1); } console.log('site action map is current'); process.exit(0); }
writeFileSync(join(root, 'docs/site-action-map-2029.json'), json);
console.log(`routes ${routes.length}, rpcs ${Object.keys(rpcIndex).length}`); console.table(summary);
