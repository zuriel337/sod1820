// Royal Community tour v2 (337, 24.12.2026): the material, the two views, the honesty of the figures, and the colour law.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import snap from "../src/lib/community/communityRoyalTourSnapshot2029.json" with { type: "json" };
import * as M from "../src/lib/community/communityRoyalTour2029.js";
import { publicStorageMedia } from "../src/lib/mediaEgressGuard.js";

const read = p => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const FILES = ["RoyalTourParts2029", "RoyalTourCommunity2029", "RoyalTourPeople2029", "RoyalTourHome2029", "RoyalTourStats2029", "RoyalTourAdmin2029", "CommunityRoyalTour2029", "RoyalTourMetrics2029", "RoyalTourRhythm2029", "RoyalTourInfo2029"];

test("the snapshot holds every source the 'now' window reads, and every picture is a public object", () => {
  for (const s of ["or-geula", "reality-code", "gilui-yomi", "site-news", "reality-stream", "post", "cipher", "torat-haremez"]) assert.ok((snap.provenance.counts[s] || 0) > 0, s);
  for (const i of snap.items) for (const u of [i.image, i.video]) if (u) assert.ok(publicStorageMedia(u), "public media only: " + u);
  assert.ok(snap.items.every(i => !/^storage-object:/.test(i.image || "")));
  assert.match(snap.provenance.mode, /frozen, never live/);
});

test("one entry shape: mail, gematria and community rows join the 'now' sources without duplicates", () => {
  const e = M.tourEntries();
  assert.equal(new Set(e.map(x => x.id)).size, e.length);
  for (const s of ["mail", "gematria", "community", "or-geula", "torat-haremez"]) assert.ok(e.some(x => x.source === s), s);
  assert.ok(e.every(x => x.title && x.at && Array.isArray(x.numbers)));
  assert.ok(e.every((x, i) => i === 0 || Date.parse(e[i - 1].at) >= Date.parse(x.at)), "newest first");
});

test("verification is never inferred; the tree mark is the one labelled design example, with an exact link", () => {
  const e = M.tourEntries();
  assert.ok(e.filter(x => x.sealed).every(x => x.source === "gematria"));
  const marked = e.filter(x => x.tree);
  assert.equal(marked.length, 1);
  assert.equal(marked[0].tree.example, true);
  assert.equal(marked[0].tree.href, "/number/1237");
});

test("a person who is not a canonical contributor is never made one (no 'Yaakov Ben' identity)", () => {
  const y = M.tourEntries().find(x => x.credit === "יעקב בן");
  assert.ok(y && y.slug === null);
});

test("relations come only from a number two entries really share", () => {
  const e = M.tourEntries();
  for (const x of e) for (const r of M.relationsOf(x, e)) assert.ok(r.shared.every(n => x.numbers.includes(n) && r.entry.numbers.includes(n)));
});

test("statistics: frozen is labelled, an unavailable figure is null and never a zero", () => {
  assert.ok(M.STATS.stages.every(s => s.value === null && /20א/.test(s.why)));
  assert.ok(M.STATS.discovery.every(d => d.value > 0));
  assert.match(M.STATS.frozenOn, /^2026-12-24$/);
});

test("the visitor sees no stage ladder, no law name and no reader name; only the manager desk does", () => {
  const visitor = FILES.filter(f => f !== "RoyalTourAdmin2029").map(f => read(`src/components/community2029/${f}.jsx`)).join("\n");
  assert.ok(!/inter_agent|canonical_colors_law|reality_graph_law|COMMUNITY-|world_group_source|channel_updates|entity_collective_count/.test(visitor.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "").replace(/viewer\.admin[\s\S]{0,900}/g, "")), "no internal names outside manager blocks");
  const parts = read("src/components/community2029/RoyalTourParts2029.jsx");
  assert.match(parts, /viewer\.admin && <AdminStrip/);
  const shell = read("src/components/community2029/CommunityRoyalTour2029.jsx");
  assert.match(shell, /manager && <AdminDesk/);
  const stats = read("src/components/community2029/RoyalTourStats2029.jsx");
  assert.match(stats, /viewer\.admin && <section/);
});

test("three complete alternatives and six chapters, defaults agree with the URL guards", () => {
  assert.equal(M.ALTERNATIVES.length, 3);
  assert.deepEqual(M.CHAPTERS.map(c => c.id), ["community", "square", "researcher", "findings", "home", "stats"]);
  assert.ok(M.isChapter(M.DEFAULTS.chapter) && M.isAlt(M.DEFAULTS.alt));
  assert.ok(!M.isAlt("x") && !M.isChapter("x"));
});

test("the sky draws every entry once and joins only entries that share a number", () => {
  const e = M.tourEntries(), sky = M.skyView(e);
  assert.equal(new Set(sky.stars.map(s => s.id)).size, sky.stars.length);
  for (const l of sky.links) assert.ok(l.from.entry.numbers.includes(l.n) && l.to.entry.numbers.includes(l.n));
});

test("royal palette: tokens only, no brown role, no gold fill, reduced motion, one infinite animation", () => {
  const css = read("src/components/community2029/communityRoyalTour2029.css");
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css), "no literal colours");
  assert.ok(!/--r29-amber|--s29-warm-accent|--r29-rose|--s29-panel|--s29-card/.test(css), "no brown-producing roles");
  assert.ok(!/(?:background|fill)[^;{}]*color-mix\(in oklab,var\(--r29-gold\)\s*[1-9]\d?%/.test(css.replace(/--rt-(gold-soft|gold-line|numeral)[^;]*;/g, "")), "gold is never a fill");
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.equal((css.match(/animation:[^;}]*infinite/g) || []).length, 1);
});

test("components: no network, store or write; reachable only in the owner-review build", () => {
  for (const f of FILES) assert.ok(!/\bfetch\(|supabase|localStorage|sessionStorage|XMLHttpRequest|dangerouslySetInnerHTML|\.rpc\(|<form|type="submit"/.test(read(`src/components/community2029/${f}.jsx`)), f);
  assert.ok(!/\bfetch\(|supabase|\.rpc\(/.test(read("src/lib/community/communityRoyalTour2029.js")));
  const page = read("src/pages/Community2029Page.jsx");
  assert.match(page, /CommunityRoyalTour2029 = import\.meta\.env\.VITE_ROYAL_HERE_REVIEW === "owner-only" \? React\.lazy/);
  assert.match(page, /tour2: CommunityRoyalTour2029/);
  assert.ok(!/import CommunityRoyalTour2029/.test(page));
  assert.match(page, /tour: CommunityTour2029/, "the first tour is kept for comparison");
});
