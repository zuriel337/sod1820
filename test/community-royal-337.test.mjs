import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  ROYAL_ALTERNATIVES, ROYAL_DEFAULT_ALTERNATIVE, isRoyalAlternative, COMMUNITY_ENTRIES, PRESERVED_CAPABILITIES,
  itemsFromSnapshot, riverView, squareView, networkView, royalSelect, mentionedValues,
} from "../src/lib/community/communityRoyal2029.js";
import { COMMUNITY_CONNECTION_SLOTS, COMMUNITY_CONNECTION_IDS, communityContext } from "../src/lib/community/communityConnections2029.js";

const snapshot = JSON.parse(fs.readFileSync(new URL("../src/lib/community/communityRoyalSnapshot2029.json", import.meta.url), "utf8"));
const read = p => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const items = itemsFromSnapshot(snapshot);

test("three alternatives, river first; the four entrances are preserved unchanged", () => {
  assert.deepEqual(ROYAL_ALTERNATIVES.map(a => a.id), ["river", "square", "network"]);
  assert.equal(ROYAL_DEFAULT_ALTERNATIVE, "river");
  assert.ok(isRoyalAlternative("network") && !isRoyalAlternative("grid") && !isRoyalAlternative(null));
  assert.deepEqual(COMMUNITY_ENTRIES.map(e => e.href), ["/community/chat", "/community/chat?group=stream", "/codes", "/community/researchers"]);
  for (const c of ["chat", "sources", "mail", "groups", "media", "threads", "likes", "replies", "credit", "permissions", "exact-return"]) assert.ok(PRESERVED_CAPABILITIES.includes(c), c);
});

test("snapshot rows pass the live admission; examples are flagged and every item has a source and a credit", () => {
  assert.ok(items.length >= 8);
  assert.ok(items.some(i => !i.example) && items.some(i => i.example));
  for (const i of items) { assert.ok(i.sourceRef, "source"); assert.ok(i.credit, "credit"); assert.ok(["public", "members", "admin"].includes(i.visibility)); }
  assert.match(snapshot.provenance.mode, /read-only/);
  assert.match(snapshot.provenance.reader, /community_mail_arrivals_v1/);
  assert.ok(items.filter(i => !i.example).every(i => i.kind === "mail_message" && i.visibility === "public"));
});

test("permissions only narrow in every view: a guest never sees more than a member or an admin", () => {
  const guest = royalSelect(items, { viewer: {} }), member = royalSelect(items, { viewer: { member: true } }), admin = royalSelect(items, { viewer: { admin: true, member: true } });
  assert.ok(guest.length <= member.length && member.length <= admin.length);
  assert.ok(guest.every(i => i.visibility === "public"));
  for (const view of [riverView, squareView, networkView]) {
    const g = JSON.stringify(view(guest)), full = JSON.stringify(view(admin));
    assert.ok(g.length <= full.length);
  }
  assert.equal(guest.some(i => i.visibility !== "public"), false);
});

test("river: newest day first, every item appears once, threads only by proven parent", () => {
  const days = riverView(items);
  const keys = days.map(d => d.key);
  assert.deepEqual(keys, [...keys].sort().reverse());
  const ids = days.flatMap(d => d.entries.flatMap(e => e.items.map(i => i.id)));
  assert.equal(ids.length, new Set(ids).size);
  assert.equal(ids.length, items.length);
  for (const d of days) for (const e of d.entries) if (e.kind === "thread") assert.ok(e.items.length > 1);
});

test("square: one seat per credited writer, counts add up to the items", () => {
  const seats = squareView(items);
  assert.equal(seats.reduce((n, s) => n + s.count, 0), items.length);
  assert.equal(new Set(seats.map(s => s.name)).size, seats.length);
  for (const s of seats) assert.ok(s.initial && s.items.every(i => i.credit === s.name));
});

test("network: deterministic layout, edges only from text or a proven reply, values are extracted not calculated", () => {
  const a = networkView(items), b = networkView(items);
  assert.deepEqual(a.nodes, b.nodes);
  const ids = new Set(a.nodes.map(n => n.id));
  for (const e of a.edges) { assert.ok(ids.has(e.from) && ids.has(e.to)); assert.ok(["mentions", "reply"].includes(e.type)); }
  for (const n of a.nodes) { assert.ok(n.x >= 0 && n.x <= 100 && n.y >= 0 && n.y <= 100); }
  assert.deepEqual(mentionedValues("אלף = 578 ובית = 683 ושוב = 578"), ["578", "683"]);
  assert.deepEqual(mentionedValues("אין כאן ערך"), []);
  const first = a.nodes.find(n => n.type === "value");
  if (first) { assert.ok(a.itemsFor(first.id).length >= 1); assert.ok(a.connected(first.id).has(first.id)); }
});

test("connection slots are data only; the context keeps one identity and is frozen", () => {
  assert.deepEqual(COMMUNITY_CONNECTION_IDS, ["here", "now", "treasury", "journeys", "statistics", "languages"]);
  for (const s of Object.values(COMMUNITY_CONNECTION_SLOTS)) { assert.ok(s.label && s.owner && Array.isArray(s.sends) && s.gate); assert.equal(typeof s.connect, "undefined"); assert.equal(typeof s.fetch, "undefined"); }
  const ctx = communityContext(items[0], { pathname: "/community", search: "?view=royal" });
  assert.ok(Object.isFrozen(ctx)); assert.equal(ctx.sourceRef, items[0].sourceRef); assert.equal(ctx.credit, items[0].credit);
});

test("the preview uses royal tokens only, respects reduced motion, and writes nothing", () => {
  const css = read("../src/components/community2029/communityRoyal2029.css");
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")), false, "no hex colour");
  assert.equal(/\b(rgb|rgba|hsl|hsla)\(/.test(css), false, "no rgb/hsl colour");
  assert.ok(/prefers-reduced-motion:reduce/.test(css));
  const jsx = read("../src/components/community2029/CommunityRoyalPreview2029.jsx");
  assert.equal(/\bfetch\(|supabase|\.insert\(|\.rpc\(|localStorage|sessionStorage/.test(jsx), false, "view only");
  assert.ok(/royal2029\.css/.test(jsx));
  assert.ok(/noindex:\s*true/.test(jsx));
});

test("the fictional designs open only in the isolated owner-review build; every other address shows the real community", () => {
  const page = read("../src/pages/Community2029Page.jsx");
  for (const name of ["CommunityHub2029", "CommunityRoyalPreview2029"]) {
    // the import sits behind the compile-time gate, so a public build does not even carry the chunk
    assert.ok(page.includes(`const ${name} = import.meta.env.VITE_ROYAL_HERE_REVIEW === "owner-only" ? React.lazy(() => import("../components/community2029/${name}.jsx")) : null;`), name);
    assert.equal(new RegExp(`^import .*${name}`, "m").test(page), false, "no static import in the shared page");
    assert.equal(page.split(`${name}.jsx`).length, 2, "one import only");
  }
  assert.ok(page.includes('const DESIGN_REVIEW = import.meta.env.VITE_ROYAL_HERE_REVIEW === "owner-only" && OWNER_REVIEW;'));
  assert.ok(/DESIGN_REVIEW && params\.get\("data"\) !== "live"/.test(page), "never on live data");
});
