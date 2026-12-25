// Package 7: one live source for the locks. An area the release opens is open from the first frame with no read of its own; when the flag table that
// the frame already reads says "closed", the page, the menu and the footer close together, with no build. A read that failed changes nothing.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));
const scratch = await mkdtemp(join(tmpdir(), "live-locks-"));
after(() => rm(scratch, { recursive: true, force: true }));
await writeFile(join(scratch, "auth.js"), "export const useAuth = () => globalThis.__viewer;\n");
await writeFile(join(scratch, "supabase.js"), "export const getSiteFlags = options => globalThis.__read(options);\n");
await build({
  stdin: { contents: `
    import React from "react";
    import { useFeatureState, learnSiteFlags } from "./src/lib/featureState.js";
    import { closedAreaFlag, publicReleaseLock } from "./src/lib/closedAreas2029.js";
    import { useLockRefreshOnReturn } from "./src/lib/lockRefresh2029.js";
    import { razielSiteLinkState } from "./src/lib/research/razielSessionRequest2029.js";
    export { learnSiteFlags, publicReleaseLock, closedAreaFlag, razielSiteLinkState, useFeatureState, useLockRefreshOnReturn, React };
    export { createRoot } from "react-dom/client";
  `, loader: "jsx", resolveDir: root },
  bundle: true, platform: "node", format: "esm", outfile: join(scratch, "b.mjs"), logLevel: "silent",
  define: { __SOD_2029_BUILD__: "true", "import.meta.env": JSON.stringify({ VITE_PUBLIC_READING_RELEASE: "public-reading-20261101" }), "process.env.NODE_ENV": '"production"' },
  plugins: [{ name: "stubs", setup(b) {
    b.onResolve({ filter: /\/AuthContext\.jsx$/ }, () => ({ path: join(scratch, "auth.js") }));
    b.onResolve({ filter: /\/supabase\.js$/ }, () => ({ path: join(scratch, "supabase.js") }));
  } }],
});

const VIEWERS = {
  visitor: { user: null, isAdmin: false, loading: false }, member: { user: { id: "m" }, isAdmin: false, loading: false },
  administrator: { user: { id: "a" }, isAdmin: true, loading: false },
};
const OPEN = ["lock_world", "lock_number", "lock_gematria", "lock_books", "lock_els"];
const row = (key, enabled, mode = "all", message = "סגור לעבודה") => ({ [key]: { key, enabled, mode, message } });

// react-dom reads the window at import time, so the DOM is ready first.
const { JSDOM } = await import("jsdom");
const dom = new JSDOM("<!doctype html><div id=app></div>", { url: "https://sod1820.co.il/", pretendToBeVisual: true });
for (const key of ["window", "document"]) globalThis[key] = key === "window" ? dom.window : dom.window.document;
after(() => dom.window.close());
// Turns of the event loop, not a stretch of time: on a busy machine each turn is slower, and React still gets all of its turns.
const settle = async () => { for (let turn = 0; turn < 20; turn++) await new Promise(done => setTimeout(done, 1)); };
let n = 0;
const fresh = () => import(pathToFileURL(join(scratch, "b.mjs")) + `?${++n}`); // a new tab each time: the live table is empty

async function mount(m, flags, viewer) {
  globalThis.__viewer = VIEWERS[viewer];
  const seen = {}, host = dom.window.document.createElement("div"), appRoot = m.createRoot(host);
  const One = ({ flag, options }) => { seen[flag] = m.useFeatureState(flag, options); return null; };
  const Footer = () => { m.useLockRefreshOnReturn(); return null; };
  appRoot.render(m.React.createElement(m.React.Fragment, null, m.React.createElement(Footer, { key: "footer" }), flags.map(([flag, options]) => m.React.createElement(One, { key: flag, flag, options }))));
  await settle();
  return { seen, end: async () => { appRoot.unmount(); await settle(); } };
}

test("before any read, every area the release opens is open, and it asks for nothing", async () => {
  const m = await fresh(); let reads = 0; globalThis.__read = async () => { reads++; return {}; };
  const page = await mount(m, OPEN.map(flag => [flag, { requireFlag: true }]), "visitor");
  for (const flag of OPEN) { assert.equal(page.seen[flag].allowed, true, flag); assert.equal(page.seen[flag].loading, false, flag); }
  assert.equal(reads, 0, "these areas add no request");
  await page.end();
});

