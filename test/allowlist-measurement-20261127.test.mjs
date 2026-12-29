import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// S4/S5 (27.11.2026): the client allow-list and the proposed ingest_event additions are the same closed set, and every new emitter is lazy, capped and text-free.
const { readingActionSpec, readingActionProps } = await import("../src/lib/publicReadingTelemetry2029.js");
const { readingNavSpec, registerNavSpec2029 } = await import("../src/lib/publicReadingNavSpec2029.js");
const sql = readFileSync(new URL("../supabase/proposed/measurement-allowlist-20261127/PROPOSAL.sql", import.meta.url), "utf8");
const added = JSON.parse("{" + sql.match(/v_new text := \$q\$(.*?)\$q\$;/s)[1].replace(/,"calculator_2029":$/, "") + "}");

const readingFlow = readFileSync(new URL("../supabase/proposed/measurement-allowlist-20261127/READING-FLOW.sql", import.meta.url), "utf8");

test("the client list matches the combined database patches", async () => {
  const section = name => JSON.parse("{" + readingFlow.match(new RegExp(name + " text := \\$q\\$(.*?)\\$q\\$;"))[1] + "}");
  assert.deepEqual(section("old_nav").nav_2029, added.nav_2029);
  const proposal = readFileSync(new URL("../supabase/proposed/number-research-d14-20261213/PROPOSAL.sql", import.meta.url), "utf8");
  const oldNav = JSON.parse(proposal.split("$old$")[1]);
  const newNav = JSON.parse(proposal.split("$new$")[1]);
  assert.deepEqual(oldNav, section("new_nav").nav_2029);
  assert.deepEqual(newNav, { ...oldNav, events: [...oldNav.events, "number_research_step"],
    steps: { event: "number_research_step", path: "/number/:value",
      values: ["open", "root_change", "full_page_intent", "return_focus", "close"] } });
  // 337, 30.12.2026: one more closed event in calc_outcome_2029 (supabase/proposed/private-switch-measure-337-20261230), nothing else changes.
  const switchSql = readFileSync(new URL("../supabase/proposed/private-switch-measure-337-20261230/PROPOSAL.sql", import.meta.url), "utf8");
  assert.ok(switchSql.includes('"equals_preview_all_opened","private_switch"],'));
  assert.deepEqual(readingNavSpec(), { ...added, nav_2029: newNav,
    calc_outcome_2029: { ...added.calc_outcome_2029, events: [...added.calc_outcome_2029.events, "private_switch"] } });
  const { readingVideoSpec } = await import("../src/lib/publicReadingVideoSpec2029.js");
  assert.deepEqual(readingVideoSpec(), section("new_video"));
});
test("the built-in public allow-list is NOT changed (the code every page loads does not grow)", () => {
  const spec = readingActionSpec();
  for (const name of ["nav_2029", "item_2029", "calc_outcome_2029"]) assert.equal(spec[name], undefined, name + " must not be built in");
  assert.deepEqual(spec.content.fields, { kind: "token", item_id: "int" });
  assert.equal(spec.calculator_2029.events.includes("compute_failed"), false);
});
test("registered on first use, the families are accepted; free text is dropped", () => {
  assert.equal(registerNavSpec2029(), true);
  const spec = readingActionSpec();
  assert.ok(spec.nav_2029 && spec.item_2029 && spec.calc_outcome_2029);
  assert.deepEqual(readingActionProps("item_2029", "view", { kind: "cipher", item_ref: "0123456789ab", slug: "מילים חופשיות" }), { action_version: 1, kind: "cipher", item_ref: "0123456789ab" });
  assert.deepEqual(readingActionProps("nav_2029", "panel_open", { panel: "site-search", expression: "מה שהוקלד", from_surface: "post" }), { action_version: 1, panel: "site-search", from_surface: "post" });
  assert.equal(readingActionProps("calc_outcome_2029", "compute_failed", { reason: "fetch_failed", expression: "SECRET" }).expression, undefined);
  for (const e of ["ai_analysis_result", "compute_failed", "compute_empty", "equals_preview_shown", "equals_preview_all_opened"]) assert.ok(spec.calc_outcome_2029.events.includes(e), e);
});
test("the public request worker carries the families from build time", () => {
  assert.match(readFileSync(new URL("../public-reading-deploy/transport.js", import.meta.url), "utf8"), /readingNavSpec\.toString\(\)[\s\S]*registerMeasurementFamilies2029\(readingNavSpec\(\)\)/);
});

