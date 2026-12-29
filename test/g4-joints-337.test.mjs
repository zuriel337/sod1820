// The joints of the G4 scenarios (docs/2029-implementation-dependency-plan-v1.md#g4-golden-set) that no other test crosses. Real functions; the network is a stand-in.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
import { judge } from "../scripts/g4-acceptance.mjs";

const load = async (contents, plugins = []) => {
  const out = await build({ stdin: { contents, resolveDir: process.cwd() }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "error", define: { "import.meta.env": "{}" }, plugins });
  return import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}#${Math.random()}`);
};

test("11: a link made by the share button is recorded on arrival as the same channel, once, and nothing of the sharer travels", async () => {
  const store = () => { const all = new Map(); return { getItem: key => all.get(key) ?? null, setItem: (key, value) => all.set(key, String(value)), removeItem: key => all.delete(key) }; };
  const sent = [];
  Object.assign(globalThis, { window: globalThis, addEventListener() {}, removeEventListener() {}, document: { cookie: "vb=browser", referrer: "", visibilityState: "visible", addEventListener() {}, removeEventListener() {} } });
  globalThis.fetch = async (url, options) => { sent.push(JSON.parse(options.body)); return { ok: true }; };
  const stub = { name: "stand-ins", setup(b) {
    b.onLoad({ filter: /\/supabase\.js$/ }, () => ({ contents: 'export const SUPABASE_URL="https://db.invalid",SUPABASE_ANON="k",supabase={rpc:async()=>({})};' }));
    b.onLoad({ filter: /\/publicReadingRelease2029\.js$/ }, () => ({ contents: "export const PUBLIC_READING_RELEASE=true;" }));
  } };
  const site = await load('export {taggedShareUrl} from "./src/lib/propagation.js"; export {emitPublicArrivalOnce} from "./src/lib/events.js"; export * from "./src/lib/measurement2029.js"; export * from "./src/lib/measurementAuth2029.js";', [stub]);
  for (const channel of ["whatsapp", "facebook", "telegram"]) {
    globalThis.localStorage = store(); globalThis.sessionStorage = store(); globalThis.location = new URL("https://sod1820.co.il/");
    const link = new URL(site.taggedShareUrl("https://sod1820.co.il/number/358?rid=who&utm_source=old", channel));
    assert.deepEqual([...link.searchParams.keys()], ["src"]);
    globalThis.location = link; sent.length = 0; site.setMeasurementAuth(null);
    const context = site.captureMeasurement();
    assert.equal(site.emitPublicArrivalOnce(context), true); assert.equal(site.emitPublicArrivalOnce(context), false);
    for (let turn = 0; turn < 20; turn++) await Promise.resolve();
    const arrivals = sent.filter(body => body.p_section === "arrival" || body.p_event_type === "source");
    assert.equal(arrivals.length, 1, channel); assert.equal(arrivals[0].p_props.source, channel); assert.equal(arrivals[0].p_props.tagged, true);
    assert.doesNotMatch(JSON.stringify(sent), /who|utm|old/);
  }
});

test("9: a provider that fails and comes back gives its own answer; one that stays down gives the calculated facts, never silence", async () => {
  const { callClaudeReliable } = await load('export * from "./supabase/functions/_shared/raziel-reliability.ts";');
  const ask = async statuses => {
    let calls = 0;
    globalThis.fetch = async () => { const status = statuses[Math.min(calls++, statuses.length - 1)]; return new Response(JSON.stringify(status === 200 ? { content: [{ type: "text", text: "תשובת הספק" }], usage: { input_tokens: 1, output_tokens: 1 } } : { error: {} }), { status }); };
    const answer = await callClaudeReliable({ apiKey: "k", model: "m", system: "s", user: "u", maxTokens: 9, policy: { backoffMs: [0], timeoutMs: 1000 }, buildFallback: reason => `358, כפי שחושב (${reason})` });
    return { ...answer, calls };
  };
  const back = await ask([503, 500, 200]); assert.deepEqual([back.text, back.degraded], ["תשובת הספק", false]);
  const down = await ask([503]); assert.equal(down.degraded, true); assert.match(down.text, /^358, כפי שחושב/); assert.equal(down.calls, 3, "bounded attempts");
});

// Scenarios 5 and 6 as the live database holds them: the suites that exist already, on every live definition. LIVE_SCHEMA_DIR names the private folder (scripts/live-schema/README.md).
test("5 and 6: research sync with its conflicts, and a guest's follow that moves to the account without any channel consent, on the full live definitions", { skip: !process.env.LIVE_SCHEMA_DIR && "LIVE_SCHEMA_DIR is not set" }, () => {
  const place = mkdtempSync(join(tmpdir(), "g4-")), sync = readFileSync("scripts/test-research-sync.sql", "utf8"), people = sync.slice(sync.indexOf("insert into auth.users"));
  // Its own short fixture is left out, with the one line that names that fixture's policies.
  writeFileSync(join(place, "research-sync.sql"), `set session_replication_role=replica;\n${people.slice(0, people.indexOf(";") + 1)}\nreset session_replication_role;\n${sync.slice(sync.indexOf("create function pg_temp.ok(")).split("\n").filter(line => !line.includes("fixture_ur_owner")).join("\n")}`);
  try {
    const run = spawnSync(process.execPath, ["scripts/live-schema/index.mjs", "restore", process.env.LIVE_SCHEMA_DIR, join(place, "research-sync.sql"), "tests/g3-f2/follow-identity-negative.sql"], { encoding: "utf8", maxBuffer: 1 << 26 });
    assert.equal(run.status, 0, run.stdout + run.stderr); assert.equal(run.stdout.match(/ · applied /g).length, 2);
  } finally { rmSync(place, { recursive: true, force: true }); }
});

test("the index names real files, all 13 scenarios, and a missing or skipped proof is never shown as passed", () => {
  const set = JSON.parse(readFileSync("test/g4/golden-set.json", "utf8"));
  assert.deepEqual(set.map(row => row.id), Array.from({ length: 13 }, (_, at) => at + 1));
  for (const { proofs } of set) { assert.ok(proofs.length); for (const { file, title } of proofs) { assert.ok(existsSync(file), file); if (title) assert.ok(readFileSync(file, "utf8").replaceAll('\\"', '"').includes(title), `${file}: ${title}`); } }
  const lines = [{ state: "passed", name: "[390px] opens" }, { state: "failed", name: "[1440px] opens" }, { state: "skipped", name: "db" }];
  assert.deepEqual(["[${width}px] opens", "db", "gone"].map(title => judge({ status: 0, lines }, title)), ["failed", "skipped", "missing"]);
});
