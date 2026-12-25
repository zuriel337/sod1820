// ADMIN_CENTER_UNIFIED_337 — contract of the unified administration centre at /admin.
// One tree (no parallel admin system), admin-only gate, lazy route and gates, existing readers only, honest unread state,
// a real newsletter send only after a fresh server dry run and a typed confirmation, and no flag/permission writes.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CAPABILITIES, GATES, LAYERS, STATE, adminHref, readAdminLocation } from "../src/lib/admin2029/adminTree2029.js";
import { cssDeviations } from "../scripts/lib/buttonFamilyScan2029.mjs";
import { boardSummary, freezeState, workClosure } from "../src/lib/admin2029/closure2029.js";
import { CLOSURE_BOARD } from "../src/lib/admin2029/closureBoard2029.js";
import { adminDigest, campaignHistory, daysToCover, frontTiles, mailingSummary, rangeBounds, readAdminFront, sendGate, shiftDay, sumRange } from "../src/lib/admin2029/adminFront2029.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const app = read("src/App2029.jsx");
const page = read("src/pages/AdminCenter2029Page.jsx");
const room = read("src/components/admin2029/room/CommandRoom2029.jsx");   // the front layer (337 Royal command room)
const gateDir = new URL("../src/components/admin2029/", import.meta.url);
const gateSources = Object.fromEntries(readdirSync(gateDir).filter(f => f.endsWith(".jsx")).map(f => [f, readFileSync(new URL(f, gateDir), "utf8")]));

test("one entrance: /admin is a lazy admin-only route; /2029/control stays the technical depth", () => {
  assert.match(app, /const AdminCenter2029Page = lazy\(\(\) => import\("\.\/pages\/AdminCenter2029Page\.jsx"\)\)/);
  assert.match(app, /<Route path="\/admin" element={<AdminCenter2029Page \/>} \/>/);
  assert.match(app, /<Route path="\/2029\/control" element={<ControlEntry2029 \/>} \/>/);
  assert.match(app, /pathname\.startsWith\("\/2029\/control"\) \|\| pathname === "\/admin"\) return undefined/, "admin traffic stays out of product analytics");
  assert.match(page, /if \(authLoading\) return <main role="status"/);
  assert.match(page, /if \(!isAdmin \|\| !principal\) return <Navigate replace to="\/2029" \/>/);
  assert.match(room, /to="\/2029\/control"/, "the technical depth is linked, not copied");
  const vercel = JSON.parse(read("vercel.json"));
  assert.ok((vercel.headers || []).find(h => h.source === "/admin")?.headers.some(h => h.key === "X-Robots-Tag" && /noindex/.test(h.value)), "/admin stays noindex");
  assert.doesNotMatch(page, /\/admin\//, "no /admin/* sub-paths (honeypot rewrite); gates use query parameters");
});

test("every gate and the depth layer are separate lazy chunks; the page has no static gate import", () => {
  for (const gate of GATES) assert.ok(gate.id in CAPABILITIES, gate.id);
  const lazies = [...page.matchAll(/lazy\(\(\) => import\("\.\.\/components\/admin2029\/(\w+)\.jsx"\)\)/g)].map(m => m[1]);
  assert.equal(lazies.length, GATES.length + 1);
  assert.doesNotMatch(page, /^import .*components\/admin2029/m);
});

test("the tree: three layers, eight gates, every capability has a known state and an existing backend owner", () => {
  assert.deepEqual(LAYERS.map(l => l.id), ["front", "gates", "depth"]);
  assert.deepEqual(GATES.map(g => g.id), ["analytics", "mail", "users", "inbox", "content", "raziel", "health", "settings"]);
  const ids = new Set();
  for (const [gate, rows] of Object.entries(CAPABILITIES)) for (const row of rows) {
    assert.ok(row.state in STATE, `${gate}.${row.id}`);
    assert.ok(row.backend && row.backend.length > 3, `${gate}.${row.id} names its owner`);
    assert.ok(!ids.has(`${gate}.${row.id}`)); ids.add(`${gate}.${row.id}`);
    if (row.where) assert.match(row.where, /^\/(?!admin\/)/);
  }
  assert.deepEqual(readAdminLocation("?gate=mail"), { gate: "mail", layer: "gates" });
  assert.deepEqual(readAdminLocation("?gate=nope"), { gate: null, layer: "front" });
  assert.deepEqual(readAdminLocation("?layer=depth"), { gate: null, layer: "depth" });
  assert.equal(adminHref({ gate: "raziel" }), "/admin?gate=raziel");
  assert.equal(adminHref({ layer: "front" }), "/admin");
});

