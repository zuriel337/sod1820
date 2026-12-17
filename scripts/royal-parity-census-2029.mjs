// Royal parity gate, census part (ZURIEL 337, 17.12.2026): functional preservation + every page family.
// EXTEND_EXISTING: this is a module of scripts/royal-parity-2029.mjs (mode `census`) and of test/royal-parity-337.test.mjs, not a second test system.
// Static only: it reads two git refs (the live baseline and the candidate). No network, no site, no database.
//
//   node scripts/royal-parity-2029.mjs census [--base origin/main] [--head HEAD] [--out census.json]
//
// What it answers, from the code itself (so it covers thousands of addresses through their route family, not through samples):
//   routes     every <Route> of src/App2029.jsx at both refs, with the page files each one loads (static + lazy import closure)
//   shared     the files every page loads (static closure of App2029); a change there affects EVERY family
//   affected   per family: which routes load a changed file, and whether parity-families.json declares probes for that family
//   surface    changed files in the server / SEO / address / engine owners (api/, vercel.json, route legitimacy, sitemap, engines)
//   tokens     the functional inventory: server calls, navigation targets, button and aria labels, persistence keys, permission gates.
//              A token whose count dropped in the whole product is a LOST capability; a server call that did not exist at the baseline is a
//              NEW mechanism (a parallel implementation). Both are release blockers until an exact approval exists.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const FAMILIES_FILE = "docs/reviews/royal-unified-preview-20261217/parity-families.json";
const EXT = [".jsx", ".js", ".mjs", ".ts", ".tsx", ".css", ""];
const SOURCE_RE = /\.(?:jsx?|mjs|tsx?)$/;

const git = (args, opts = {}) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, ...opts });

/** Extract a ref's relevant trees into a temp directory (no checkout, no network). */
export function materialize(ref, dirs = ["src", "api", "public-reading-deploy"], extraFiles = ["vercel.json", "route-legitimacy.js"]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "royal-census-"));
  const tar = execFileSync("git", ["archive", ref, "--", ...dirs, ...extraFiles], { maxBuffer: 1024 * 1024 * 1024 });
  execFileSync("tar", ["-x", "-C", dir], { input: tar, maxBuffer: 1024 * 1024 * 1024 });
  return dir;
}

function walk(dir, rel = "", out = []) {
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) { if (e.name !== "node_modules" && e.name !== ".generated") walk(dir, r, out); } else out.push(r);
  }
  return out;
}

