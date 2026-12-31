// The figures of "עכשיו" follow the server (ZURIEL 337, 29.12.2026). The server computes the pulse every ten minutes; the page kept its first answer for as long as the tab lived.
import test, { afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";

const MIN = 60000, START = Date.parse("2026-12-29T13:03:00Z"), scratch = mkdtempSync(join(tmpdir(), "pulse337-"));
writeFileSync(join(scratch, "stub.js"), "export const supabase = { rpc: (name, args) => globalThis.__rpc(name, args) };");
const out = join(scratch, "pulse.mjs");
await build({ entryPoints: ["src/lib/researchPulse2029.js"], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "silent",
  plugins: [{ name: "stub", setup(b) { b.onResolve({ filter: /\/supabase\.js$/ }, () => ({ path: join(scratch, "stub.js") })); } }] });
test.after(() => rmSync(scratch, { recursive: true, force: true }));

let calls, answer, page, copy = 0;
const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const fresh = () => import(`${pathToFileURL(out).href}?${++copy}`);
/** The server as it is: a new answer every ten minutes, and the same one between them. */
const server = hours => { const at = START + Math.floor((Date.now() - START) / (10 * MIN)) * 10 * MIN; return { data: { version: 1, state: "measured", hours, computed_at: new Date(at).toISOString(), totals: { human: { computes: 100 + (at - START) / MIN } } }, error: null }; };
beforeEach(t => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: START + 30000 });
  calls = []; answer = server;
  globalThis.__rpc = (name, args) => { calls.push(args.p_hours); return Promise.resolve().then(() => answer(args.p_hours)); };
  const heard = new Set();
  page = { hidden: false, addEventListener: (n, f) => heard.add(f), removeEventListener: (n, f) => heard.delete(f), show(on) { this.hidden = !on; for (const f of [...heard]) f(); }, heard };
  globalThis.document = page;
});
afterEach(() => { delete globalThis.document; delete globalThis.__rpc; });
const pass = async (t, ms) => { for (let left = ms; left > 0; left -= MIN / 4) { t.mock.timers.tick(Math.min(left, MIN / 4)); await settle(); } };

test("readers of the same window share one request, and one answer while it is the newest the server has", async t => {
  const { readResearchPulse } = await fresh();
  const [a, b] = await Promise.all([readResearchPulse(168), readResearchPulse(168)]);
  await pass(t, 5 * MIN);
  assert.equal(await readResearchPulse(168), a); assert.equal(a, b); assert.deepEqual(calls, [168]);
});
test("opening the window again after the server has computed gives the new figures", async t => {
  const { readResearchPulse } = await fresh();
  const first = await readResearchPulse(168);
  await pass(t, 3 * 60 * MIN);
  const later = await readResearchPulse(168);
  assert.notEqual(later.computed_at, first.computed_at); assert.equal(calls.length, 2);
});
test("an open window follows the server by itself, about once in ten minutes, with one request for all who listen", async t => {
  const { watchResearchPulse } = await fresh(), one = [], two = [];
  const stop = watchResearchPulse(168, d => one.push(d.computed_at)), stop2 = watchResearchPulse(168, d => two.push(d.computed_at));
  await settle(); await pass(t, 60 * MIN);
  assert.ok(one.length >= 6 && one.length <= 7, `heard ${one.length}`); assert.deepEqual(two, one); assert.equal(new Set(one).size, one.length);
  assert.ok(calls.length <= 7, `asked ${calls.length}`);
  stop(); stop2(); const asked = calls.length; await pass(t, 60 * MIN);
  assert.equal(calls.length, asked, "nobody listens, nothing is asked"); assert.equal(page.heard.size, 0);
});
test("a hidden tab asks for nothing, and its first look back brings the new figures", async t => {
  const { watchResearchPulse } = await fresh(), heard = [];
  const stop = watchResearchPulse(168, d => heard.push(d.computed_at)); await settle();
  page.show(false); await pass(t, 120 * MIN); assert.equal(calls.length, 1);
  page.show(true); await settle(); assert.equal(calls.length, 2); assert.equal(heard.length, 2); stop();
});
test("a failed or a busy answer never takes away the last good one, and is asked again with patience", async t => {
  const { readResearchPulse, watchResearchPulse } = await fresh(), heard = [];
  const stop = watchResearchPulse(168, (d, e) => heard.push(e ? "failed" : d.computed_at)); await settle();
  answer = () => ({ data: null, error: new Error("57014") }); await pass(t, 60 * MIN);
  assert.equal(heard.length, 1); assert.equal((await readResearchPulse(168)).state, "measured"); assert.ok(calls.length <= 9, `asked ${calls.length}`);
  answer = hours => ({ data: { version: 1, state: "refreshing", hours, numbers: [] }, error: null }); await pass(t, 20 * MIN);
  assert.equal((await readResearchPulse(168)).state, "measured"); stop();
});
test("a busy first answer is not kept: a minute later the figures are there", async t => {
  const { readResearchPulse } = await fresh();
  answer = hours => ({ data: { version: 1, state: "refreshing", hours, numbers: [] }, error: null });
  assert.equal((await readResearchPulse(24)).state, "refreshing");
  answer = server; await pass(t, 2 * MIN); assert.equal((await readResearchPulse(24)).state, "measured");
});
test("a first failure is a failure, and the next reader tries again", async () => {
  const { readResearchPulse } = await fresh();
  answer = () => ({ data: null, error: new Error("42501") }); await assert.rejects(readResearchPulse(24));
  answer = server; assert.equal((await readResearchPulse(24)).state, "measured");
});
test("a phone whose clock is wrong still follows the server", async t => {
  const { watchResearchPulse } = await fresh(), heard = [];
  answer = hours => { const x = server(hours); x.data.computed_at = new Date(Date.parse(x.data.computed_at) + 5 * 3600000).toISOString(); return x; };
  const stop = watchResearchPulse(168, d => heard.push(d.computed_at)); await settle(); await pass(t, 60 * MIN);
  assert.ok(heard.length >= 5, `heard ${heard.length}`); assert.ok(calls.length <= 8); stop();
});
test("a figure of too few people is not handed on: the server keeps the floor on the whole class, the list of activity keeps it on each measure", async () => {
  const { readResearchPulse } = await fresh();
  answer = hours => ({ data: { version: 1, state: "measured", hours, computed_at: new Date().toISOString(), totals: { human: { page_views: 376, computes: 83, els_searches: 24 }, unknown: { page_views: 1454 } }, activity: [{ surface: "activity_2029", event_type: "compute", events: 83 }] }, error: null });
  const day = await readResearchPulse(24);
  assert.equal(day.totals.human.computes, 83); assert.equal(day.totals.human.els_searches, null); assert.equal(day.totals.human.page_views, 376); assert.equal(day.totals.unknown.page_views, 1454);
});
test("one kind of cipher search that passes the floor is enough for the whole of them", async () => {
  const { readResearchPulse } = await fresh();
  answer = hours => ({ data: { version: 1, state: "measured", hours, computed_at: new Date().toISOString(), totals: { human: { computes: 5, els_searches: 40 } }, activity: [{ surface: "els", event_type: "search", events: 31 }] }, error: null });
  const { human } = (await readResearchPulse(24)).totals; assert.equal(human.els_searches, 40); assert.equal(human.computes, null);
});
