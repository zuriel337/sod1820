// The living product (ZURIEL, 24.12.2026): one description, and every place that speaks about a product follows it.
// This is also the cross-cutting acceptance check: a public research area or a book that is not registered fails here.
import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { OWNER, PRODUCT_REGISTRATIONS } from "../src/data/productRegistrations2029.js";
import { ALL_PRODUCT_REGISTRATIONS, bookFlag, bookProduct, bookProductId } from "../src/data/bookRegistrations2029.js";
import { getAllBookReaderManifests } from "../src/data/bookReader2029.js";
import { ACCEPTANCE_CHECKS, inspectProduct, productAcceptance } from "../src/lib/productAcceptance2029.js";
import { productProgress, productState, projectProducts, UNMEASURED } from "../src/lib/productLifecycle2029.js";
import { bookPreparation, UNMEASURED as OLD_CARD_WORDS } from "../src/data/bookPreparation2029.js";
import { buildSystemSelfModel, inspectSurfaceRegistration, SYSTEM_RAIL_OWNER } from "../src/lib/systemSelfModel2029.js";
import { publicMapGroups2029, withOpenHalls2029 } from "../src/lib/publicMap2029.js";
import { publicReadingPath } from "../src/lib/publicReadingRelease2029.js";
import { SITE_LINKS, siteLinkById } from "../supabase/functions/_shared/siteLinkRegistry.js";

const preparation = JSON.parse(readFileSync(new URL("../public/book-data/books.preparation.json", import.meta.url)));
const byId = Object.fromEntries(ALL_PRODUCT_REGISTRATIONS.map(item => [item.surfaceId, item])), look = (flags = null, list = ALL_PRODUCT_REGISTRATIONS) => projectProducts(list, { flags, preparation }, siteLinkById);
const clone = value => structuredClone(value), DAY = { on: "2027-01-05", decision: "00000000-0000-4000-8000-000000000001" };