const importsOf = (code) => {
  const stat = []; const dyn = [];
  for (const m of code.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?:[^'";]*?\s+from\s+)?["']([^"']+)["']/g)) stat.push(m[1]);
  for (const m of code.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) dyn.push(m[1]);
  return { stat, dyn };
};

function resolver(files) {
  const set = new Set(files);
  return (from, spec) => {
    if (!spec.startsWith(".")) return null;
    const base = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));
    for (const e of EXT) if (set.has(base + e) && (e || path.posix.extname(base))) return base + e;
    for (const e of EXT.slice(0, 5)) if (set.has(`${base}/index${e}`)) return `${base}/index${e}`;
    return null;
  };
}

function closure(dir, resolve, entries, { dynamic }) {
  const seen = new Set(); const stack = [...entries];
  while (stack.length) {
    const f = stack.pop();
    if (!f || seen.has(f)) continue; seen.add(f);
    if (!SOURCE_RE.test(f)) continue;
    let code; try { code = fs.readFileSync(path.join(dir, f), "utf8"); } catch { continue; }
    const { stat, dyn } = importsOf(code);
    for (const s of stat) stack.push(resolve(f, s));
    if (dynamic) for (const s of dyn) stack.push(resolve(f, s));
  }
  return seen;
}

export function routeTable(dir) {
  const files = walk(dir); const resolve = resolver(files);
  const app = fs.readFileSync(path.join(dir, "src/App2029.jsx"), "utf8");
  const importMap = new Map();
  for (const m of app.matchAll(/(?:const\s+(\w+)\s*=\s*lazy\(\s*\(\)\s*=>\s*import\("([^"]+)"\)|import\s+(\w+)\s+from\s+"([^"]+)")/g)) {
    const f = resolve("src/App2029.jsx", m[2] || m[4]); if (f) importMap.set(m[1] || m[3], { file: f, lazy: Boolean(m[1]) });
  }
  const routes = [];
  for (const m of app.matchAll(/<Route\b([\s\S]*?)(?:\/>|<\/Route>)/g)) {
    const p = m[1].match(/path="([^"]+)"/)?.[1]; if (!p) continue;
    const comps = [...new Set([...m[1].matchAll(/<([A-Z]\w+)/g)].map((c) => c[1]))].filter((c) => importMap.has(c));
    routes.push({ path: p, components: comps, entries: comps.map((c) => importMap.get(c).file) });
  }
  // shared = static closure of the router file itself, minus the lazily loaded route components.
  const shared = closure(dir, resolve, ["src/App2029.jsx", ...[...importMap.values()].filter((v) => !v.lazy).map((v) => v.file)], { dynamic: false });
  const perRoute = new Map(routes.map((r) => [r.path, closure(dir, resolve, r.entries, { dynamic: true })]));
  return { routes, shared, perRoute, files };
}


/** Visible text of every <button>…</button>: the opening tag is scanned with balanced braces (so `=>` inside handlers cannot end it). */
export function buttonTexts(code) {
  const out = [];
  for (const m of code.matchAll(/<button\b/g)) {
    let i = m.index + 7; let depth = 0; let quote = null;
    for (; i < code.length; i++) {
      const c = code[i];
      if (quote) { if (c === quote && code[i - 1] !== "\\") quote = null; continue; }
      if (depth > 0 && (c === '"' || c === "'" || c === "`")) { quote = c; continue; }
      if (c === "{") depth++; else if (c === "}") depth--; else if (c === ">" && depth === 0) break;
    }
    if (code[i - 1] === "/") continue;
    const end = code.indexOf("</button>", i); if (end < 0) continue;
    let inner = code.slice(i + 1, end);
    for (let k = 0; k < 6 && /\{[^{}]*\}/.test(inner); k++) inner = inner.replace(/\{[^{}]*\}/g, " ");
    inner = inner.replace(/<[^>]*>/g, " ").replace(/^[^\p{L}\p{N}]+/u, "");
    if (/[\p{L}]/u.test(inner)) out.push(inner);
  }
  return out;
}

// --- functional inventory ---------------------------------------------------------------------------------------------
export function tokensOf(code) {
  const t = [];
  const add = (k, v) => { v = String(v).replace(/\s+/g, " ").replace(/^[^\p{L}\p{N}]+/u, "").trim(); if (v) t.push(`${k}:${v}`); };
  for (const m of code.matchAll(/\.rpc\(\s*["'`]([\w.]+)["'`]/g)) add("rpc", m[1]);
  for (const m of code.matchAll(/\.from\(\s*["'`]([\w.]+)["'`]\s*\)/g)) {
    const win = code.slice(m.index, m.index + 260);
    const op = win.match(/\.(select|insert|update|delete|upsert)\s*\(/)?.[1] || "select";
    add("table", `${m[1]}.${op}`);
  }
  for (const m of code.matchAll(/functions\.invoke\(\s*["'`]([\w-]+)["'`]/g)) add("fn", m[1]);
  for (const m of code.matchAll(/\bfetch\(\s*["'`]([^"'`$?]+)/g)) add("fetch", m[1]);
  for (const m of code.matchAll(/\b(?:to|href)=["'](\/[^"'{]*)["']/g)) add("nav", m[1]);
  for (const m of code.matchAll(/navigate\(\s*["'`](\/[^"'`$?]*)/g)) add("nav", m[1]);
  for (const m of code.matchAll(/aria-label=["']([^"'{}]+)["']/g)) add("label", m[1]);
  for (const m of code.matchAll(/\btitle=["']([^"'{}]{2,})["']/g)) add("label", m[1]);
  for (const txt of buttonTexts(code)) add("button", txt);
  for (const m of code.matchAll(/\b(?:local|session)Storage\.(?:get|set|remove)Item\(\s*["'`]([^"'`]+)["'`]/g)) add("storage", m[1]);
  // Shared mechanisms are reached through canonical components and hooks, not through direct calls: count their usage.
  for (const m of code.matchAll(/<([A-Z]\w*(?:Share|Reaction|Like|Save|Saved|Comment|Discourse|Search|Login|Account|Auth|Notif|Follow|Profile|Badge|Report|Issue|Media|Gallery|Video|Cipher|Tool|Workspace|Research|Progress)\w*)\b/g)) add("comp", m[1]);
  for (const m of code.matchAll(/\b(use(?:Save|Like|Follow|Comment|Search|Auth|Notif|Profile|Workspace|Saved|Feature|Research|Universal|Calculator|Share|Reaction)\w*)\s*\(/g)) add("hook", m[1]);
  for (const m of code.matchAll(/\b(isAdmin|useAuth|RequireAuth|AuthGate|FeatureClosedNotice|useFeatureFlag\w*|lock_[a-z_]+)\b/g)) add("gate", m[1]);
  return t;
}

export function inventory(dir) {
  const counts = new Map();
  for (const f of walk(dir).filter((x) => x.startsWith("src/") && SOURCE_RE.test(x))) {
    const code = fs.readFileSync(path.join(dir, f), "utf8");
    for (const tok of tokensOf(code)) counts.set(tok, (counts.get(tok) || 0) + 1);
  }
  return counts;
}

// --- server / SEO / address / engine surface ------------------------------------------------------------------------------
export const SURFACE = [
  /^api\//, /^vercel\.json$/, /^route-legitimacy\.js$/, /^public-reading-deploy\/(?:api|middleware|vercel)/, /^src\/lib\/(?:seo|publicPostUrls|publicReadingRelease2029|admittedNumbers2029|gematria|englishGematria|expressionIdentity)/,
  /^src\/lib\/research\/(?:canonicalGematria|compositeMethods|gematria|eventSystemMethodRuntime|numberCoreProjection)/, /^src\/lib\/numberIdentity/, /^scripts\/(?:gen-sitemap|gematria_calc_functions)/,
];

export function changedFiles(base, head) {
  return git(["diff", "--name-status", `${base}...${head}`]).split("\n").filter(Boolean).map((l) => { const [s, ...f] = l.split("\t"); return { status: s[0], file: f[f.length - 1] }; });
}

export function loadFamilies(root = process.cwd()) {
  try { return JSON.parse(fs.readFileSync(path.join(root, FAMILIES_FILE), "utf8")); } catch { return { families: [] }; }
}

/** A route can belong to more than one family (the number address serves both numbers and phrases). */
export function familiesOf(routePath, families) {
  return families.families.filter((f) => f.routes.includes(routePath)).map((f) => f.id);
}

export function census({ base = "origin/main", head = "HEAD", root = process.cwd() } = {}) {
  const baseDir = materialize(base); const headDir = materialize(head);
  try {
    const A = routeTable(baseDir); const B = routeTable(headDir);
    const fam = loadFamilies(root);
    const changed = changedFiles(base, head); const changedSet = new Set(changed.map((c) => c.file));
    const sharedChanged = [...B.shared].filter((f) => changedSet.has(f));
    const routeKey = (t) => t.routes.map((r) => r.path).sort();
    const routeDiff = { removed: routeKey(A).filter((p) => !routeKey(B).includes(p)), added: routeKey(B).filter((p) => !routeKey(A).includes(p)) };
    const routes = B.routes.map((r) => {
      const files = B.perRoute.get(r.path); const hit = [...files].filter((f) => changedSet.has(f));
      const family = familiesOf(r.path, fam);
      return { path: r.path, family, affected: sharedChanged.length > 0 || hit.length > 0, viaShared: sharedChanged.length > 0, changedFiles: hit };
    });
    const familyIds = new Set(fam.families.map((f) => f.id));
    const affectedFamilies = [...new Set(routes.filter((r) => r.affected).flatMap((r) => (r.family.length ? r.family : ["UNMAPPED"])))];
    const uncovered = affectedFamilies.filter((id) => id === "UNMAPPED" || !(fam.families.find((f) => f.id === id)?.probes?.length || fam.families.find((f) => f.id === id)?.expect));
    const unmapped = routes.filter((r) => !r.family.length).map((r) => r.path);
    const surface = changed.filter((c) => SURFACE.some((re) => re.test(c.file)));
    const invA = inventory(baseDir); const invB = inventory(headDir);
    const lost = []; const added = [];
    for (const [tok, n] of invA) if ((invB.get(tok) || 0) < n) lost.push({ token: tok, base: n, head: invB.get(tok) || 0 });
    for (const [tok, n] of invB) if (!invA.has(tok)) added.push({ token: tok, head: n });
    const newMechanisms = added.filter((a) => /^(?:rpc|table|fn|fetch):/.test(a.token));
    // Per changed UI file: what it drives at the baseline (server calls, gates, storage, navigation, buttons) and what of it is gone from THAT file.
    const group = (toks) => { const g = { net: [], gate: [], storage: [], nav: [], button: [], label: [] }; for (const t of toks) { const [k, ...v] = t.split(":"); const key = ["rpc", "table", "fn", "fetch"].includes(k) ? "net" : k; (g[key] || (g[key] = [])).push(v.join(":")); for (const x of Object.keys(g)) g[x] = [...new Set(g[x])]; } return g; };
    const readTokens = (dir, file) => { try { return tokensOf(fs.readFileSync(path.join(dir, file), "utf8")); } catch { return []; } };
    const changedComponents = changed.filter((c) => /^src\/.*\.(?:jsx|js|mjs)$/.test(c.file) && c.status !== "A").map((c) => {
      const before = readTokens(baseDir, c.file); const after = new Set(readTokens(headDir, c.file));
      const lostInFile = [...new Set(before)].filter((t) => !after.has(t));
      return { file: c.file, status: c.status, drives: group(before), lostInFile };
    }).filter((c) => Object.values(c.drives).some((v) => v.length));
    return {
      baseSha: git(["rev-parse", base]).trim(), headSha: git(["rev-parse", head]).trim(),
      changedComponents, base, head, routesBase: A.routes.length, routesHead: B.routes.length, routeDiff, sharedFiles: B.shared.size, sharedChanged,
      familiesDeclared: [...familyIds], affectedFamilies, uncoveredFamilies: uncovered, unmappedRoutes: unmapped, routes,
      surface: surface.map((s) => `${s.status} ${s.file}`), lostTokens: lost, newMechanisms, addedTokens: added.filter((a) => !newMechanisms.includes(a)),
    };
  } finally { fs.rmSync(baseDir, { recursive: true, force: true }); fs.rmSync(headDir, { recursive: true, force: true }); }
}

// ---- DESIGN IN PLACE enforcement (ZURIEL 337, journal cc9a1ef2): the release check -------------------------------------------------------
// One pure function over the artifacts the gate already produces (census, families report, manifest, approvals) plus an evidence file. It answers
// one question: is every existing capability either proven preserved at THIS head, or removed by an exact ZURIEL approval? Anything unproven blocks.
const PRODUCT_FILE = /^(?:src|api|public-reading-deploy)\/|^(?:vercel\.json|route-legitimacy\.js)$/;
const exact = (approvals, test) => approvals.some((a) => test(a) && /^[0-9a-f]{8}/i.test(String(a.decisionId || "")) && a.approvedBy === "ZURIEL");

/**
 * @param census        output of census() (must carry headSha)
 * @param families      output of families-compare (blockers, covered)
 * @param manifest      parity-families.json
 * @param approvals     parity-approvals.json approvals
 * @param evidence      parity-evidence.json entries: {kind:"role"|"urls", family?, role?, result, head, ref}
 * @param headSha       the commit being released
 * @param changedSince  (sha) => files changed between sha and headSha (injected so the check stays pure)
 */
export function releaseCheck({ census, families, manifest, approvals = [], evidence = [], headSha, changedSince = () => [] }) {
  const blockers = []; const add = (code, detail = {}) => blockers.push({ code, ...detail });
  const fresh = (sha) => Boolean(sha) && (sha === headSha || !changedSince(sha).some((f) => PRODUCT_FILE.test(f)));
  if (!census) add("census-missing"); else {
    if (!census.headSha || !fresh(census.headSha)) add("census-stale", { censusHead: census.headSha || null, note: "product files changed after the capability census; run census again" });
    if (census.routeDiff?.removed?.length) add("route-removed", { routes: census.routeDiff.removed });
    if (census.unmappedRoutes?.length) add("route-unmapped", { routes: census.unmappedRoutes });
    if (census.uncoveredFamilies?.length) add("family-uncovered", { families: census.uncoveredFamilies });
    for (const t of census.lostTokens || []) if (!exact(approvals, (a) => a.kind === "token" && a.token === t.token)) add("capability-lost", { token: t.token });
    for (const m of census.newMechanisms || []) if (!exact(approvals, (a) => a.kind === "mechanism" && a.token === m.token)) add("mechanism-added", { token: m.token });
    for (const row of census.surface || []) { const file = String(row).slice(2); if (!exact(approvals, (a) => a.file === file)) add("surface-changed", { file }); }
  }
  if (!families) add("families-report-missing"); else {
    if (families.blockers?.length) add("browser-parity-blocked", { count: families.blockers.length });
    const covered = new Set((families.covered || []).map((k) => String(k).split("/")[0] + "/" + String(k).split("/")[2]));
    for (const id of census?.affectedFamilies || []) for (const vp of ["mobile", "desktop"]) if (!covered.has(`${id}/${vp}`)) add("family-not-probed", { family: id, viewport: vp });
  }
  for (const f of manifest?.families || []) for (const role of f.rolesPending || []) {
    const ok = evidence.some((e) => e.kind === "role" && e.family === f.id && e.role === role && e.result === "PASS" && fresh(e.head));
    if (!ok) add("role-unverified", { family: f.id, role });
  }
  if (!evidence.some((e) => e.kind === "urls" && e.result === "PASS" && Number(e.uncovered) === 0 && fresh(e.head))) add("url-inventory-unverified");
  return { ok: blockers.length === 0, blockers };
}

// ---- URL inventory (ZURIEL 337, decision 8): every address class the site publishes, not only the page families --------------------------
// Read from the canonical sources only (the sitemap generators and the redirect/rewrite table), statically, at a git ref: no request reaches the live
// site. Each class is matched to the router (route table) and to a page family; a class with neither is reported, never silently ignored.
const LOC = /loc:\s*((?:'[^']*'|`[^`]*`|"[^"]*")(?:\s*\+\s*(?:'[^']*'|`[^`]*`|"[^"]*"|[A-Za-z_$][\w$.]*(?:\([^)]*\))?))*)/g;
const toClass = (expr) => {
  const parts = expr.split(/\s*\+\s*/).map((p) => p.trim()); let out = "";
  for (const part of parts) { const m = part.match(/^(['`"])(.*)\1$/s); out += m ? m[2].replace(/\$\{[^}]*\}/g, ":param") : ":param"; }
  return out.replace(/\/+$/, "") || "/";
};
export function urlClasses(dir) {
  const classes = new Set();
  for (const f of ["api/sitemap.js", "api/sitemap-public.js", "scripts/gen-sitemap.mjs"]) {
    let code; try { code = fs.readFileSync(path.join(dir, f), "utf8"); } catch { continue; }
    for (const m of code.matchAll(LOC)) { const c = toClass(m[1]); if (c.startsWith("/")) classes.add(c); }
  }
  let vercel = {}; try { vercel = JSON.parse(fs.readFileSync(path.join(dir, "vercel.json"), "utf8")); } catch { /* absent */ }
  const redirectSources = new Set([...(vercel.redirects || []), ...(vercel.rewrites || [])].map((r) => r.source).filter(Boolean));
  return { classes: [...classes].sort(), redirectSources: [...redirectSources].sort() };
}
const routeRegex = (p) => {
  // Router patterns (:param, trailing *) and the redirect table's own path-to-regexp patterns; a pattern that cannot be read matches nothing (reported, not guessed).
  try {
    const body = String(p).split("/").map((seg) => !seg ? "" : seg === "*" ? ".*" : /^:[A-Za-z_]+[*+]$/.test(seg) ? ".*" : /^:[A-Za-z_]+\??$/.test(seg) ? "[^/]+" : /[()]/.test(seg) ? seg : seg.replace(/[.+?^${}|[\]\\*]/g, "\\$&")).join("/");
    return new RegExp("^" + body + "/?$");
  } catch { return /^\b$/; }
};
export function urlInventory({ base = "origin/main", head = "HEAD", root = process.cwd() } = {}) {
  const baseDir = materialize(base); const headDir = materialize(head);
  try {
    const A = urlClasses(baseDir); const B = urlClasses(headDir); const fam = loadFamilies(root);
    const table = routeTable(headDir).routes.filter((r) => r.path !== "*").map((r) => ({ path: r.path, re: routeRegex(r.path) }));
    const sample = (c) => c.replace(/:param/g, "x");
    const rows = B.classes.map((c) => {
      const route = table.find((r) => r.re.test(sample(c)))?.path || null;
      const families = route ? familiesOf(route, fam) : [];
      const redirected = B.redirectSources.some((s) => routeRegex(s).test(sample(c)));
      return { class: c, route, families, redirected, status: families.length ? "covered" : redirected ? "redirect-only" : route ? "route-without-family" : "unmatched" };
    });
    const uncovered = rows.filter((r) => r.status === "route-without-family" || r.status === "unmatched");
    return {
      baseSha: git(["rev-parse", base]).trim(), headSha: git(["rev-parse", head]).trim(),
      classesBase: A.classes.length, classesHead: B.classes.length,
      removed: A.classes.filter((c) => !B.classes.includes(c)), added: B.classes.filter((c) => !A.classes.includes(c)),
      redirectsRemoved: A.redirectSources.filter((c) => !B.redirectSources.includes(c)), redirectsAdded: B.redirectSources.filter((c) => !A.redirectSources.includes(c)),
      rows, uncovered: uncovered.length, byStatus: rows.reduce((m, r) => (m[r.status] = (m[r.status] || 0) + 1, m), {}),
    };
  } finally { fs.rmSync(baseDir, { recursive: true, force: true }); fs.rmSync(headDir, { recursive: true, force: true }); }
}
