// Royal Community tour v4 — three alternatives for the community front and the researchers' square (337, 24.12.2026). Pure checks; no network, no database.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ALTS, isAlt4, ROOMS4, LOOK_OF_ALT, frontView, atlasPoints, chordView, byDay, hourOf, ATLAS_DAYS } from "../src/lib/community/communityRoyalTour4.js";
import { people, tourEntries, communityEntries } from "../src/lib/community/communityRoyalTour3.js";
import { isLook } from "../src/lib/community/communityRoyalTour3.js";

const dir = new URL("../src/components/community2029/", import.meta.url);
const read = f => fs.readFileSync(new URL(f, dir), "utf8");
const FILES = ["CommunityRoyalTour4.jsx", "RoyalT4Parts2029.jsx", "RoyalT4Hall2029.jsx", "RoyalT4Atlas2029.jsx", "RoyalT4Codex2029.jsx"];

test("three alternatives, each mapped to an existing researcher look; the rooms are front, square and one researcher", () => {
  assert.deepEqual(ALTS.map(a => a.id), ["hall", "atlas", "codex"]);
  assert.ok(ALTS.every(a => isAlt4(a.id) && isLook(LOOK_OF_ALT[a.id])));
  assert.deepEqual(ROOMS4.map(r => r[0]), ["front", "square", "researcher"]);
});
test("the front takes its lead from the real entries and invents nothing", () => {
  const all = communityEntries(tourEntries());
  const f = frontView(all);
  assert.ok(f.lead && all.includes(f.lead));
  assert.equal(f.rest.length, all.length - 1);
  if (all.some(e => e.numbers.length)) assert.ok(f.lead.numbers.length > 0, "the lead carries a number whenever any entry does");
  assert.deepEqual(frontView([]), { lead: null, rest: [] });
});
test("the atlas places a finding by the hour of the day and by how long ago; older than the window stays off the map", () => {
  const all = communityEntries(tourEntries());
  const now = Date.parse(all[0].at) + 864e5;
  const pts = atlasPoints(all, now);
  assert.ok(pts.length > 0 && pts.length <= all.length);
  for (const p of pts) { assert.ok(p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100); assert.ok(p.days <= ATLAS_DAYS); }
  assert.equal(atlasPoints(all, now + 400 * 864e5).length, 0);
  const noon = "2026-12-24T09:00:00Z";   // 11:00 Jerusalem winter time
  assert.equal(Math.round(hourOf(noon)), 11);
  assert.equal(hourOf("nope"), null);
});
test("a bridge joins researchers by a real shared voice or number, and never to themselves", () => {
  const ps = people(communityEntries(tourEntries()));
  const v = chordView(ps);
  assert.equal(v.nodes.length, ps.length);
  for (const c of v.chords) {
    assert.notEqual(c.from, c.to);
    if (c.kind === "voice") assert.ok(c.from.voices.includes(c.value) && c.to.voices.includes(c.value));
    else assert.ok(c.from.p.numbers.includes(c.value) && c.to.p.numbers.includes(c.value));
  }
});
test("the codex groups findings by day, newest day first", () => {
  const all = communityEntries(tourEntries());
  const days = byDay(all, iso => String(iso).slice(0, 10));
  assert.equal(days.reduce((n, d) => n + d.list.length, 0), all.length);
  for (let i = 1; i < days.length; i++) assert.ok(days[i - 1].key > days[i].key);
});
test("the square is the community's own: the seal needs the flag, a public unverified name shows no negative label", () => {
  const ps = people(communityEntries(tourEntries()));
  assert.ok(ps.some(p => p.verified) && ps.some(p => !p.verified));
  for (const f of FILES) assert.ok(!/לא מאומת|אינו מאומת|לא אומת/.test(read(f)), f);
});
test("every named import from a lib module in tour 3 and 4 exists (a missing export breaks the build, not the node tests)", async () => {
  const targets = [...FILES, "RoyalTourFindings2029.jsx", "CommunityRoyalTour3.jsx", "RoyalT3Researcher2029.jsx", "RoyalT3Square2029.jsx"];
  for (const f of targets) {
    const src = read(f);
    for (const m of src.matchAll(/import\s*\{([^}]+)\}\s*from\s*"(\.\.?\/[^"]+\.js)"/g)) {
      const mod = await import(new URL(m[2], new URL(f, dir)).href);
      for (const name of m[1].split(",").map(s => s.trim().split(/\s+as\s+/)[0]).filter(Boolean)) assert.ok(name in mod, `${f}: ${name} is not exported by ${m[2]}`);
    }
  }
});
test("the tour is preview-only: gated by the owner-review flag, no write, no fetch, no raw colour, no private name", () => {
  const page = fs.readFileSync(new URL("../src/pages/Community2029Page.jsx", import.meta.url), "utf8");
  assert.match(page, /CommunityRoyalTour4 = import\.meta\.env\.VITE_ROYAL_HERE_REVIEW === "owner-only"/);
  const css = fs.readFileSync(new URL("communityRoyalTour4.css", dir), "utf8");
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(css.replace(/\/\*[\s\S]*?\*\//g, "")), "no hex colour: semantic role tokens only");
  assert.ok(!/\b(rgb|hsl)a?\(/.test(css), "no raw colour functions");
  for (const f of FILES) {
    const src = read(f).replace(/\/\/.*$/gm, "");
    assert.ok(!/\bfetch\(|supabase|localStorage|sessionStorage|\.insert\(|\.rpc\(/.test(src), f + " reads and writes nothing");
    assert.ok(!/צוריאל|zuriel/i.test(src), f + " names no private identity");
  }
});
