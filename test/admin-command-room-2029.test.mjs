// ADMIN_COMMAND_ROOM_337 — contract of the Royal command room, the front layer of /admin.
// One front over the existing readers: read only, unread is never zero, the urgent order is by kind of harm,
// no button look of its own, approved fonts and semantic tokens only, its own lazy chunk.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DOMAINS, LEVELS, ROOM_GROUPS, buildRoom, cnt, readAdminRoom, showValue, taskStates } from "../src/lib/admin2029/adminRoom2029.js";
import { GATES } from "../src/lib/admin2029/adminTree2029.js";
import { MISSING, OLD_TOOLS, TOOL_STATES } from "../src/components/admin2029/room/toolsMap2029.js";
import { cssDeviations } from "../scripts/lib/buttonFamilyScan2029.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const roomDir = new URL("../src/components/admin2029/room/", import.meta.url);
const sources = Object.fromEntries(readdirSync(roomDir).map(f => [f, readFileSync(new URL(f, roomDir), "utf8")]));
const css = sources["commandRoom2029.css"];
const code = Object.entries(sources).filter(([f]) => /\.jsx?$/.test(f));
const now = Date.parse("2026-12-22T12:00:00Z");
const ok = data => ({ ok: true, data });

test("twelve domains in four groups, each leading to an existing gate", () => {
  assert.equal(DOMAINS.length, 12);
  assert.deepEqual(ROOM_GROUPS.flatMap(g => g.domains).sort(), DOMAINS.map(d => d.id).sort());
  const gates = new Set(GATES.map(g => g.id));
  for (const d of DOMAINS) assert.ok(gates.has(d.gate), `${d.id}: ${d.gate}`);
  assert.deepEqual(Object.keys(LEVELS), ["critical", "attention", "calm", "unknown"]);
});

test("an unread source is unknown and written as a dash, never as zero or calm", () => {
  const model = buildRoom({ front: null, room: null, board: null, now });
  for (const d of Object.values(model.domains)) {
    if (d.id === "releases") continue;
    assert.equal(d.level, "unknown", d.id);
    assert.equal(showValue(d), "—", d.id);
  }
  for (const fact of Object.values(model.facts)) assert.equal(showValue(fact), "—", fact.id);
});

test("a failed reader is marked failed and the others still answer", async () => {
  const seen = [];
  const data = await readAdminRoom({ aiCost: async () => ({ by_day: [] }), aiPulse: async () => { throw new Error("no"); } }, key => seen.push(key));
  assert.equal(data.aiCost.ok, true);
  assert.equal(data.aiPulse.ok, false);
  assert.equal(data.agents.ok, false);
  assert.equal(seen.length, 9);
});

test("urgent order: unhandled security outranks waiting people, and counts read as Hebrew", () => {
  const front = { today: "2026-12-22", health: ok({ security: { unacked: 1 }, cron: [] }), inbox: ok({ unread: 1, messages: [{ created_at: "2026-12-01T00:00:00Z", read: false }] }) };
  const model = buildRoom({ front, room: {}, board: { readAt: new Date(now).toISOString(), prs: [] }, now });
  const ids = model.priorities.map(p => p.id);
  assert.ok(ids.indexOf("security") === 0, ids.join(","));
  assert.ok(ids.includes("contact"), ids.join(","));
  assert.match(model.priorities[0].title, /התראת אבטחה אחת/);
  assert.equal(cnt(1, "אחת", "רבות"), "אחת");
  assert.equal(cnt(1200, "אחת", "רבות"), "1,200 רבות");
});

test("the journal is read per task: the latest row decides", () => {
  const states = taskStates([
    { task_key: "A", status: "IN_PROGRESS", created_at: "2026-12-01T00:00:00Z" },
    { task_key: "A", status: "AFTER_DONE", created_at: "2026-12-02T00:00:00Z" },
    { task_key: "B", status: "BLOCKED", created_at: "2026-12-02T00:00:00Z" },
  ]);
  assert.deepEqual([states.waiting, states.active, states.closed], [1, 0, 1]);
});

