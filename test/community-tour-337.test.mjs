// Royal Community acceptance tour (337, 24.12.2026): real public rows only, five separate stages, protected queue admin-only, no stage inferred,
// one honest design example, numbers as plain links, tokens-only CSS, no network or store. PREVIEW ONLY.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import snap from "../src/lib/community/communityTourSnapshot2029.json" with { type: "json" };
import gw from "../src/lib/community/communityGatewaySnapshot2029.json" with { type: "json" };
import * as T from "../src/lib/community/communityTour2029.js";
import { ROYAL_ALTERNATIVES } from "../src/lib/community/communityRoyal2029.js";
import { STAGE_IDS, findingView, latestFindings, numberHref } from "../src/lib/community/communityGateway2029.js";

const read = p => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const admin = { admin: true, member: true }, member = { member: true }, guest = {};
const items = T.tourItems();

test("every tour item is a real public row with a source, a credit and an intake time", () => {
  assert.equal(items.length, snap.items.length);
  for (const i of items) {
    assert.equal(i.visibility, "public", i.id);
    assert.ok(i.credit && i.source && i.title, i.id);
    assert.ok(Number.isFinite(Date.parse(i.stages.intake.at)), i.id);
    assert.ok(!i.queue, i.id);
  }
  assert.equal(new Set(items.map(i => i.id)).size, items.length, "unique ids");
});

test("the six families and the researchers named by the owner are all present", () => {
  const fam = T.familyCounts(items);
  for (const f of ["wa-group", "wa-channel", "mail", "researcher", "owner", "community"]) assert.ok(fam[f] > 0, f);
  const credits = items.map(i => i.credit).join("|");
  for (const name of ["קנדרו", "ציון סיבוני", "חיים שטרית", "יניב לוי", "צבי"]) assert.ok(credits.includes(name), name);
});

test("no stage is inferred: research, tree and promotion stay empty; calc is lit only where the row says verified", () => {
  for (const i of items) {
    for (const s of ["research", "tree", "promo"]) assert.equal(i.stages[s].state, "none", `${i.id}/${s}`);
    const raw = snap.items.find(r => r.id === i.id);
    assert.equal(i.stages.calc.state, raw.verified === true ? "done" : "none", i.id);
  }
});

test("a source that states no discovery date never gets its arrival time as one", () => {
  for (const i of items) {
    const f = findingView(i);
    assert.equal(f.discoveredAt ?? null, null, i.id);
    assert.ok(f.intakeAt, i.id);
  }
});

test("canonical identity: known researchers resolve to contributors, source names stay as written", () => {
  const known = items.filter(i => i.identity.canonical);
  for (const i of known) assert.ok(Object.hasOwn(gw.contributors.bySlug, i.identity.slug), i.id);
  for (const slug of ["shachar-kandro", "zion-siboni", "yaniv-levi", "sali-mor", "tzvi-opoc", "lior-shitrit"]) assert.ok(items.some(i => i.identity.slug === slug), slug);
  assert.ok(items.filter(i => !i.identity.canonical).every(i => !i.identity.slug), "no invented slug for a source name");
});

test("numbers are plain links the site's number window opens", () => {
  const numbers = items.flatMap(i => i.numbers);
  assert.ok(numbers.length >= 10);
  for (const n of numbers) assert.match(numberHref(n), /^\/number\/\d+$/);
  assert.ok(latestFindings(items, { limit: 3 }).length === 3);
});

test("the protected queue (Kandro 573 / 1237) shows to the manager view only, as counts", () => {
  assert.deepEqual(T.protectedQueue(guest), []);
  assert.deepEqual(T.protectedQueue(member), []);
  assert.ok(T.protectedQueue(admin).length > 0);
  for (const v of [guest, member]) {
    assert.equal(T.ledgerView(items, v).queueCount, 0);
    assert.ok(T.researcherCards(items, v).every(c => c.queued === 0));
    assert.equal(T.journeyStates(items, v).find(s => s.id === "new").queue.note, "");
  }
  assert.ok(T.ledgerView(items, admin).queueCount > 0);
  assert.ok(!JSON.stringify(snap).includes("934631f6") && !JSON.stringify(snap).includes("12123677"), "queue ids are not in the public snapshot");
});

test("the five measures are counted separately, by their own evidence, and add up to the total", () => {
  const led = T.ledgerView(items, member);
  assert.deepEqual(led.rows.map(r => r.id), STAGE_IDS);
  assert.equal(led.total, items.length);
  const byId = Object.fromEntries(led.rows.map(r => [r.id, r.done]));
  assert.equal(byId.intake, items.length);
  assert.equal(byId.calc, items.filter(i => i.stages.calc.state === "done").length);
  assert.equal(byId.research, 0);
  assert.equal(byId.tree, 0);
  assert.equal(byId.promo, 0);
  assert.equal(Object.values(led.byState).reduce((n, v) => n + v, 0), led.total, "each item is in exactly one furthest-stage bucket");
});

