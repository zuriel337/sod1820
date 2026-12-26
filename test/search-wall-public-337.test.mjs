// The public search wall in the page (ZURIEL 26.12.2026). The whole chain is proved in search-wall-public-browser-337.mjs and search-wall-public-realpg.sh.
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const store = new Map(); globalThis.sessionStorage = globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }; globalThis.document = { cookie: "vb=browser" };
const out = await build({ stdin: { contents: 'export { logSearch2029 } from "./src/lib/searchLog2029.js"; export { setAnon } from "./src/lib/privacy.js"; export { holdNotice } from "./src/lib/publicNotice337.js"; export { readingSearchBody } from "./src/lib/publicReadingTelemetry2029.js"; export { wallFacts } from "./src/components/gauges2029/awake2029.js";', resolveDir: new URL("..", import.meta.url).pathname }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent", define: { "import.meta.env": "{}" } });
const m = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
const sent = async (term, source, wall, value = null) => { let got = null; m.logSearch2029(term, value, source, { settleMs: 5, wall, rpc: async (_n, a) => { got = a; return {}; }, trend: async () => {} }); await new Promise(d => setTimeout(d, 25)); return got; };

test("the mark of the public notice goes only from an open wall, beside a notice that is on the screen, and never in private or from the site search", async () => {
  assert.deepEqual(await sent("אחד", "gematria", true, 13), { p_term: "אחד", p_value: 13, p_source: "gematria" }, "no notice on the screen");
  const leave = m.holdNotice();
  assert.deepEqual(await sent("שתים", "gematria", false, 750), { p_term: "שתים", p_value: 750, p_source: "gematria" }, "a closed wall writes exactly as today");
  assert.deepEqual(await sent("שלום", "els", true), { p_term: "שלום", p_value: 376, p_source: "els", p_notice: 1 }, "the cipher sends its value, so an unknown term has something to show");
  assert.equal("p_notice" in await sent("ארבע", "site", true), false);
  m.setAnon(true); assert.equal(await sent("חמש", "gematria", true, 348), null); m.setAnon(false);
  leave(); leave(); assert.equal("p_notice" in await sent("שש", "gematria", true, 600), false, "leaving twice is leaving once");
});
test("the site layer passes the two exact shapes only", () => {
  const ok = { p_term: "שלום", p_value: 376, p_source: "els" };
  assert.ok(m.readingSearchBody(ok)); assert.ok(m.readingSearchBody({ ...ok, p_notice: 1 }));
  for (const bad of [{ ...ok, p_notice: 2 }, { ...ok, p_notice: null }, { ...ok, p_source: "site", p_notice: 1 }, { ...ok, p_user: "x" }]) assert.equal(m.readingSearchBody(bad), false);
});
test("the page drops the words of anything that is not a verse or a public expression, whatever it was given", () => {
  const { rows } = m.wallFacts({ version: 1, rows: [{ kind: "new", source: "calc", term: "פלוני", value: 176, when: "now" }, { kind: "phrase", source: "cipher", term: "משיח", value: 358, when: "hour" }, { kind: "odd", source: "calc", term: "פלוני", value: 1, when: "now" }] });
  assert.deepEqual(rows.map(r => [r.kind, r.term, r.value]), [["new", null, 176], ["phrase", "משיח", 358]]);
  assert.equal(m.wallFacts({ version: 1, rows: [] }).rows.length, 0); assert.equal(m.wallFacts(null), null);
});
