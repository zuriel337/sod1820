// Private search wall writer (ZURIEL 21.11.2026): one row per settled term per source, never per keystroke; nothing for the
// anonymous mode, empty/symbol-only text or an unknown source; the value is sent only when it is a safe integer.
import test from "node:test";
import assert from "node:assert/strict";

const store = new Map();
globalThis.sessionStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { logSearch2029, recordResearchTrend, normalizeSearchTerm, regularValueOf } = await import("../src/lib/searchLog2029.js");
const wait = ms => new Promise(r => setTimeout(r, ms));

test("typing settles into one row per source with the last term; a repeat is not sent twice", async () => {
  const calls = [], rpc = (name, args) => { calls.push([name, args]); return Promise.resolve({}); };
  for (const t of ["ש", "של", "שלום"]) logSearch2029(t, 376, "gematria", { rpc, settleMs: 20 });
  logSearch2029("אבג", null, "els", { rpc, settleMs: 20 });
  await wait(60);
  assert.deepEqual(calls, [["log_search_2029", { p_term: "שלום", p_value: 376, p_source: "gematria" }], ["log_search_2029", { p_term: "אבג", p_value: null, p_source: "els" }]]);
  logSearch2029("שלום", 376, "gematria", { rpc, settleMs: 20 });
  await wait(40);
  assert.equal(calls.length, 2, "the same settled term is not logged again");
});

test("nothing is sent for the anonymous mode, empty or symbol-only text, or an unknown source", async () => {
  const calls = [], rpc = (...a) => { calls.push(a); return Promise.resolve({}); };
  assert.equal(logSearch2029("   ", 1, "site", { rpc, settleMs: 5 }), false);
  assert.equal(logSearch2029("!!!", 1, "site", { rpc, settleMs: 5 }), false);
  assert.equal(logSearch2029("דוד", 1, "evil", { rpc, settleMs: 5 }), false);
  store.set("anon-search", "1");
  assert.equal(logSearch2029("דוד", 14, "site", { rpc, settleMs: 5 }), false);
  store.delete("anon-search");
  await wait(20);
  assert.equal(calls.length, 0);
});

test("normalization and the regular value", () => {
  assert.equal(normalizeSearchTerm("  a   b "), "a b");
  assert.equal(normalizeSearchTerm("א".repeat(200)).length, 120);
  assert.equal(regularValueOf([{ methodKey: "קדמי", computedValue: 5 }, { methodKey: "רגיל", computedValue: 26 }]), 26);
  assert.equal(regularValueOf([{ methodKey: "רגיל", computedValue: "x" }]), null);
});

test("before the SQL is applied (PGRST202) the writer stops for the page life and never throws", async () => {
  const calls = [], rpc = (...a) => { calls.push(a); return Promise.resolve({ error: { code: "PGRST202" } }); };
  logSearch2029("ראשון", 1, "site", { rpc, settleMs: 5 });
  await wait(20);
  assert.equal(logSearch2029("שני", 2, "site", { rpc, settleMs: 5 }), false);
  await wait(20);
  assert.equal(calls.length, 1);
});

test("the admin wall (admin_search_wall_2029) explains a missing reader (PGRST202) instead of an empty wall, and is admin-console only", async () => {
  const { readFile } = await import("node:fs/promises");
  const wall = await readFile(new URL("../src/components/experience2029/SearchWall2029.jsx", import.meta.url), "utf8");
  assert.match(wall, /supabase\.rpc\("admin_search_wall_2029"/);
  assert.match(wall, /PGRST202/);
  const control = await readFile(new URL("../src/pages/ControlPlane2029Page.jsx", import.meta.url), "utf8");
  assert.match(control, /React\.lazy\(\(\) => import\("\.\.\/components\/experience2029\/SearchWall2029\.jsx"\)\)/);
  const { execSync } = await import("node:child_process");
  const users = execSync("grep -rl SearchWall2029 src", { encoding: "utf8" }).trim().split("\n").sort();
  assert.deepEqual(users, ["src/components/experience2029/SearchWall2029.jsx", "src/pages/ControlPlane2029Page.jsx"], "no public surface imports the wall");
});

test("a settled public search reaches the trends once, as a value and a public id only; a site search and private research never do", async () => {
  const trends = [], rpc = () => Promise.resolve({}), trend = async (...a) => { trends.push(a); };
  logSearch2029("אהבה רבה", 220, "gematria", { rpc, trend, settleMs: 5 }); logSearch2029("בית", null, "site", { rpc, trend, settleMs: 5 });
  await wait(25);
  assert.deepEqual(trends, [["אהבה רבה", 220]]);
  const sent = [], send = (...a) => { sent.push(a); return true; };
  await recordResearchTrend("אהבה רבה", 220, { find: async () => null, send }); await recordResearchTrend("משיח", null, { find: async () => ({ id: "w", ragil: 358 }), send }); await recordResearchTrend("358", null, { find: async () => { throw new Error("not asked"); }, send });
  assert.deepEqual(sent, [["select", { wordId: undefined, number: 220 }], ["select", { wordId: "w", number: 358 }], ["select", { wordId: undefined, number: 358 }]]);
  assert.equal(await recordResearchTrend("תורה", null, { find: async () => null, send }), true); assert.deepEqual(sent.pop(), ["select", { wordId: undefined, number: 611 }]);
  assert.equal(await recordResearchTrend("hello", null, { find: async () => null, send }), false);
  store.set("anon-search", "1");
  assert.equal(await recordResearchTrend("משיח", 358, { find: async () => null, send }), false); store.delete("anon-search");
  assert.equal(sent.length, 3);
});
