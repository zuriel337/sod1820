// Private research in the Tanakh cipher (ZURIEL 25.12.2026): the calculator's switch and the site's one privacy mechanism (privacy.js). A private search reaches no public place.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const store = new Map();
globalThis.sessionStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.localStorage = globalThis.sessionStorage;
globalThis.document = { cookie: "vb=browser" };
const out = await build({ stdin: { contents: 'export { logSearch2029, recordResearchTrend } from "./src/lib/searchLog2029.js"; export { setAnon } from "./src/lib/privacy.js";', resolveDir: new URL("..", import.meta.url).pathname }, bundle: true, write: false, format: "esm", platform: "browser", define: { "import.meta.env": "{}" }, logLevel: "silent" });
const { logSearch2029, recordResearchTrend, setAnon } = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
const wait = ms => new Promise(done => setTimeout(done, ms));
const search = async (term, during = () => {}) => {
  const sent = [];
  logSearch2029(term, null, "els", { settleMs: 20, rpc: async (...a) => { sent.push(["log", ...a]); return {}; }, trend: async (...a) => { sent.push(["trend", ...a]); } });
  during(); await wait(60);
  return sent;
};

test("a public cipher search is written and joins the trends; a private one does neither", async () => {
  setAnon(false);
  assert.deepEqual((await search("בראשית")).map(x => x[0]).sort(), ["log", "trend"]);
  setAnon(true);
  assert.deepEqual(await search("נח"), []);
  assert.equal(await recordResearchTrend("נח", 58, { find: async () => null, send: () => assert.fail("private research left the page") }), false);
  setAnon(false);
});
test("turning private research on right after a search still keeps that search in", async () => {
  setAnon(false);
  assert.deepEqual(await search("לך לך", () => setAnon(true)), []);
  setAnon(false);
  assert.deepEqual(await search(""), [], "and turning it off sends nothing back");
});
test("the cipher holds one switch, inside the search form's block, and no privacy store of its own", () => {
  const cipher = read("src/components/experience2029/ElsNativeClassic2029.jsx"), control = read("src/components/gematria2029/CalculatorPrivate337.jsx");
  assert.equal(cipher.match(/<CalculatorPrivate337\b/g).length, 1);
  assert.match(control, /from '\.\.\/\.\.\/lib\/privacy\.js'/);
  assert.match(control, /role="switch" aria-checked=\{on\}/);
  assert.doesNotMatch(control, /Storage|fetch|rpc|supabase/);
  assert.doesNotMatch(cipher, /anon-search|setAnon/);
});
test("the gauge of the cipher is the shared seat, and a cipher is published only by the reader's own mark", () => {
  assert.match(read("src/pages/Els2029Page.jsx"), /<RoyalGaugeSlot2029 screen="els" \/>/);
  const save = read("src/components/experience2029/ElsSavePanel2029.jsx");
  assert.match(save, /useState\(false\);\n\s*const ready/);
  assert.match(save, /isPublic: !updating && !publishableSaved && publishInLibrary/);
});
