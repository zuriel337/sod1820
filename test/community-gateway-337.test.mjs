// Community gateway preview (337, 24.12.2026): five separate stages, private items never public, numbers as plain links, library figures real and frozen.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import snapshot from "../src/lib/community/communityRoyalSnapshot2029.json" with { type: "json" };
import gw from "../src/lib/community/communityGatewaySnapshot2029.json" with { type: "json" };
import lab from "../src/lib/community/communityLabSnapshot2029.json" with { type: "json" };
import * as G from "../src/lib/community/communityGateway2029.js";

const read = p => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const admin = { admin: true, member: true }, member = { member: true }, guest = {};
const by = (items, ref) => items.find(i => i.sourceRef === ref);

test("five stages, each with its own evidence and owner", () => {
  assert.deepEqual(G.STAGE_IDS, ["intake", "calc", "research", "tree", "promo"]);
  for (const s of G.GATEWAY_STAGES) assert.ok(s.asks && s.evidence && s.owner, s.id);
});

test("a guest and a member never receive queue or admin items", () => {
  for (const v of [guest, member]) {
    const items = G.gatewayItems(snapshot, gw, { viewer: v });
    assert.ok(items.every(i => i.visibility === "public" || (v.member && i.visibility === "members")));
    assert.ok(items.every(i => !i.queue));
  }
  assert.ok(G.gatewayItems(snapshot, gw, { viewer: admin }).some(i => i.queue === "protected-intake"));
});

test("no stage is inferred: a stage is done only when its own record says so, and a gap stops the climb", () => {
  const items = G.gatewayItems(snapshot, gw, { viewer: admin });
  assert.equal(G.researchState(by(items, "example:f-verified")), "research");
  assert.equal(G.researchState(by(items, "example:f-tree")), "tree");
  assert.equal(G.researchState(by(items, "example:f-promoted")), "promo");
  const kandro = by(items, "example:kandro-573");
  assert.equal(kandro.stages.promo.state, "none");
  assert.equal(kandro.stages.tree.state, "none");
  // the engine re-check moved calc to done; it did NOT move research, tree or promotion (a calculation is not an interpretation or a publication)
  for (const ref of ["example:kandro-573", "example:kandro-1237"]) {
    const k = by(items, ref);
    assert.equal(G.researchState(k), "calc");
    for (const id of ["research", "tree", "promo"]) assert.notEqual(k.stages[id].state, "done", ref + " " + id);
    assert.equal(k.stages.research.state, "none"); assert.equal(k.stages.promo.state, "none");
    assert.equal(k.queue, "protected-intake");
  }
});

test("the tree mark needs a real in-site link", () => {
  const hub = { id: "x", text: "t", credit: "c", source: "s", kind: "finding", visibility: "public", arrivalAt: "2026-12-01T00:00:00Z", title: "" };
  const ext = G.gatewayItem(hub, { stages: { intake: { state: "done" }, calc: { state: "done" }, research: { state: "done" }, tree: { state: "done", href: "https://evil.example/x" } } });
  assert.equal(G.treeMark(ext), null);
  const proto = G.gatewayItem(hub, { stages: { tree: { state: "done", href: "//evil.example" } } });
  assert.equal(G.treeMark(proto), null);
  const ok = G.gatewayItem(hub, { stages: { intake: { state: "done" }, calc: { state: "done" }, research: { state: "done" }, tree: { state: "done", href: "/number/358", place: "דף המספר 358" } } });
  assert.deepEqual({ ...G.treeMark(ok) }, { href: "/number/358", place: "דף המספר 358" });
});

test("promotion: owner only, after the tree, public only, one approval per destination", () => {
  const items = G.gatewayItems(snapshot, gw, { viewer: admin });
  const tree = by(items, "example:f-tree"), kandro = by(items, "example:kandro-573");
  assert.ok(G.promotionOptions(tree, admin).every(o => o.allowed));
  assert.ok(G.promotionOptions(tree, member).every(o => !o.allowed));
  assert.ok(G.promotionOptions(kandro, admin).every(o => !o.allowed));
  const promoted = G.promotionOptions(by(items, "example:f-promoted"), admin);
  assert.ok(promoted.find(o => o.id === "now").done && !promoted.find(o => o.id === "now").allowed);
  assert.ok(promoted.filter(o => o.id !== "now").every(o => o.allowed), "a promotion to one destination approves no other");
});

test("filters only narrow; they never add items", () => {
  const items = G.gatewayItems(snapshot, gw, { viewer: admin });
  for (const f of [{ researcher: items[0].credit }, { number: "358" }, { state: "tree" }, { from: "2026-12-01" }, { query: "x" }]) {
    const out = G.gatewayFilter(items, f);
    assert.ok(out.length <= items.length && out.every(i => items.includes(i)));
  }
  assert.ok(G.gatewayFilter(items, { number: "358" }).every(i => i.numbers.includes(358)));
});

