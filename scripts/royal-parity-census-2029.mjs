// Capability guard, census part (ZURIEL 337, package 3): what a visitor could do before a change must still be possible after it.
// A module of scripts/royal-parity-2029.mjs (mode `census`) and of test/royal-parity-337.test.mjs. The routes are read by the
// existing route reader (scripts/lib/siteActionRoutes2029.mjs), the same one that builds docs/site-action-map-2029.json.
// Static only: it reads two git refs. No network, no site, no database.
//
//   node scripts/royal-parity-2029.mjs census [--base origin/main] [--head HEAD] [--out census.json]
//
// What it answers:
//   routes    an address that existed and is gone
//   lost      an action that an address could reach and no longer can: a server call, a link, a button, a control's name, a saved
//             preference, a permission gate. It is judged per address, so moving a control between files is not a loss, and removing the
//             save button of the number page is one even when another page still has a save button.
//   fewer     tokens that appear fewer times in the product but are still reachable everywhere (listed, never blocking)
//   unreached source files no address loads, and server functions nothing in the repository calls. Each needs a recorded decision.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseSync } from "vite";
import { readActionRoutes } from "./lib/siteActionRoutes2029.mjs";

const DIR = "docs/reviews/royal-unified-preview-20261217";
export const FAMILIES_FILE = `${DIR}/parity-families.json`;
export const APPROVALS_FILE = `${DIR}/parity-approvals.json`;
export const UNREACHED_FILE = `${DIR}/unreached-decisions.json`;
const SOURCE_RE = /\.(?:jsx?|mjs|tsx?)$/;
const TEST_RE = /\.test\.|\.browser\.|Fixtures?\d*\.|(?:^|\/)(?:fixtures?|__tests__)\//;

/** Extract a ref's relevant trees into a temp directory (no checkout, no network). */
export function materialize(ref, root = process.cwd()) {
  const git = (args) => execFileSync("git", args, { cwd: root, maxBuffer: 1024 * 1024 * 1024 });
  const wanted = ["src", "api", "public-reading-deploy", "supabase", "scripts", ".github", "vercel.json", "middleware.js", "middleware-core.js", "route-legitimacy.js", "vite.config.js", "2029.html"];
  const present = git(["ls-tree", "--name-only", ref]).toString().split("\n").filter((x) => wanted.includes(x));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "capability-"));
  execFileSync("tar", ["-x", "-C", dir], { input: git(["archive", ref, "--", ...present]), maxBuffer: 1024 * 1024 * 1024 });
  fs.writeFileSync(path.join(dir, "package.json"), '{"type":"module"}');
  return dir;
}

function walk(dir, rel, out = []) {
  if (!fs.existsSync(path.join(dir, rel))) return out;
  for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === ".generated") continue;
    const r = `${rel}/${e.name}`; if (e.isDirectory()) walk(dir, r, out); else out.push(r);
  }
  return out;
}

// --- what a file can do --------------------------------------------------------------------------------------------------
const clean = (v) => String(v).replace(/\s+/g, " ").replace(/^[^\p{L}\p{N}/]+/u, "").trim();
const literals = (node, out = []) => {   // every string inside an expression, without entering nested elements
  if (!node || typeof node !== "object") return out;
  if (Array.isArray(node)) { for (const n of node) literals(n, out); return out; }
  if (node.type === "Literal" && typeof node.value === "string") out.push(node.value);
  else if (node.type === "TemplateLiteral") out.push(node.quasis.map((q) => q.value.cooked).join("…"));
  if (/^JSXElement|^JSXFragment/.test(node.type || "") || (node.type === "BinaryExpression" && node.operator !== "+")) return out;   // a comparison is not shown; a joined text is
  for (const [k, v] of Object.entries(node)) if (v && typeof v === "object" && k !== "quasis") literals(v, out);
  return out;
};
const shownText = (node) => {   // the words inside a control
  const out = [];
  const go = (n) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(go);
    if (n.type === "JSXText") return out.push(n.value);
    if (n.type === "JSXExpressionContainer") return literals(n.expression).forEach((x) => /[֐-׿]/.test(x) && out.push(x));
    if (n.children) go(n.children);
  };
  go(node.children); return clean(out.join(" "));
};
const CONTROL = new Set(["button", "a", "summary", "input", "select", "textarea", "label"]);
const GATES = /^(?:isAdmin|RequireAuth|AuthGate|Locked|FramedGate2029|FeatureClosedNotice)$/;