test("the read the frame already makes for the Hall closes another area everywhere, for a visitor and a member, with its own message", async () => {
  for (const viewer of ["visitor", "member"]) for (const flag of OPEN) {
    const m = await fresh(); let reads = 0;
    globalThis.__read = async () => { reads++; return { ...row("lock_heichal", false), ...row(flag, true) }; };
    const page = await mount(m, [...OPEN.map(f => [f, { requireFlag: true }]), ["lock_heichal", { requireFlag: true, readPublic: true }]], viewer);
    assert.equal(reads, 1, "one read for all of them");
    assert.equal(page.seen[flag].blocked, true, `${flag} · ${viewer}`); assert.equal(page.seen[flag].message, "סגור לעבודה");
    for (const other of OPEN.filter(f => f !== flag)) assert.equal(page.seen[other].allowed, true, `${other} stays open while ${flag} is closed`);
    assert.equal(page.seen.lock_heichal.allowed, true);
    await page.end();
  }
});

test("a registered-only row lets a member in and offers a visitor to sign in; the administrator always passes", async () => {
  for (const [viewer, allowed] of [["visitor", false], ["member", true], ["administrator", true]]) {
    const m = await fresh(); globalThis.__read = async () => ({ ...row("lock_heichal", false), ...row("lock_els", true, "anon") });
    const page = await mount(m, [["lock_els", {}], ["lock_heichal", { requireFlag: true, readPublic: true }]], viewer);
    assert.equal(page.seen.lock_els.allowed, allowed, viewer); assert.equal(page.seen.lock_els.showLogin, viewer === "visitor");
    await page.end();
  }
});

test("a failed or empty read keeps the last known state: open stays open, closed stays closed", async () => {
  const m = await fresh(); globalThis.__read = async () => ({});
  const page = await mount(m, [["lock_number", { requireFlag: true }], ["lock_heichal", { requireFlag: true, readPublic: true }]], "visitor");
  assert.equal(page.seen.lock_number.allowed, true); assert.equal(page.seen.lock_heichal.allowed, false, "the Hall opens only by its own row");
  m.learnSiteFlags(row("lock_number", true)); await settle(); assert.equal(page.seen.lock_number.allowed, false);
  m.learnSiteFlags({}); m.learnSiteFlags(null); await settle(); assert.equal(page.seen.lock_number.allowed, false);
  m.learnSiteFlags(row("lock_number", false)); await settle(); assert.equal(page.seen.lock_number.allowed, true, "and it opens again with no build");
  await page.end();
});

test("a tab that comes back asks again once after a minute, and not before", async () => {
  const m = await fresh(); let reads = 0; globalThis.__read = async () => { reads++; return row("lock_world", true); };
  const page = await mount(m, [["lock_world", {}], ["lock_books", {}]], "visitor");
  const back = async () => { dom.window.document.dispatchEvent(new dom.window.Event("visibilitychange")); await settle(); };
  await back(); assert.equal(reads, 0, "nothing was read yet: the page's own read comes first");
  m.learnSiteFlags(row("lock_world", false)); await back(); assert.equal(reads, 0, "fresh");
  m.learnSiteFlags(row("lock_world", false), Date.now() - 61000); await back(); await back();
  assert.equal(reads, 1); assert.equal(page.seen.lock_world.blocked, true);
  await page.end(); m.learnSiteFlags(row("lock_world", false), Date.now() - 61000); await back(); assert.equal(reads, 1, "no listener is left behind");
});

test("what the release keeps closed is not opened by a row alone", async () => {
  const m = await fresh();
  for (const flag of ["lock_raziel_site", "lock_life_journey", "lock_context_actions", "lock_context_tools", "unknown"])
    assert.equal(m.publicReleaseLock(flag, { enabled: false, mode: "all" }).enabled, true, flag);
  assert.equal(m.publicReleaseLock("lock_heichal", null).enabled, true);
  assert.equal(m.publicReleaseLock("lock_heichal", { enabled: false, mode: null }).enabled, false);
});

