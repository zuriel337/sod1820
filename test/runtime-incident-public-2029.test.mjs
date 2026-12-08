// Runtime incidents in the public build (ZURIEL 8.12.2026): a failure was only written to the visitor's console, so a page that failed for every
// visitor (incident 8.12.2026, /number/*) was invisible to the measurement. It now travels through the existing emit() path and the closed
// app_health family (already in the live ingest_event v_spec): two tokens from closed sets, never the message, the stack or any identity.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const { readingActionSpec, readingActionProps, readingActionBody } = await import("../src/lib/publicReadingTelemetry2029.js");
const { readingAppHealthSpec, registerAppHealthSpec2029 } = await import("../src/lib/publicReadingAppHealthSpec2029.js");
const { incidentReason, INCIDENT_REASONS, INCIDENT_STAGES } = await import("../src/lib/appHealthIncident2029.js");

test("the client entry is exactly the entry that is live in ingest_event (tokens reason and stage only)", () => {
  const sql = read("supabase/proposed/ingest-event-app-health-20261126/PROPOSAL.sql");
  const live = JSON.parse("{" + sql.match(/v_new text := '(\"app_health\":\{.*?\}\}),\"video_2029\"/s)[1] + "}");
  assert.deepEqual(readingAppHealthSpec(), live);
  assert.deepEqual(Object.keys(readingAppHealthSpec().app_health.fields).sort(), ["reason", "stage"]);
  assert.ok(Object.values(readingAppHealthSpec().app_health.fields).every(kind => kind === "token"));
});

test("not built in (the code every page loads does not grow); registered on first incident; the worker carries it from build time", () => {
  assert.equal(readingActionSpec().app_health, undefined);
  assert.equal(registerAppHealthSpec2029(), true);
  assert.ok(readingActionSpec().app_health);
  assert.match(read("public-reading-deploy/transport.js"), /readingAppHealthSpec\.toString\(\)[\s\S]*registerMeasurementFamilies2029\(readingAppHealthSpec\(\)\)/);
});

test("free text never survives: message, stack, component stack and address are dropped by the projection", () => {
  registerAppHealthSpec2029();
  const props = readingActionProps("app_health", "runtime_error", { reason: "type_error", stage: "render", message: "e.computed?.find is not a function", component_stack: "at x", route: "/number/631?email=a@b.c", name: "TypeError" });
  assert.deepEqual(props, { action_version: 1, reason: "type_error", stage: "render" });
  assert.equal(readingActionProps("app_health", "unknown_event", { reason: "type_error" }), null);
});

test("the reason is a closed class from the error name; the message is only matched, never returned", () => {
  assert.equal(incidentReason("TypeError", "e.computed?.find is not a function"), "type_error");
  assert.equal(incidentReason("TypeError", "Failed to fetch dynamically imported module: https://x/assets/a.js"), "chunk_error");
  assert.equal(incidentReason("ChunkLoadError", ""), "chunk_error");
  assert.equal(incidentReason("ReferenceError", "x is not defined"), "reference_error");
  assert.equal(incidentReason("Error", "anything a person typed"), "render_error");
  assert.equal(incidentReason("SomethingElse", "x"), "unknown");
  for (const [name, message] of [["TypeError", "a@b.co token eyJabcdefghijk.abcdefghijk.x"], ["Error", "משה = 345"], [undefined, undefined]])
    assert.ok(INCIDENT_REASONS.includes(incidentReason(name, message)));
});

test("an admitted body passes the public validator; a body with a message field is refused", async () => {
  registerAppHealthSpec2029();
  const { readingTelemetryPath } = await import("../src/lib/publicReadingTelemetry2029.js");
  const path = readingTelemetryPath("/number/631");
  const ok = { p_app_context: "other", p_event_type: "runtime_error", p_is_bot: false, p_path: path, p_props: { action_version: 1, reason: "type_error", stage: "render" }, p_session_id: null, p_sod_id: null, p_surface: "app_health" };
  assert.equal(readingActionBody(ok), true);
  assert.equal(readingActionBody({ ...ok, p_props: { ...ok.p_props, message: "free text" } }), false);
  assert.equal(readingActionBody({ ...ok, p_props: { ...ok.p_props, reason: "e.computed?.find is not a function" } }), false);
});

test("bounds: one per class per load, six per load, three per minute", async () => {
  const mod = await import("../src/lib/appHealthIncident2029.js");
  mod.resetAppHealthForTest();
  const t0 = 1_000_000;
  const results = [];
  // same class twice -> second refused
  results.push(mod.reportAppHealthIncident2029("error_boundary", { name: "TypeError", message: "x" }, t0));
  results.push(mod.reportAppHealthIncident2029("error_boundary", { name: "TypeError", message: "y" }, t0 + 1));
  assert.deepEqual(results, [true, false]);
  assert.equal(mod.reportAppHealthIncident2029("nonsense", { name: "TypeError" }, t0 + 2), false);
  // 3 per minute: classes 2 and 3 are admitted, the 4th within the same minute is not
  assert.equal(mod.reportAppHealthIncident2029("window_error", { name: "ReferenceError" }, t0 + 3), true);
  assert.equal(mod.reportAppHealthIncident2029("unhandled_rejection", { name: "RangeError" }, t0 + 4), true);
  assert.equal(mod.reportAppHealthIncident2029("error_boundary", { name: "SyntaxError" }, t0 + 5), false);
  assert.equal(mod.reportAppHealthIncident2029("error_boundary", { name: "SyntaxError" }, t0 + 61_000), true);
  assert.ok(INCIDENT_STAGES.length === 3);
});

test("the public branch of track() keeps the console line and loads the reporter only when an incident happens", () => {
  const tracking = read("src/lib/tracking.js");
  assert.match(tracking, /console\.warn\("SOD1820 runtime incident"/);
  assert.match(tracking, /import\("\.\/appHealthIncident2029\.js"\)\.then\(m => m\.reportAppHealthIncident2029\(eventType, meta \|\| \{\}\)\)/);
  assert.doesNotMatch(tracking, /^import .*appHealthIncident2029/m, "no static import: the code every page loads does not grow");
});