export function parseFile(file, code) {
  const parsed = parseSync(file.replace(/\.(?:js|mjs)$/, ".jsx"), code);
  if (parsed.errors.length && !parsed.program?.body?.length) throw new Error(`${file}: ${parsed.errors[0].message}`);
  const stat = []; const dyn = []; const tokens = [];
  const add = (kind, value) => { const v = clean(value); if (v && /[\p{L}\p{N}/]/u.test(v)) tokens.push(`${kind}:${v}`); };
  const first = (call) => { const a = call.arguments?.[0]; return a?.type === "Literal" && typeof a.value === "string" ? a.value : a?.type === "TemplateLiteral" ? a.quasis[0].value.cooked : null; };
  const nav = (v) => { if (/^\/[^/]/.test(v) || v === "/") add("nav", v.split(/[?#…]/)[0]); };
  const go = (n) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) { for (const x of n) go(x); return; }
    if ((n.type === "ImportDeclaration" || n.type === "ExportNamedDeclaration" || n.type === "ExportAllDeclaration") && n.source) stat.push(n.source.value);
    else if (n.type === "ImportExpression" && typeof n.source?.value === "string") dyn.push(n.source.value);
    else if (n.type === "CallExpression") {
      const name = n.callee.property?.name || n.callee.name; const arg = first(n); const owner = n.callee.object;
      if (arg) {
        if (name === "rpc") add("server", `rpc ${arg}`);
        else if (name === "invoke" && (owner?.property?.name === "functions")) add("server", `function ${arg}`);
        else if (name === "fetch" && arg.startsWith("/")) add("server", `fetch ${arg.split("?")[0]}`);
        else if (name === "navigate") nav(arg);
        else if (/^(?:get|set|remove)Item$/.test(name || "") && /Storage$/.test(owner?.name || owner?.property?.name || "")) add("saved", arg);
      }
      if (/^(?:insert|update|upsert|delete)$/.test(name || "") && owner?.callee?.property?.name === "from" && first(owner)) add("server", `${name} ${first(owner)}`);
    } else if (n.type === "Property" && /^(?:to|href|path)$/.test(n.key?.name || n.key?.value || "")) literals(n.value).forEach(nav);
    else if (n.type === "Property" && (n.key?.name || n.key?.value) === "label") literals(n.value).forEach((v) => /[֐-׿]/.test(v) && add("name", v));
    else if (n.type === "Identifier" || n.type === "JSXIdentifier") { if (GATES.test(n.name)) add("gate", n.name); }
    else if (n.type === "JSXElement") {
      const el = n.openingElement; const tag = el.name.name || el.name.property?.name || "";
      const has = (k) => el.attributes.some((a) => a.name?.name === k);
      const control = CONTROL.has(tag) || /^[A-Z]/.test(tag) || has("onClick");
      for (const a of el.attributes) {
        const k = a.name?.name; if (!k || !a.value) continue;
        if (k === "to" || k === "href") literals(a.value).forEach(nav);
        else if (control && (k === "aria-label" || k === "title")) literals(a.value).forEach((v) => add("name", v));
      }
      if (tag === "button" || tag === "summary") add("button", shownText(n));
    }
    for (const [k, v] of Object.entries(n)) if (v && typeof v === "object" && k !== "parent") go(v);
  };
  go(parsed.program);
  return { stat, dyn, tokens: [...new Set(tokens)] };
}

// --- what each address can reach -------------------------------------------------------------------------------------------
export async function readTree(dir) {
  const files = ["src", "api", "public-reading-deploy", "supabase/functions"].flatMap((d) => walk(dir, d)).concat(["route-legitimacy.js", "middleware.js", "middleware-core.js"].filter((f) => fs.existsSync(path.join(dir, f))));
  const known = new Set(files); const cache = new Map();
  const info = (f) => { if (!cache.has(f)) cache.set(f, SOURCE_RE.test(f) ? parseFile(f, fs.readFileSync(path.join(dir, f), "utf8")) : { stat: [], dyn: [], tokens: [] }); return cache.get(f); };
  const resolve = (from, spec) => {
    if (!spec.startsWith(".")) return null;
    const base = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec.split("?")[0]));
    return ["", ".jsx", ".js", ".mjs", ".ts", ".tsx", "/index.jsx", "/index.js"].map((e) => base + e).find((f) => known.has(f)) || null;
  };
  const closure = (entries, skip = new Set()) => {
    const seen = new Set(); const stack = entries.filter(Boolean);
    while (stack.length) { const f = stack.pop(); if (seen.has(f) || skip.has(f)) continue; seen.add(f); const i = info(f); for (const s of [...i.stat, ...i.dyn]) { const r = resolve(f, s); if (r) stack.push(r); } }
    return seen;
  };
  const APP = "src/App2029.jsx";
  const lists = await import(pathToFileURL(path.join(dir, "src/lib/publicReadingRelease2029.js")).href);
  const table = readActionRoutes(fs.readFileSync(path.join(dir, APP), "utf8"), lists)
    .map((r) => ({ path: r.path, guards: r.guards, entries: r.sources.map((s) => resolve(APP, s)) }));
  // The frame is everything the application loads that is not one address's own page.
  const pages = new Set(table.flatMap((r) => r.entries).filter(Boolean));
  const frame = closure(["src/main2029.jsx", APP], pages);
  const reach = new Map([["(frame)", frame], ...table.map((r) => [r.path, closure(r.entries)])]);
  const tokens = new Map([...reach].map(([p, fs_]) => [p, new Set([...fs_].flatMap((f) => info(f).tokens))]));
  for (const r of table) for (const g of r.guards) tokens.get(r.path).add(`gate:${g.guard} ${g.flag || ""}`.trim());
  const config = path.join(dir, "vite.config.js"); const aliased = fs.existsSync(config) ? fs.readFileSync(config, "utf8") : "";   // modules the build puts in place of a library
  const served = closure(files.filter((f) => /^(?:api|public-reading-deploy|supabase)\//.test(f) || !f.includes("/") || aliased.includes(f)));
  const reached = new Set([...reach.values()].flatMap((s) => [...s])); for (const f of served) reached.add(f);
  const unreached = files.filter((f) => f.startsWith("src/") && SOURCE_RE.test(f) && !TEST_RE.test(f) && !reached.has(f));
  const counts = new Map(); for (const f of files.filter((x) => x.startsWith("src/") && SOURCE_RE.test(x) && !TEST_RE.test(x))) for (const t of info(f).tokens) counts.set(t, (counts.get(t) || 0) + 1);
  return { routes: table.map((r) => r.path), reach, tokens, unreached, counts, idleFunctions: idleFunctions(dir) };
}

/** Server functions that nothing in the repository names. A schedule or an outside service may still call them. */
function idleFunctions(dir) {
  const root = "supabase/functions"; if (!fs.existsSync(path.join(dir, root))) return [];
  const names = fs.readdirSync(path.join(dir, root), { withFileTypes: true }).filter((e) => e.isDirectory() && !e.name.startsWith("_")).map((e) => e.name);
  const texts = ["src", "api", "public-reading-deploy", "supabase", "scripts", ".github"].flatMap((d) => walk(dir, d)).concat(fs.readdirSync(dir)).filter((f) => /\.(?:jsx?|mjs|tsx?|sql|ya?ml|toml|py|sh)$/.test(f) && !/capabilit|parity/.test(f)).map((f) => [f, fs.readFileSync(path.join(dir, f), "utf8")]);
  return names.filter((n) => !texts.some(([f, t]) => !f.startsWith(`${root}/${n}/`) && t.includes(n) && new RegExp(`(?:functions/v1/|invoke\\(\\s*["'\`]|["'\`/])${n}(?![\\w-])`).test(t)));
}

// --- the comparison ------------------------------------------------------------------------------------------------------
export function compareTrees(a, b) {
  const lost = new Map();
  for (const [route, before] of a.tokens) {
    const after = b.tokens.get(route); if (!after) continue;   // a removed address is reported as such
    const frame = b.tokens.get("(frame)");
    for (const t of before) if (!after.has(t) && !frame.has(t)) lost.set(t, [...(lost.get(t) || []), route]);
  }
  const everywhere = new Set([...b.tokens.values()].flatMap((s) => [...s]));
  return {
    routes: b.routes.length,
    removedRoutes: a.routes.filter((r) => !b.routes.includes(r)), addedRoutes: b.routes.filter((r) => !a.routes.includes(r)),
    lost: [...lost].map(([token, where]) => ({ token, where, gone: !everywhere.has(token) })).sort((x, y) => x.token.localeCompare(y.token)),
    fewer: [...a.counts].filter(([t, n]) => (b.counts.get(t) || 0) < n && !lost.has(t)).map(([token, n]) => ({ token, before: n, after: b.counts.get(token) || 0 })),
    unreached: b.unreached, newlyUnreached: b.unreached.filter((f) => !a.unreached.includes(f)),
    idleFunctions: b.idleFunctions, newlyIdleFunctions: b.idleFunctions.filter((f) => !a.idleFunctions.includes(f)),
  };
}

export async function census({ base = "origin/main", head = "HEAD", root = process.cwd() } = {}) {
  const dirs = [materialize(base, root), materialize(head, root)];
  try { const [a, b] = [await readTree(dirs[0]), await readTree(dirs[1])]; return { base, head, ...compareTrees(a, b), headTokens: new Set([...b.tokens.values()].flatMap((s) => [...s])) }; }
  finally { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); }
}

// --- approvals -----------------------------------------------------------------------------------------------------------
// removed  {kind:"removed", token|route, where:["/number/:value"] | "everywhere", decisionId, approvedBy:"ZURIEL"}   the owner decided to give it up
// renamed  {kind:"renamed", token, to, where}   same action, other words: `to` must be reachable in the new tree, so it cannot hide a removal
export function readJson(file, root = process.cwd()) { try { return JSON.parse(fs.readFileSync(path.join(root, file), "utf8")); } catch { return null; } }
export function readJsonAt(ref, file, root = process.cwd()) { try { return JSON.parse(execFileSync("git", ["show", `${ref}:${file}`], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })); } catch { return null; } }
const covers = (entry, where) => entry.where === "everywhere" || where.every((r) => (entry.where || []).includes(r));
const decided = (entry) => entry.approvedBy === "ZURIEL" && /^[0-9a-f]{8}/i.test(String(entry.decisionId || ""));

/** Losses with no exact entry. An entry that was already on the base was used by the change that brought it, and does not count again. */
export function unapproved(result, approvals = [], alreadyUsed = []) {
  const used = new Set(alreadyUsed.map((e) => JSON.stringify(e))); const fresh = approvals.filter((e) => !used.has(JSON.stringify(e)));
  const kindOf = (t) => t.split(":")[0];
  const ok = ({ token, where }) => fresh.some((e) => e.token === token && covers(e, where) && (
    (e.kind === "removed" && decided(e)) || (e.kind === "renamed" && e.to !== token && kindOf(e.to || "") === kindOf(token) && ["button", "name"].includes(kindOf(token)) && result.headTokens.has(e.to))));
  return {
    routes: result.removedRoutes.filter((r) => !fresh.some((e) => e.kind === "removed" && e.route === r && decided(e))),
    lost: result.lost.filter((l) => !ok(l)),
  };
}

export const undecided = (result, decisions) => ({
  files: result.unreached.filter((f) => !decisions?.files?.[f]), functions: result.idleFunctions.filter((f) => !decisions?.functions?.[f]),
});

export function loadFamilies(root = process.cwd()) { return readJson(FAMILIES_FILE, root) || { families: [] }; }