test("the admin center's answer and the page's answer are the same, for every open area and every row", async () => {
  for (const flag of OPEN) for (const enabled of [true, false]) for (const mode of ["all", "anon", null]) {
    const m = await fresh(); globalThis.__read = async () => ({});
    const page = await mount(m, [[flag, {}]], "visitor"), table = row(flag, enabled, mode);
    m.learnSiteFlags(table); await settle();
    assert.equal(m.publicReleaseLock(flag, table[flag]).enabled, page.seen[flag].enabled, `${flag} ${enabled} ${mode}`);
    assert.equal(m.publicReleaseLock(flag, table[flag]).mode, page.seen[flag].mode, `${flag} ${enabled} ${mode}`);
    await page.end();
  }
});

const app = readFileSync(join(root, "src/App2029.jsx"), "utf8");
test("the footer closes exactly the addresses whose page carries the same flag", async () => {
  const m = await fresh();
  const wrapped = [...app.matchAll(/<Route path="([^"]+)" element=\{<(?:Locked|FramedGate2029) flag="(lock_(?:world|number|books|els))"/g)].map(([, path, flag]) => [path.replace(/:\w+/, "1820"), flag]);
  assert.match(app, /function BooksEntry2029[\s\S]{0,300}<Locked flag="lock_books"[^>]*><PublicLibraryContinuity2029Page/, "the public library is behind the same lock as the full one");
  wrapped.push(["/books", "lock_books"], ["/book/1820", "lock_books"]);
  assert.ok(wrapped.length >= 9);
  for (const [path, flag] of wrapped) {
    assert.equal(m.closedAreaFlag(path, row(flag, true)), flag, path);
    assert.equal(m.closedAreaFlag(`${path}?a=1#b`, row(flag, true)), flag, path);
    assert.equal(m.closedAreaFlag(path, row(flag, false)), null); assert.equal(m.closedAreaFlag(path, null), null);
  }
  const all = Object.assign({}, ...["lock_world", "lock_number", "lock_books", "lock_els"].map(flag => row(flag, true)));
  for (const path of ["/", "/post", "/community/chat", "/findings", "/number", "/gematria", "/heichal", "/codes/x", "", null]) assert.equal(m.closedAreaFlag(path, all), null, String(path));
});

test("Raziel and the site search follow the same live table", async () => {
  const m = await fresh();
  assert.equal(m.razielSiteLinkState({ href: "/world" }), "open");
  m.learnSiteFlags({ ...row("lock_world", true), ...row("lock_books", false) });
  assert.equal(m.razielSiteLinkState({ href: "/world" }), "closed"); assert.equal(m.razielSiteLinkState({ href: "/books" }), "open");
  m.learnSiteFlags(row("lock_world", false)); assert.equal(m.razielSiteLinkState({ href: "/world" }), "open");
  // The one search of the site (package 17): the header panel, the Home field and the Hall field read their results from this hook.
  const results = readFileSync(join(root, "src/components/experience2029/useSiteSearch2029.js"), "utf8"), search = readFileSync(join(root, "src/components/experience2029/SiteSearch2029.jsx"), "utf8");
  assert.match(results, /closedAreaFlag\(href, locks\) === null/); assert.match(results, /\.filter\(item => offered\(item\.href\)\);/);
  assert.match(results, /HALL\.test\(href\) && publicReleaseLock\("lock_heichal", locks\?\.lock_heichal\)\.enabled/); assert.equal(search.match(/useSiteSearch2029\(query/g).length, 2);
  assert.match(search, /offered\("\/world"\) \?/);
});

test("the admin center lists the same flags the screens ask for, through the same rule", () => {
  const files = readdirSync(join(root, "src"), { recursive: true }).filter(f => /\.jsx?$/.test(f) && !/\.test\./.test(f));
  const asked = new Set(files.flatMap(f => [...readFileSync(join(root, "src", f), "utf8").matchAll(/(?:useFeatureState\(|(?:<Locked|<FramedGate2029) flag=)"(lock_\w+)"/g)].map(x => x[1])));
  const admin = readFileSync(join(root, "src/components/admin2029/AdminGateSettings2029.jsx"), "utf8");
  const listed = new Set([.../PROJECTED_LOCKS = new Set\(\[([^\]]+)\]/.exec(admin)[1].matchAll(/lock_\w+/g)].map(x => x[0]));
  assert.deepEqual([...listed].sort(), [...asked].sort());
  assert.match(admin, /publicReleaseLock\(row\.key, row\)/);
});
