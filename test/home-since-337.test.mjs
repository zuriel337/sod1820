import test from "node:test";
import assert from "node:assert/strict";
import { awakeOf, followedAs, groupNews, homeNews, nextVisit, subjectsOf, visitKey, writerOf } from "../src/lib/homeSince.js";
const NOW = Date.parse("2026-12-28T20:00:00Z"), H = 3600000, iso = h => new Date(NOW - h * H).toISOString();
const row = (id, sourceKind, h, more = {}) => ({ id, at: iso(h), follow: more.follow, item: { sourceKind, sourcePublishedAt: iso(h), ...more.item }, row: more.row || {} });
const edit = (id, h) => row(id, "post", h, { item: { sourcePublishedAt: iso(3000) }, row: { edited: true } });
const doc = (id, h, primaryValue, relatedValues = [primaryValue]) => ({ id, sourceKind: "gallery_update", label: "תיעוד", fullText: "", streamAddedAt: iso(h), primaryValue, relatedValues });
const news = (rows, since = null, more) => homeNews(rows, { since, now: NOW, ...more });

test("a visit ends after half an hour; a refresh or Back keeps the same boundary", () => {
  assert.deepEqual(nextVisit(null, NOW), { since: null, at: NOW, known: false });
  assert.deepEqual(nextVisit({ since: null, at: NOW - 40 * H }, NOW), { since: NOW - 40 * H, at: NOW, known: true });
  assert.deepEqual(nextVisit({ since: NOW - 40 * H, at: NOW - H / 4 }, NOW), { since: NOW - 40 * H, at: NOW, known: true });
  assert.equal(nextVisit({ since: 5, at: NOW + H }, NOW).since, null, "a clock from the future is not believed");
});
test("every account has its own memory on a shared device, and the key does not name the account", () => {
  const a = visitKey("11111111-aaaa"), b = visitKey("22222222-bbbb");
  assert.equal(new Set([a, b, visitKey(null)]).size, 3); assert.ok(!a.includes("11111111"));
});
test("a technical edit is not news: not counted, not leading, not a line. A unit with a proof is, and says what was added", () => {
  const x = news([edit("e", 1), row("p", "post", 9)], NOW - 30 * H);
  assert.equal(x.count, 1); assert.equal(x.lead.model.id, "p"); assert.deepEqual(x.lines, []);
  const grown = row("u", "post", 1, { item: { sourcePublishedAt: iso(3000) }, row: { edited: true, proven: { at: iso(4), entryHref: "/p#unit", label: "תחנה חדשה" } } });
  const y = news([grown], NOW - 30 * H); assert.equal(y.lead.kind, "grown"); assert.equal(y.lead.added, "תחנה חדשה"); assert.equal(y.lead.href, "/p#unit");
});
test("a Post that was published now and touched up a minute later is new, at the time it was published", () => {
  const x = news([row("p", "post", 1, { item: { sourcePublishedAt: iso(2) }, row: { edited: true } })], NOW - 30 * H);
  assert.equal(x.lead.kind, "post"); assert.equal(x.lead.at, iso(2));
});
test("what the reader follows leads, and one discovery outside it always has room", () => {
  const rows = [row("other", "post", 2), row("mine", "gallery_update", 20, { follow: "זרם המציאות" }), row("mine2", "post", 25, { follow: "מימד חמש" })];
  const x = news(rows, NOW - 30 * H); assert.equal(x.lead.model.id, "mine2"); assert.equal(x.beyond.model.id, "other"); assert.equal(x.mine, 2);
  const only = news([row("mine", "post", 2, { follow: "מימד חמש" }), row("week", "post", 90)], NOW - 30 * H);
  assert.equal(only.count, 1); assert.equal(only.beyond.model.id, "week", "from the week, and not counted as new since the visit");
});
test("a short visit leaves room for the week, under its own name and out of the count", () => {
  const x = news([row("p", "post", 1), row("c", "public_cipher", 60), row("d", "gallery_update", 70)], NOW - 5 * H);
  assert.equal(x.count, 1); assert.deepEqual(x.lines, []); assert.deepEqual(x.earlier.map(l => l.items[0].model.id), ["c", "d"]);
});
test("without follows the discovery needs a true research reason", () => {
  const docs = [doc("g1", 10, 16, [16, 67]), doc("g2", 290, 16), doc("g3", 340, 16), doc("g4", 12, 750)], awake = awakeOf(docs, NOW);
  assert.deepEqual(awake.get(16), { n: 16, days: 3, span: 30 }); assert.equal(awake.has(67), false); assert.equal(awake.has(750), false);
  const rows = [row("p", "post", 1), { ...row("g1", "gallery_update", 10), item: docs[0] }];
  assert.equal(news(rows, null, { awake }).beyond.proof.n, 16); assert.equal(news(rows, null).beyond, null);
});
test("follow subjects speak the engine's own topics, the nearest first, with the old aliases", () => {
  const post = { sourceKind: "post", author: "הרב לוי סודרי", categories: ["מימד חמש", "וידאו"], tags: ["1335", "נבואה"] };
  const subjects = subjectsOf(post, [{ key: "dimension-five", label: "מימד חמש" }]);
  assert.equal(followedAs(["series:dimension-five"], subjects), "מימד חמש"); assert.equal(followedAs(["category:מימד חמש"], subjects), "מימד חמש");
  assert.equal(followedAs(["author:הרב לוי סודרי", "cat:וידאו"], subjects), "הרב לוי סודרי"); assert.equal(followedAs(["num_1335"], subjects), "המספר 1335");
  assert.equal(followedAs(["els"], subjectsOf({ sourceKind: "public_cipher" })), "צפנים חדשים"); assert.equal(followedAs([], subjects), null);
  assert.ok(!subjectsOf({ ...post, author: "zuriel337" }).some(([topic]) => topic.startsWith("author:")), "a name the site does not show is not told");
});
test("nothing new says so and shows the week; a first visit and a long absence show the week; a quiet week shows the latest", () => {
  const rows = [row("p1", "post", 50), row("p2", "post", 400)];
  assert.equal(news(rows, NOW - 10 * H).mode, "seen"); assert.equal(news(rows, NOW - 10 * H).lead.model.id, "p1");
  assert.equal(news(rows).mode, "week"); assert.equal(news(rows, NOW - 30 * 24 * H).mode, "week");
  assert.equal(news([row("p2", "post", 400)]).mode, "latest"); assert.equal(news([]).lead, null);
});
test("the groups are one line: only messages the public reader placed in a named group, inside the window", () => {
  const m = (h, key = "torat-haremez") => ({ sourceKind: "group_message", at: iso(h), sourceGroup: { key, label: key } });
  assert.deepEqual(groupNews([m(1), m(2, "gilui-yomi"), m(3, null), m(99)], NOW - 30 * H, NOW), { count: 2, more: false, names: ["torat-haremez", "gilui-yomi"] });
  assert.equal(groupNews([m(99)], NOW - 30 * H, NOW), null); assert.equal(groupNews(null, 1, NOW), null);
});
test("a book in a quiet week does not stand alone: the newest from before follow with their own dates, not counted, and a writer keeps the credit", () => {
  const x = news([row("b", "book", 90), ...[1, 2, 3, 4].map(n => row(`p${n}`, "post", 200 + n, { item: { author: "דנה לוי" } }))]);
  assert.equal(x.count, 1); assert.equal(x.lead.model.id, "b"); assert.deepEqual(x.before.map(one => one.model.id), ["p1", "p2", "p3", "p4"]);
  assert.equal(writerOf(x.before[0].model.item), "דנה לוי"); assert.equal(writerOf({ sourceKind: "post", author: "zuriel337" }), null);
  assert.deepEqual(news([row("a", "post", 1), row("c", "public_cipher", 2), row("d", "post", 3), row("old", "post", 400)]).before, []);
});