test("the emitters are lazy, capped and carry no expression or identity", async () => {
  const nav = readFileSync(new URL("../src/lib/measurementNav2029.js", import.meta.url), "utf8");
  const calc = readFileSync(new URL("../src/lib/calculatorOutcome2029.js", import.meta.url), "utf8");
  assert.match(nav, /const CAP = 120/);
  for (const text of [nav, calc]) assert.doesNotMatch(text, /expression:\s*[a-z]|session_id|sod_id|person_id|setInterval/);
  assert.match(readFileSync(new URL("../src/lib/visits.js", import.meta.url), "utf8"), /import\("\.\/measurementNav2029\.js"\)/);
  { const frame = readFileSync(new URL("../src/components/experience2029/SystemFrame2029.jsx", import.meta.url), "utf8");
    assert.match(frame, /globalThis\.sodPanelNav\?\.\(transient\?\.kind\)/, "the frame reports the open panel through the hook the lazy module installs");
    assert.doesNotMatch(frame, /measurementNav2029/, "the frame does not import the module: every page would pay for it"); }
});

test("nav helpers: tokens only, capped, a cipher id becomes a 12-character token once per session", async () => {
  const sent = [], realFetch = globalThis.fetch;
  // the event is answered here: without a stand-in every run sent it to the live project
  globalThis.fetch = async (url, init) => { sent.push([new URL(String(url?.url || url)).pathname, JSON.parse(init?.body || "{}")]); return new Response("null", { headers: { "content-type": "application/json" } }); };
  globalThis.sessionStorage = { _m: new Map(), getItem(k) { return this._m.get(k) ?? null; }, setItem(k, v) { this._m.set(k, v); } };
  const mod = await import("../src/lib/measurementNav2029.js");
  mod.resetNavMeasureForTest();
  assert.equal(mod.surfaceToken("/post/some-slug"), "post");
  assert.equal(mod.surfaceToken("/2029/control"), "control");
  assert.equal(mod.surfaceToken("/"), "home");
  assert.equal(mod.surfaceToken("/עברית"), "other");
  assert.equal(mod.itemView("cipher", "not-an-id"), false);
  assert.equal(mod.panelOpen("Bad Token!"), false);
  // the frame calls panelKind once per change of the open panel: the same kind twice is one event, a bad token is none, closing returns nothing to send
  mod.panelKind("search");
  assert.equal(mod.panelKind("search"), false, "the same open panel is not counted twice");
  assert.equal(mod.panelKind("Bad Token!"), false);
  assert.equal(mod.panelKind(null), false);
  for (let i = 0; i < 100 && sent.length < 2; i += 1) await new Promise(resolve => setTimeout(resolve, 20));
  assert.deepEqual(sent.map(([path, body]) => [path, body.p_surface, body.p_event_type, body.p_props?.panel]),
    [["/rest/v1/rpc/ingest_event", "nav_2029", "panel_open", "search"], ["/rest/v1/rpc/ingest_event", "nav_2029", "panel_close", "search"]], "one opening and one closing, and nothing else");
  globalThis.fetch = realFetch;
  delete globalThis.sessionStorage;
});

test("the delegated listeners: number links, share-bar entry, study-house controls, native video play and search forms; no text, capped", async () => {
  const mod = await import("../src/lib/measurementNav2029.js");
  const src = readFileSync(new URL("../src/lib/measurementNav2029.js", import.meta.url), "utf8");
  for (const needle of ['[data-share-entry="bar"]', 'data-experience-surface="beit-midrash"', '"play"', 'form[role="search"]', "installNavMeasure2029"]) assert.ok(src.includes(needle), needle);
  assert.doesNotMatch(src, /textContent|innerText|\.value\b/, "no text of a control or a field is ever read");
  assert.equal(typeof mod.installNavMeasure2029, "function");
  assert.equal(mod.installNumberLinkMeasure2029, mod.installNavMeasure2029, "the earlier name stays valid");
  assert.ok(readingNavSpec().nav_2029.events.includes("study_action"));
  assert.match(readFileSync(new URL("../src/components/Lightbox.jsx", import.meta.url), "utf8"), /m\.galleryOpen\(\)/);
  assert.match(readFileSync(new URL("../src/lib/measurementNav2029.js", import.meta.url), "utf8"), /globalThis\.sodPanelNav = panelKind/);
});

test("D14 projects only a closed step and never adds a field to existing nav events", () => {
  registerNavSpec2029();
  const { steps } = readingActionSpec().nav_2029;
  assert.ok(Object.isFrozen(steps) && Object.isFrozen(steps.values));
  for (const step of steps.values) {
    assert.deepEqual(readingActionProps("nav_2029", steps.event, {
      step, expression: "private", method: "secret", count: 123, panel: "token", target_post_id: 522,
    }), { action_version: 1, step });
  }
  for (const step of [undefined, null, 1, "OPEN", "phrase", "open ", ["open"]])
    assert.equal(readingActionProps("nav_2029", steps.event, { step }), null);
  assert.deepEqual(readingActionProps("nav_2029", "number_link_open", { step: "close", target_surface: "number" }),
    { action_version: 1, target_surface: "number" });
});