test("read only: admin readers only, no write, no send, no store", () => {
  for (const [file, source] of code) {
    for (const rpc of source.matchAll(/rpc\("(\w+)"/g)) assert.match(rpc[1], /^(admin_\w+|get_work_log_current)$/, `${file}: ${rpc[1]}`);
    assert.doesNotMatch(source, /\.(insert|upsert|delete)\(|from\([^)]*\)[\s\S]{0,80}\.update\(/, `${file}: no table writes`);
    assert.doesNotMatch(source, /sendNewsletter|functions\.invoke|localStorage|sessionStorage|new WebSocket|deleteUser|setSiteFlag/, file);
    assert.doesNotMatch(source, /AdminGateMail2029/, `${file}: the mail gate has another owner and is reached, not imported`);
  }
});

test("design: no button look of its own, approved fonts only, semantic colour tokens only", () => {
  assert.deepEqual(cssDeviations(css), []);
  for (const [file, source] of code) assert.doesNotMatch(source, /<button[^>]*style=\{\{[^}]*borderRadius/, file);
  assert.doesNotMatch(css, /Frank Ruhl|Georgia|Courier/i);
  for (const family of ["Rubik", "Noto Sans Hebrew", "IBM Plex Mono"]) assert.match(css, new RegExp(family));
  assert.doesNotMatch(css.replace(/\/\*[\s\S]*?\*\//g, ""), /#[0-9a-fA-F]{3,8}\b/, "no literal hex colours");
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /forced-colors:active/);
});

test("its own lazy chunk: the shell never imports it; palette and tools load on demand", () => {
  assert.doesNotMatch(read("src/App2029.jsx"), /admin2029\/room/);
  assert.match(read("src/pages/AdminCenter2029Page.jsx"), /lazy\(\(\) => import\("\.\.\/components\/admin2029\/room\/CommandRoom2029\.jsx"\)\)/);
  const room = sources["CommandRoom2029.jsx"];
  for (const name of ["CommandPalette2029", "RoomTools2029"]) {
    assert.match(room, new RegExp(`lazy\\(\\(\\) => import\\("\\./${name}\\.jsx"\\)\\)`), name);
    assert.doesNotMatch(room, new RegExp(`^import .*${name}`, "m"), name);
  }
});

test("the old tools map is complete and honest", () => {
  assert.equal(OLD_TOOLS.length, 51);
  assert.equal(new Set(OLD_TOOLS.map(t => t.key)).size, OLD_TOOLS.length);
  for (const tool of OLD_TOOLS) assert.ok(tool.status in TOOL_STATES, `${tool.key}: ${tool.status}`);
  for (const tool of OLD_TOOLS.filter(t => t.status === "decide")) assert.ok(tool.note || tool.backend, `${tool.key} says what the decision is about`);
  assert.ok(MISSING.length > 0);
});

test("the time line shows only days that were read: an unread or cut day is absent, never zero", () => {
  const empty = buildRoom({ front: null, room: null, board: null, now });
  for (const d of Object.values(empty.domains)) assert.equal(d.history, null, d.id);
  // The journal read is the latest 100 rows: the day the cut falls on (and before it) is unknown.
  const rows = Array.from({ length: 100 }, (_, i) => ({ task_key: `T${i}`, status: "DONE", created_at: new Date(now - i * 3600e3 / 2).toISOString() }));
  const model = buildRoom({ front: { today: "2026-12-22" }, room: { work: ok(rows), posts: ok({ total: 5, dates: ["2026-12-21T09:00:00Z"], recent: [] }) }, board: null, now });
  const journal = model.domains.journal.history.rows;
  const cut = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date(rows[99].created_at));
  assert.ok(journal.every(r => r.day > cut), journal.map(r => r.day).join(","));
  assert.deepEqual(model.domains.content.history.rows.find(r => r.day === "2026-12-21"), { day: "2026-12-21", value: 1 });
  assert.equal(model.domains.security.history, null);
});

test("the direct path opens with no motion: the list and the source sheet carry no entrance animation", () => {
  const css = readFileSync(new URL("../src/components/admin2029/room/commandRoom2029.css", import.meta.url), "utf8");
  for (const block of css.match(/\.cr-(palette|panel|veil|overlay)[^{]*\{[^}]*\}/g) || []) assert.doesNotMatch(block, /animation|transition/, block.slice(0, 80));
});