test("no parallel system: gates use existing readers/writers only — no new table, RPC, store, flag write or role write", () => {
  for (const [file, source] of Object.entries(gateSources)) {
    assert.doesNotMatch(source, /create table|create or replace function|localStorage|new WebSocket/i, file);
    assert.doesNotMatch(source, /from\("site_flags"\)\.(update|insert|upsert|delete)/, `${file}: flags are read only`);
    assert.doesNotMatch(source, /from\("users"\)|role\s*:\s*["']admin["']/, `${file}: no role writes`);
    assert.doesNotMatch(source, /from\("(newsletter_campaigns|subscribers)"\)\.(update|insert|upsert|delete)/, `${file}: mail tables are written by send-newsletter only`);
    // admin_* RPCs, plus the existing admin-only work-log reader (get_work_log_current checks role=admin in its body).
    for (const rpc of source.matchAll(/rpc\("(\w+)"/g)) assert.match(rpc[1], /^(admin_\w+|get_work_log_current)$/, `${file}: ${rpc[1]}`);
  }
  assert.match(gateSources["AdminGateMail2029.jsx"], /sendNewsletter\(/);
  assert.match(gateSources["AdminGateRaziel2029.jsx"], /askRazielAttention\(/);
});

test("ranges: today, yesterday, trailing week/month and a chosen range; sums never invent zeros", () => {
  const today = "2026-12-01";
  assert.deepEqual(rangeBounds("today", today), { from: today, to: today });
  assert.deepEqual(rangeBounds("yesterday", today), { from: "2026-11-30", to: "2026-11-30" });
  assert.deepEqual(rangeBounds("week", today), { from: "2026-11-25", to: today });
  assert.deepEqual(rangeBounds("month", today), { from: "2026-11-02", to: today });
  assert.deepEqual(rangeBounds("custom", today, { from: "2026-11-29", to: "2026-11-20" }), { from: "2026-11-20", to: "2026-11-29" });
  assert.equal(shiftDay("2026-03-01", -1), "2026-02-28");
  assert.equal(daysToCover("2026-11-02", today), 30);
  const rows = [{ day: "2026-11-30", entrances: 417, bounces: 200 }, { day: "2026-12-01", entrances: 154 }];
  const sum = sumRange(rows, { from: "2026-11-30", to: today });
  assert.equal(sum.totals.entrances, 571);
  assert.equal(sum.totals.searches, null, "a metric absent from every row is unknown, not zero");
});

test("front: a failed reader is 'לא נקרא' and a null tile, never zero", async () => {
  const api = {
    getRealtimeNow: async () => ({ now_visitors: 3, last30_visitors: 11 }),
    getEntriesDaily: async () => [{ day: "2026-12-01", entrances: 154 }, { day: "2026-11-30", entrances: 417 }],
    getAdminInbox: async () => { throw new Error("timeout"); },  // the mail and inbox tiles must then be unknown
    getRetention: async () => ({ reg_total: 239, reg_active_7d: 12 }),
    getCommandCenter: async () => ({ counters: { recommendations_pending: 2, hints_pending: 1, journey_drafts: 801 } }),
    // One subject that its detector wrote twice, and another one: two decisions, not three.
    adminSuggestionsList: async () => [{ id: 1, status: "pending", detector: "web_vitals_regression", title: "האטה בפוסטים: LCP p75 3944" }, { id: 2, status: "pending", detector: "web_vitals_regression", title: "האטה בפוסטים: LCP p75 3944" }, { id: 3, status: "pending", detector: "pending_ratings", title: "1184 ניתוחי AI ממתינים" }],
    getSystemHealth: async () => null,
    readPlaceApprovals: async () => { throw new Error("timeout"); },
  };
  const front = await readAdminFront(api, { today: "2026-12-01" });
  assert.equal(front.inbox.ok, false);
  assert.equal(front.health.ok, false);
  const tiles = Object.fromEntries(frontTiles(front).map(t => [t.id, t]));
  assert.equal(tiles.now.value, 3);
  assert.equal(tiles.today.value, 154);
  assert.equal(tiles.inbox.value, null);
  assert.equal(tiles.mail.value, null);
  assert.equal(tiles.anomalies.value, null);
  // ZURIEL 25.12.2026 (message 189): one centre, one sum. A system recommendation is decided there, so it is counted, by subject; the automatic drafts stay beside.
  assert.equal(tiles.approvals.value, 5, "Metatron 2, hints 1, two system subjects; 801 automatic drafts are beside the total, not counted in it");
  assert.match(tiles.approvals.note, /המלצות מערכת 2/); assert.doesNotMatch(String(tiles.approvals.value), /80/);
  assert.equal(front.places.ok, false); assert.match(tiles.approvals.note, /חלק מהמקורות לא נקראו/, "a source that failed is said, never counted as zero");
  const digest = adminDigest(front);
  assert.ok(!JSON.stringify(digest).includes("@"), "the Raziel digest carries no e-mail");
  assert.match(digest.scope_note, /inbox/);
});

test("mail: list summary, real campaigns apart from the empty hourly welcome rows, and the send gate", () => {
  const now = Date.parse("2026-12-01T12:00:00Z");
  const s = mailingSummary([
    { email: "a@x", source: "site-signup", active: true, created_at: "2026-11-30T00:00:00Z" },
    { email: "b@x", source: "mailpoet-import", active: false, created_at: "2026-07-01T00:00:00Z" },
  ], now);
  assert.equal(s.total, 2); assert.equal(s.active, 1); assert.equal(s.new7, 1);
  const h = campaignHistory([{ id: 1, recipients: 0, segment_source: "welcome-backfill (warm)" }, { id: 4, recipients: 1, sent: 1, segment_source: "welcome-auto (since 2026-07-29)" }, { id: 2, recipients: 196, sent: 171, failed: 25 }, { id: 3, recipients: 0 }]);
  assert.equal(h.emptyCount, 2); assert.deepEqual(h.real.map(r => r.id), [2]);
  assert.deepEqual([h.welcome.runs, h.welcome.sent], [1, 1], "welcome mails are one summary, not rows");

  const base = { subject: "נושא", html: "<p>x</p>", purpose: "site-updates", source: null, campaignKey: "et-hazot-20261210" };
  const dry = (extra = {}) => ({ count: 3, max_per_run: 45, purpose: "site-updates", source: null, campaign_key: "et-hazot-20261210", audit: { ok: true, findings: [] }, ...extra });
  assert.equal(sendGate({ ...base, dryRun: null, confirmText: "" }).ok, false, "no send without a server count");
  assert.equal(sendGate({ ...base, dryRun: dry({ purpose: "general" }), confirmText: "שלח 3" }).ok, false, "a count for another audience is not valid");
  assert.equal(sendGate({ ...base, dryRun: dry({ count: 0 }), confirmText: "שלח 0" }).ok, false);
  assert.equal(sendGate({ ...base, dryRun: dry(), confirmText: "שלח" }).ok, false);
  assert.deepEqual(sendGate({ ...base, dryRun: dry(), confirmText: "שלח 3" }), { ok: true, batch: 3 });
  assert.deepEqual(sendGate({ ...base, dryRun: dry({ count: 368 }), confirmText: "שלח 45" }), { ok: true, batch: 45 });
  // 337: stable campaign key, key-bound dry run, clean content audit, batch = what is still pending
  for (const bad of ["", "short", "has_underscore_1", "with space 123"]) assert.equal(sendGate({ ...base, campaignKey: bad, dryRun: dry(), confirmText: "שלח 3" }).ok, false, `key ${bad}`);
  assert.equal(sendGate({ ...base, dryRun: dry({ campaign_key: "another-key-2026" }), confirmText: "שלח 3" }).ok, false, "a dry run for another key is not valid");
  assert.equal(sendGate({ ...base, dryRun: dry({ audit: { ok: false, findings: [{ code: "duplicate_logo" }] } }), confirmText: "שלח 3" }).ok, false, "a failed content audit blocks the send");
  assert.equal(sendGate({ ...base, dryRun: dry({ audit: undefined }), confirmText: "שלח 3" }).ok, false, "no audit = no send");
  assert.equal(sendGate({ ...base, dryRun: dry({ campaign: { content: "changed", pending: 3 } }), confirmText: "שלח 3" }).ok, false);
  assert.equal(sendGate({ ...base, dryRun: dry({ campaign: { content: "match", pending: 0 } }), confirmText: "שלח 0" }).ok, false, "nothing pending");
  assert.deepEqual(sendGate({ ...base, dryRun: dry({ count: 106, campaign: { content: "match", pending: 16 } }), confirmText: "שלח 16" }), { ok: true, batch: 16 });
  assert.match(gateSources["AdminGateMail2029.jsx"], /useState\("site-updates"\)/, "the default audience is the explicitly consented one");
});

test("design: the royal hall (ZURIEL chose א׳ 1.12.2026) over one system — every family has an existing glyph and an existing Royal hue, no button look of its own", () => {
  const icons = read("src/components/experience2029/NavigationIcon2029.jsx");
  const royal = read("src/components/experience2029/royal2029.css");
  const css = read("src/pages/adminCenter2029.css");
  const frame = read("src/components/experience2029/SystemFrame2029.jsx");
  for (const g of GATES) {
    assert.match(icons, new RegExp(`\\b${g.icon}\\b`), `${g.id}: glyph from the existing icon library`);
    // Raziel keeps the site's own Raziel tokens (set by SystemFrame2029); every other family takes an existing Royal role.
    const token = g.hue === "raziel" ? "--s29-raziel-violet" : `--r29-${g.hue}`;
    assert.match(g.hue === "raziel" ? frame : royal, new RegExp(`${token}["']?:`), `${g.id}: hue is an existing canonical token`);
    assert.match(css, new RegExp(`\\[data-adm-family="${g.id}"\\]\\{--r29-hue:var\\(${token}\\)\\}`));
  }
  // Reconciled with the site's one mapping (royal2029.css "Hue by kind"): a family that has a site meaning uses that meaning's hue.
  const byId = Object.fromEntries(GATES.map(g => [g.id, g.hue]));
  assert.deepEqual([byId.content, byId.mail, byId.users, byId.inbox, byId.raziel], ["azure", "gold", "teal", "amber", "raziel"]);
  assert.match(royal, /\[data-r29-kind="post"\][^{]*\{--r29-hue:var\(--r29-azure\)/, "content = post (azure) in the site mapping");
  assert.doesNotMatch(css, /var\(--r29-violet\)/, "Raziel surfaces use the Raziel tokens, not the generic violet role");
  assert.equal(new Set(GATES.map(g => g.hue)).size, GATES.length, "each family is distinguishable");
  assert.deepEqual(cssDeviations(css), [], "the admin stylesheet draws no button look (Design V2 §14.4)");
  for (const [file, source] of Object.entries(gateSources)) assert.doesNotMatch(source, /sod29-action|adm29-pill/, `${file}: actions are .r29-btn, choices .r29-chip`);
  assert.match(page, /data-adm-look="hall"/); assert.match(room, /data-admin-raziel-presence="oracle"/);
  assert.match(page, /lazy\(\(\) => import\("\.\.\/components\/admin2029\/room\/CommandRoom2029\.jsx"\)\)/, "the room is its own lazy chunk");
  assert.doesNotMatch(page, /FrontLive|RazielDock|adminLook/, "one design: the second alternative is not shipped");
});

test("closure (ZURIEL 1.12.2026): latest row per task decides its state; no next step = no decision; the freeze is a log row; PRs come from the gate's snapshot", () => {
  const at = d => `2026-11-${d}T10:00:00Z`;
  const rows = [
    { task_key: "T1", from_actor: "CLAUDE", status: "IN_PROGRESS", open_threads: "x", created_at: at(20) },
    { task_key: "T1", from_actor: "CLAUDE", status: "BRANCH-ONLY; AWAITING_APPROVAL", open_threads: "אישור מיזוג", created_at: at(29) },
    { task_key: "T2", from_actor: "GPT", status: "DEPLOYED; LIVE; VERIFIED", open_threads: "", created_at: at(28) },
    { task_key: "T3", from_actor: "GPT", status: "BRANCH-ONLY; NOT MERGED; NOT DEPLOYED", open_threads: "", created_at: at(10) },
    { task_key: "CLOSURE_GATE_FREEZE_337_20261201", from_actor: "CLAUDE", status: "FREEZE_ACTIVE", created_at: at(30) },
  ];
  const w = workClosure(rows, { now: Date.parse("2026-11-30T12:00:00Z") });
  assert.deepEqual(w.tasks.map(t => [t.taskKey, t.bucket]), [["T1", "awaiting"], ["T2", "closed"], ["T3", "branch"]]);
  assert.equal(w.counts.noDecision, 1, "T3 has no next step");
  assert.equal(w.tasks.find(t => t.taskKey === "T3").stale, true);
  assert.equal(freezeState(rows).active, true);
  assert.equal(freezeState([...rows, { task_key: "CLOSURE_GATE_FREEZE_337_20261201", status: "LIFTED", created_at: at(30).replace("10:", "11:") }]).active, false);
  assert.ok(CLOSURE_BOARD.prs.length > 0 && CLOSURE_BOARD.classes.READY_FOR_APPROVAL.release === "READY_FOR_APPROVAL");
  assert.ok(!Object.keys(CLOSURE_BOARD.classes).some(k => /STALE|ABANDON/.test(k)), "the reflection carries no abandonment class");
  assert.ok(boardSummary(CLOSURE_BOARD).every(g => g.prs.length && g.he && g.action));
  const gate = gateSources["AdminGateSettings2029.jsx"];
  assert.match(gate, /rpc\("get_work_log_current"\)\.select\(/, "columns limited on the server");
  assert.doesNotMatch(gate, /admin_worklog_(update|delete|archive)/, "no work-log write from the screen");
  assert.match(gate, /משקף בלבד/, "the screen says it reflects, it does not decide");
});
