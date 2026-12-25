// Private research (ZURIEL 25.12.2026: "להמשיך לספור, בלי המילה ובלי המספר"): every action is still counted; the number and the expression never leave, so it cannot reach a trend.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "esbuild";

const store = new Map();
globalThis.sessionStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.localStorage = globalThis.sessionStorage;
const out = await build({ stdin: { contents: 'export { publicPageviewFields } from "./src/lib/analytics.js"; export { measurementBody } from "./src/lib/measurement2029.js"; export { setAnon } from "./src/lib/privacy.js";', resolveDir: new URL("..", import.meta.url).pathname, loader: "js" }, bundle: true, write: false, format: "esm", platform: "node", define: { "import.meta.env": "{}" }, logLevel: "silent" });
const { publicPageviewFields, measurementBody, setAnon } = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));
const context = { hidden: false, pagePath: "/number/358", path: "/number/:value", sodId: "sodsodsodsod", visitorId: "visitorvisitor", sessionId: "sessionsession", appContext: "chrome", auth: { ready: true } };
const id = "11111111-1111-4111-8111-111111111111", wordId = "22222222-2222-4222-8222-222222222222";
const actions = [["activity_2029", "select", { action_version: 1, operation_id: id, number: 358, word_id: wordId, method: "ragil" }], ["els", "search", { action_version: 1, kind: "term", scope: "torah", skip: 358 }], ["page", "view", { page_views_version: 6 }]];

test("public research carries its number; the same action in private is counted without it", () => {
  for (const [surface, event, props] of actions) assert.match(JSON.stringify(measurementBody(context, surface, event, props)), /358/, surface);
  setAnon(true);
  const hidden = actions.map(a => measurementBody(context, ...a));
  setAnon(false);
  const startedPrivate = actions.map(a => measurementBody({ ...context, hidden: true }, ...a));
  for (const body of [...hidden, ...startedPrivate]) { assert.ok(body, "still counted"); assert.doesNotMatch(JSON.stringify(body), /358|22222222/); }
  assert.equal(hidden[0].p_props.method, "ragil"); assert.equal(hidden[0].p_props.operation_id, id);
});
test("the address of a number leaves the site only in public research", () => {
  const doc = { head: { querySelector: () => null }, title: "358 · דף המספר" }, loc = { origin: "https://site.test", href: "https://site.test/number/358", hostname: "site.test" };
  assert.equal(publicPageviewFields("/number/358", { doc, loc }).fields.page_path, "/number/358");
  setAnon(true);
  const fields = publicPageviewFields("/number/358", { doc, loc }).fields;
  setAnon(false);
  assert.equal(fields.page_path, "/number/:value");
  assert.doesNotMatch(JSON.stringify(fields), /358/);
});
test("the pixel and the stored searches stay closed in private research", () => {
  for (const f of ["marketing.js", "searchLog2029.js"]) assert.match(readFileSync(new URL(`../src/lib/${f}`, import.meta.url), "utf8"), /isAnon\(\)/, f);
});