test("chapter 3: four states, the tree one is a labelled design example with a real link, the rest are real", () => {
  const states = T.journeyStates(items, member);
  assert.deepEqual(states.map(s => s.id), ["new", "verified", "tree", "promoted"]);
  const tree = states.find(s => s.id === "tree");
  assert.equal(tree.real, false);
  assert.equal(tree.example, true);
  assert.match(tree.evidence, /דוגמה לעיצוב/);
  assert.match(tree.href, /^\/number\/\d+$/);
  assert.ok(tree.path.length >= 3);
  for (const id of ["new", "verified", "promoted"]) assert.equal(states.find(s => s.id === id).real, true, id);
  assert.deepEqual(states.find(s => s.id === "new").lit, ["intake"]);
  assert.ok(states.find(s => s.id === "verified").item.stages.calc.state === "done");
  assert.ok(items.find(i => i.id === "ow-pearls").highlight);
});

test("chapters and alternatives: every chapter has at least two, the defaults and the URL guard agree", () => {
  assert.deepEqual(T.TOUR_CHAPTERS.map(c => c.id), ["river", "square", "tree", "home", "researcher", "measures"]);
  for (const c of T.TOUR_CHAPTERS) {
    assert.ok(c.alts.length >= 2, c.id);
    assert.ok(T.isTourAlt(c.id, T.TOUR_DEFAULT_ALTS[c.id]), c.id);
    assert.ok(!T.isTourAlt(c.id, "nope"), c.id);
  }
  assert.ok(!T.isTourAlt("nope", "flow"));
});

test("statistics are the canonical reader's, frozen, and research_public is never presented as verified", () => {
  const s = T.statsView();
  assert.ok(s.discovery.gematriaPublic > 0 && s.trends.length >= 2);
  assert.ok(s.trends.every(t => Number.isFinite(t.change)));
  const src = read("src/components/community2029/CommunityTourMeasures2029.jsx");
  assert.match(src, /לא מוצג כ״אומת״/);
  assert.ok(!/researchPublic[^\n]*אומת(?!ו)/.test(src.replace(/לא מוצג כ״אומת״/g, "")), "researchPublic is not labelled verified");
});

test("home and 'now' read one projection and send ids only", () => {
  assert.equal(T.HOME_PROJECTION.copies, 0);
  const src = read("src/components/community2029/CommunityTourTree2029.jsx");
  assert.match(src, /latestFindings\(items/);
  assert.match(src, /CommunityFindings2029 items=\{items\} variant="compact"/);
});

test("components: tokens only, reduced motion, no network or store", () => {
  const css = read("src/components/community2029/communityTour2029.css");
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css), "no literal colours");
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  // The only repeating motion is the slow river line; reduced motion switches it off (and the finite entrances).
  assert.ok((css.match(/animation:[^;}]*infinite/g) || []).length === 1, "one infinite animation only");
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^}]*\.ct-flow::before[^}]*animation:none/);
  for (const f of ["CommunityTour2029", "CommunityTourParts2029", "CommunityTourRiver2029", "CommunityTourPeople2029", "CommunityTourTree2029", "CommunityTourMeasures2029"]) {
    const src = read(`src/components/community2029/${f}.jsx`);
    assert.ok(!/\bfetch\(|supabase|localStorage|sessionStorage|XMLHttpRequest|dangerouslySetInnerHTML|\.rpc\(|<form|type="submit"/.test(src), f);
  }
  assert.ok(!/\bfetch\(|supabase|\.rpc\(/.test(read("src/lib/community/communityTour2029.js")));
});

test("the tour is reachable only in the owner-review build, through the existing flag", () => {
  const page = read("src/pages/Community2029Page.jsx");
  assert.match(page, /CommunityTour2029 = import\.meta\.env\.VITE_ROYAL_HERE_REVIEW === "owner-only" \? React\.lazy/);
  assert.match(page, /tour: CommunityTour2029/);
  assert.ok(!/import CommunityTour2029/.test(page), "never a static import");
});

test("the kept alternatives (river, square, network) are still linked and untouched", () => {
  const src = read("src/components/community2029/CommunityTour2029.jsx");
  assert.match(src, /view=royal&alt=\$\{a\.id\}/);
  assert.deepEqual(ROYAL_ALTERNATIVES.map(a => a.id), ["river", "square", "network"]);
});