test("latest findings: public only, ordered by INTAKE, the discovery date kept beside it", () => {
  const items = G.gatewayItems(snapshot, gw, { viewer: admin });
  const rows = G.latestFindings(items, { limit: 50 });
  assert.ok(rows.length > 0);
  const ids = new Set(rows.map(r => r.id));
  for (const i of items.filter(i => i.visibility !== "public" || i.queue)) assert.ok(!ids.has(i.id), i.id);
  const t = v => (v ? Date.parse(v) : -Infinity);
  for (let k = 1; k < rows.length; k++) {
    const a = rows[k - 1], b = rows[k];
    assert.ok(t(a.intakeAt) >= t(b.intakeAt), "intake order: " + a.id + " before " + b.id);
    if (t(a.intakeAt) === t(b.intakeAt)) assert.ok(t(a.discoveredAt) >= t(b.discoveredAt));
  }
  const r = rows.find(r => r.id.endsWith("example:f-promoted"));
  assert.ok(r.example && r.publication.approved && r.tree && r.verification.research === "done");
  assert.notEqual(r.discoveredAt, r.intakeAt);
  for (const row of rows) assert.ok(!("queue" in row) && !("openQuestions" in row));
  assert.equal(G.latestFindings(items, { limit: 0 }).length, 0);
});

test("dates: a mail's intake is its arrival, and it states no discovery date, so none is shown; nothing is borrowed", () => {
  const rows = G.latestFindings(G.gatewayItems(snapshot, gw, { viewer: member }), { limit: 50 });
  const real = rows.filter(r => !r.example && r.id.includes("inbound_emails"));
  assert.ok(real.length > 0);
  for (const r of real) {
    assert.equal(r.discoveredAt, null);
    assert.ok(Number.isFinite(Date.parse(r.intakeAt)));
  }
  const first = rows[0];
  assert.ok(Number.isFinite(Date.parse(first.intakeAt)), "the newest by intake");
});

test("researcher identity: the canonical name from contributors, never free text", () => {
  const items = G.gatewayItems(snapshot, gw, { viewer: admin });
  const names = Object.values(gw.contributors.bySlug).map(p => p.displayName);
  for (const i of items.filter(i => !i.example)) { assert.equal(i.identity.canonical, true, i.id); assert.ok(names.includes(i.credit), i.credit); }
  const k = by(items, "example:kandro-573");
  assert.equal(k.credit, "יצחק שחר קנדרו");
  assert.equal(k.identity.slug, "shachar-kandro");
  const loose = G.gatewayItem({ id: "x", text: "t", credit: "free text", source: "s", kind: "finding", visibility: "public", arrivalAt: "2026-12-01T00:00:00Z", title: "" }, { contributorSlug: "nobody", contributor: null });
  assert.equal(loose.identity.canonical, false);
  assert.equal(G.findingView(loose).researcherCanonical, false);
});

test("numbers are plain /number/N links", () => {
  assert.equal(G.numberHref(573), "/number/573");
  assert.equal(G.numberHref("x"), null);
  assert.equal(G.numberHref(-1), null);
  const src = read("src/components/community2029/CommunityFindings2029.jsx");
  assert.match(src, /<a className="r29-coin cg-number" href=\{href\}><b>\{value\}<\/b><\/a>/);
});

test("library figures: the data is the library's real public aggregate, with no names or text", () => {
  assert.equal(lab.hours.length, 7);
  assert.ok(lab.hours.every(r => r.length === 24));
  assert.equal(lab.hours.flat().reduce((a, b) => a + b, 0), lab.provenance.total);
  assert.equal(Object.values(lab.threadsByDay).reduce((n, s) => n + s.split(",").length, 0), 6753);
  assert.ok(!/@|[א-ת]{4,}/.test(JSON.stringify({ hours: lab.hours, cal: lab.cal, t: lab.threadsByDay })), "numbers only");
  const w = G.weekClockView(lab), b = G.fourYearBoardView(lab), s = G.spiralView(lab);
  assert.equal(w.cells.length, 168);
  assert.equal(w.busiest.label, "יום רביעי בשעה 07:00");
  assert.deepEqual(b.peak, { value: 150, date: "2024-10-13" });
  assert.ok(b.rows.every(r => r.dots.every(d => d.date <= lab.provenance.frozenAt)));
  assert.equal(s.threads, 6753);
  assert.equal(s.busy, 334);
  assert.deepEqual(G.spiralView(lab).paths.map(p => p.d), s.paths.map(p => p.d), "deterministic");
});

test("components: tokens only, reduced motion, no network or store", () => {
  const css = read("src/components/community2029/communityGateway2029.css");
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css), "no literal colours");
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  for (const f of ["CommunityGatewayLayer2029", "CommunityFindings2029", "CommunityRoyalFigures2029", "CommunityRoyalPreview2029"]) {
    const src = read(`src/components/community2029/${f}.jsx`);
    assert.ok(!/\bfetch\(|supabase|localStorage|sessionStorage|XMLHttpRequest|dangerouslySetInnerHTML|\.rpc\(/.test(src), f);
  }
  assert.match(read("src/components/community2029/CommunityRoyalFigures2029.jsx"), /קפואים/);
});
