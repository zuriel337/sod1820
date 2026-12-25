// "כאן" and the left panel on the Home (ZURIEL 4.12.2026): the map is built from the sections the Home renders, for the administrator only.
// FUNCTION tests run the real discovery on a real DOM (jsdom); SOURCE tests pin the wiring (admin-only, canonical frame and rail, no second system).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { HOME_MAP_ROOT, HOME_MAP_LABEL, discoverHomeSections, activeHomeSectionId, homeMapContext, homeMapSignature, homeSectionId } from "../src/lib/research/homeSurfaceMap2029.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const frame = read("src/components/experience2029/SystemFrame2029.jsx");
const page = read("src/pages/Home2029Page.jsx");
const hook = read("src/components/experience2029/useHomeSurfaceMap2029.js");

const dom = html => { const { window } = new JSDOM(`<!doctype html><body>${html}</body>`); return window.document.querySelector(HOME_MAP_ROOT); };
const ALL = { measure: () => 100 };

test("discovery: every labelled top-level section, in page order; labels come from the page itself", () => {
  const root = dom(`<div data-experience-capability="home-composition">
    <section aria-label="הפתיחה"></section><section id="hl29-map" aria-label="מפת המציאות"></section>
    <section aria-labelledby="t"><h2 id="t">אוצר המלוכה</h2></section><section><h2>הזרם</h2></section></div>`);
  const rows = discoverHomeSections(root, ALL);
  assert.deepEqual(rows.map(row => row.label), ["הפתיחה", "מפת המציאות", "אוצר המלוכה", "הזרם"]);
  assert.equal(rows[1].id, "hl29-map");                       // an existing id is kept
  assert.ok(rows.every(row => row.targetId === row.id && root.ownerDocument.getElementById(row.id)));  // every row can be scrolled to
});

test("discovery: a section added later joins the map and one removed leaves it - no list to maintain", () => {
  const root = dom(`<div data-experience-capability="home-composition"><section aria-label="א"></section></div>`);
  assert.deepEqual(discoverHomeSections(root, ALL).map(row => row.label), ["א"]);
  const added = root.ownerDocument.createElement("section"); added.setAttribute("aria-label", "חדש"); root.appendChild(added);
  assert.deepEqual(discoverHomeSections(root, ALL).map(row => row.label), ["א", "חדש"]);
  added.remove();
  assert.deepEqual(discoverHomeSections(root, ALL).map(row => row.label), ["א"]);
});

test("discovery: hidden reserves, empty (zero-height) sections, unlabelled sections and nested parts are not stations", () => {
  const root = dom(`<div data-experience-capability="home-composition">
    <section aria-label="נראה"><section aria-label="חלק פנימי"></section></section>
    <section aria-label="שמור" aria-hidden="true"></section><section aria-label="מוסתר" hidden></section><section></section><section aria-label="ריק" data-empty></section></div>`);
  const rows = discoverHomeSections(root, { measure: el => el.hasAttribute("data-empty") ? 0 : 100 });
  assert.deepEqual(rows.map(row => row.label), ["נראה"]);
});

test("ids are stable per element and unique", () => {
  const root = dom(`<div data-experience-capability="home-composition"><section aria-label="א"></section><section aria-label="ב"></section></div>`);
  const first = discoverHomeSections(root, ALL), second = discoverHomeSections(root, ALL);
  assert.deepEqual(first, second);
  assert.equal(new Set(first.map(row => row.id)).size, 2);
  assert.equal(homeSectionId(root.querySelector("section")), first[0].id);
});

test("the active section is the last one past the reading line; the first before any is", () => {
  const rows = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const tops = { a: -900, b: -40, c: 600 };
  assert.equal(activeHomeSectionId(rows, row => tops[row.id], 300), "b");
  assert.equal(activeHomeSectionId(rows, () => 500, 300), "a");
  assert.equal(activeHomeSectionId([], () => 0, 300), null);
});

test("published context: the shapes the Topic page publishes (sections, active id, bottom trail, bound to the Home address)", () => {
  const rows = [{ id: "a", label: "הפתיחה", targetId: "a" }, { id: "b", label: "מפת המציאות", targetId: "b" }];
  const context = homeMapContext({ rows, activeId: "b", href: "/" });
  assert.equal(context.subject.type, "home");
  assert.equal(context.dimensions.surfaceContextHref, "/");
  assert.deepEqual(context.dimensions.surfaceSections, rows);
  assert.equal(context.dimensions.activeSectionId, "b");
  assert.equal(context.dimensions.surfaceMapLabel, HOME_MAP_LABEL);
  assert.deepEqual(context.dimensions.bottomTrail.map(item => item.label), ["בית", "מפת המציאות"]);
  assert.equal(context.dimensions.surfaceFocus.locator, "#b");
  assert.equal(homeMapSignature(rows), "a:הפתיחה|b:מפת המציאות");
});

test("SOURCE: the Home publishes the map for the administrator only (the public pays nothing: no observer, no scroll work)", () => {
  assert.match(page, /useHomeSurfaceMap2029\(\{ research, enabled: homeAdmin === true/);
  assert.match(hook, /if \(!enabled \|\| typeof document === "undefined"\) return undefined;/);
  assert.match(hook, /window\.addEventListener\("scroll", onScroll, \{ passive: true \}\)/);
});

test("SOURCE: the canonical frame and rail carry it - the left panel and the bottom progress appear on the Home for the administrator only", () => {
  assert.match(frame, /const homeMapRail = surface === "home" && isAdmin === true && pageContext\?\.dimensions\?\.homeMap === true/);
  assert.match(frame, /const showContextRail = \(surface !== "home" \|\| homeMapRail \|\| \(reviewHere && pageContext\?\.lens === "heichal"\)\) && surface !== "control"/);
  assert.match(frame, /\(surface === "home" && isAdmin === true\)\) && Array\.isArray/);
  assert.match(frame, /\(surface === "world" \|\| surface === "topic" \|\| homeMapRail\)/);   // the bottom bar's trail and progress
  // ZURIEL 25.12.2026: "כאן" is open to every registered member and says so to a guest; the royal bar no longer calls it "under construction"
  assert.match(frame, /contextLocked \? "כאן · לחברים רשומים" : homeMapRail \? "כאן · מפת הבית"/);
  assert.match(frame, /royalShell \|\| postNavigationSource \|\| homeMapRail \? null : <span className="sod29-construction-badge"/);
  assert.match(frame, /const contextLocked = authLoading \|\| isAdmin !== true;/);
});

test("SOURCE: Raziel is untouched (still locked by the same rule) and no second panel or store was added", () => {
  assert.match(frame, /const razielLocked = contextLocked \|\| razielFeature\.loading \|\| razielFeature\.blocked;/);
  assert.doesNotMatch(hook, /createContext|localStorage|sessionStorage|fetch\(/);
  assert.equal((frame.match(/<SurfaceContextRail2029\b/g) || []).length, 2);     // the desktop rail and the sheet - the same two as before
});