test("every product is a valid surface registration, and its address is one that the router knows", () => {
  // The registrations are data that every menu reads, so the contract is held here and not in the visitor's browser.
  for (const item of ALL_PRODUCT_REGISTRATIONS) assert.deepEqual(inspectSurfaceRegistration(item).errors, [], item.surfaceId);
  for (const [name, law] of Object.entries(OWNER)) assert.equal(law, SYSTEM_RAIL_OWNER[name], name);
  const model = buildSystemSelfModel(ALL_PRODUCT_REGISTRATIONS);
  for (const item of ALL_PRODUCT_REGISTRATIONS) {
    const verdict = productAcceptance(item, model.surfaces);
    assert.deepEqual(verdict.missing, [], item.surfaceId);
    for (const file of item.acceptanceFixtures) assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `${item.surfaceId}: ${file}`);
  }
  // The Hall answers at its own address in every state, and its live switch decides who enters.
  for (const product of look().open) assert.ok((product.href.split("?")[0] === "/heichal" ? ["public", "account"] : ["public"]).includes(publicReadingPath(new URL(product.href, "https://sod1820.co.il").pathname)), product.href);
});
test("nothing public is left outside: every open research area and every book in the system is registered", () => {
  const registered = new Set(ALL_PRODUCT_REGISTRATIONS.map(item => item.product.linkId).filter(Boolean));
  for (const link of SITE_LINKS.filter(item => item.footer?.group === "research" && item.defaultState === "public")) assert.ok(registered.has(link.id), `not connected to the product lifecycle: ${link.id}`);
  for (const { slug } of getAllBookReaderManifests()) assert.ok(byId[bookProductId(slug)], slug);
});
test("a percentage is only counted; without counted work the visitor reads that it was not set", () => {
  assert.equal(UNMEASURED, "בהכנה — טרם נקבע אחוז השלמה");
  // The old cards keep their own small file; the same words and the same count on both sides.
  assert.equal(OLD_CARD_WORDS, UNMEASURED);
  for (const [slug, entry] of Object.entries(preparation.books)) {
    const card = bookPreparation(entry), shelf = productProgress({ progress: { source: "books.preparation", key: slug } }, preparation);
    assert.deepEqual([shelf.percent, shelf.ready], [card.percent, card.ready], slug);
  }
  const broken = { books: { x: { steps: [{ id: "source", total: 2, completed: 3 }] } } };
  assert.equal(productProgress({ progress: { source: "books.preparation", key: "x" } }, broken).percent, null);
  const raziel = productState(byId["product:raziel"], { preparation });
  assert.deepEqual([raziel.label, raziel.work.percent, raziel.open], [UNMEASURED, null, false]);
  const lost = productState(byId["product:book:sefer-yetzirah"], { preparation: null });
  assert.equal(lost.label, UNMEASURED);
  for (const file of ["productRegistrations2029.js", "bookRegistrations2029.js", "bookAcceptance2029.js"]) assert.doesNotMatch(readFileSync(new URL(`../src/data/${file}`, import.meta.url), "utf8").replace(/\/\/.*$/gm, ""), /percent|\d+\s*%/);
  const guess = clone(byId["product:raziel"].product);
  assert.notDeepEqual(inspectProduct({ ...guess, progress: { source: "milestones", steps: [{ label: "כמעט", completed: 1, total: 1 }] } }), []);
  assert.deepEqual(inspectProduct({ ...guess, progress: { source: "milestones", steps: [{ label: "חיפוש", completed: 1, total: 1, evidence: "test/x.test.mjs" }, { label: "קול", completed: null, total: 1 }] } }), []);
});
test("the work, the owner's acceptance and the opening are three facts, and a book is open only with its approval and its open flag together", () => {
  const slug = "sefer-yetzirah", given = byId[bookProductId(slug)], item = { ...clone(given), product: { ...clone(given.product), approval: null } }, done = clone(preparation);
  for (const step of done.books[slug].steps) step.completed = step.total;
  const finished = productState(item, { preparation: done });
  assert.deepEqual([finished.stage, finished.approved, finished.open, finished.label], ["complete_waiting", false, false, "ההכנה הושלמה · טרם נפתח"]);
  const approved = { ...clone(item), product: { ...clone(item.product), approval: DAY } };
  assert.deepEqual([productState(approved, { preparation }).approved, productState(approved, { preparation }).open], [true, false]);
  // The preparation of this book is counted as whole here.
  // The four of them: approval x flag. Only both open the book; an open flag alone opens nothing, and neither does an approval alone.
  const flags = (enabled, mode = "all") => ({ [bookFlag(slug)]: { enabled, mode, updated_at: "2027-01-05T09:00:00Z" } }), say = (book, live) => { const { open, stage, approved: accepted, openedOn, reading } = productState(book, { preparation: done, flags: live }); return [open, stage, accepted, openedOn, reading]; };
  assert.deepEqual(say(approved, flags(false)), [true, "open", true, "2027-01-05", "פתוח לקריאה"]);
  assert.deepEqual(say(approved, flags(true)), [false, "complete_waiting", true, null, "בהכנה"]);
  assert.deepEqual(say(item, flags(false)), [false, "complete_waiting", false, null, "בהכנה"]);
  assert.deepEqual(say(item, flags(true)), [false, "complete_waiting", false, null, "בהכנה"]);
  assert.deepEqual([say(item, flags(true, "anon"))[1], say(approved, flags(true, "anon"))[1]], ["complete_waiting", "members"], "not for members either");
  // A registered release without an approval is closed as well. A product that is not a book keeps its own rule.
  assert.equal(productState({ ...clone(item), availability: { state: "OPEN", flag: null } }, { preparation }).open, false);
  assert.equal(productState(byId["product:raziel"], { flags: { lock_raziel_site: { enabled: false, mode: "all" } } }).open, true);
});
test("one change, whole site: opening one flag moves the news, the catalogue, the guide, the menu and the home promotion together", () => {
  const slug = "sefer-habahir", id = bookProductId(slug), flag = { [bookFlag(slug)]: { enabled: false, mode: "all", updated_at: "2027-01-05T09:00:00Z" } }, list = ALL_PRODUCT_REGISTRATIONS.map(item => (item.surfaceId === id ? { ...item, product: { ...item.product, approval: DAY } } : item)), before = look(null, list), after = look(flag, list);
  for (const kind of ["open", "news", "menu"]) assert.deepEqual(look(flag)[kind], look()[kind], `the flag without an approval moves nothing: ${kind}`);
  assert.ok(before.preparing.some(item => item.id === id) && !before.news.some(item => item.id === id));
  assert.equal(before.guide.find(item => item.id === `product:${id}`).href, null);
  assert.ok(after.open.some(item => item.id === id) && !after.preparing.some(item => item.id === id));
  assert.deepEqual([after.news[0].id, after.news[0].kind, after.news[0].on], [id, "opened", "2027-01-05"]);
  assert.equal(after.shelves["product:books"].find(item => item.id === id).open, true);
  assert.equal(after.guide.find(item => item.id === `product:${id}`).href, `/book/${slug}`);
  // A book is an item: it never enters the main menu. A hall does, and only once it is open.
  assert.deepEqual(after.menu, before.menu);
  const hall = { ...clone(byId["product:raziel"]) }, menuOf = flags => withOpenHalls2029(publicMapGroups2029(true), look(flags, [hall]).menu)[0].links.map(([href]) => href);
  assert.ok(!menuOf({ lock_raziel_site: { enabled: true, mode: "all" } }).includes("/raziel"));
  assert.ok(menuOf({ lock_raziel_site: { enabled: false, mode: "all" } }).includes("/raziel"));
  assert.notEqual(before.promo?.id, id);
  const promoted = { ...clone(byId[id]), product: { ...clone(byId[id].product), approval: DAY, promo: true } };
  assert.equal(look(null, [promoted]).promo, null);
  assert.equal(look(flag, [promoted]).promo.id, id);
});
test("today's menu keeps its hand-made order: no open hall is missing from it, and none is listed twice", () => {
  const groups = publicMapGroups2029(true);
  assert.deepEqual(withOpenHalls2029(groups, look(null, PRODUCT_REGISTRATIONS).menu), groups);
});
test("a future book is registered by its manifest alone, in preparation, and stays closed", () => {
  const item = bookProduct({ slug: "a-new-book", title: "ספר חדש", introduction: "ספר שנכנס עכשיו לספרייה.", pdfPages: 10 }), state = productState(item, { preparation });
  assert.equal(inspectSurfaceRegistration(item).valid, true);
  assert.deepEqual([state.stage, state.label], ["preparing", UNMEASURED]);
  assert.equal(look(null, [item]).shelves["product:books"].length, 1);
});
test("ten acceptance checks, each with its evidence; the connection to the lifecycle is verified and cannot be written by hand", () => {
  assert.deepEqual(Object.values(ACCEPTANCE_CHECKS), ["תוכן", "תפקוד", "עיצוב", "נגישות", "פרטיות", "אבטחה", "ביצועים", "ניווט", "שיתוף", "שחזור"]);
  const item = clone(byId["product:book:ahavat-torah"]), full = Object.fromEntries(Object.keys(ACCEPTANCE_CHECKS).map(id => [id, { on: "2026-12-24", evidence: "test/x.test.mjs" }]));
  assert.equal(productAcceptance({ ...item, product: { ...item.product, acceptance: { ...full, content: null } } }).ready, false);
  assert.equal(productAcceptance({ ...item, product: { ...item.product, acceptance: full } }).ready, true);
  assert.equal(productAcceptance({ ...item, product: { ...item.product, acceptance: full, href: undefined } }).ready, false);
  assert.notDeepEqual(inspectProduct({ ...item.product, acceptance: { content: { on: "2026-12-24" } } }), []);
  assert.notDeepEqual(inspectProduct({ ...item.product, acceptance: { connected: { on: "2026-12-24", evidence: "x" } } }), []);
});
