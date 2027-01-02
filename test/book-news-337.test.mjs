import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { BOOK_ACCEPTANCE } from "../src/data/bookAcceptance2029.js";
import { BOOK_REGISTRATIONS } from "../src/data/bookRegistrations2029.js";
import { bookNewsFactsText } from "../scripts/build-book-news-facts-2029.mjs";
import { getAllBookReaderManifests } from "../src/data/bookReader2029.js";
import { bookNews, bookSubjects, journeyNews, razielOffers } from "../src/lib/bookNews2029.js";
import { followedAs, homeNews } from "../src/lib/homeSince.js";
import { postPanelFollowAllowed } from "../src/lib/research/postFollowOpenStore2029.js";
const NOW = Date.parse("2026-12-28T20:00:00Z"), DAY = 86400000, news = (flags, more) => bookNews(flags, { now: NOW, ...more });
const reg = id => BOOK_REGISTRATIONS.find(item => item.surfaceId === `product:book:${id}`);

test("a new book is told by its own identity and address, from its real opening", () => {
  const [book, ...more] = news(null); assert.equal(more.length, 0);
  assert.equal(book.id, "book:ahavat-torah"); assert.equal(book.href, "/book/ahavat-torah"); assert.equal(book.at, "2026-12-24T20:59:00.000Z"); assert.equal(book.item.sourceKind, "book");
});
test("a book in preparation, a book without an approval and a closed book or library are never told", () => {
  const all = getAllBookReaderManifests().map(book => book.slug), told = JSON.stringify(news(null));
  for (const slug of all.filter(slug => slug !== "ahavat-torah")) assert.ok(!told.includes(`"book:${slug}"`) || slug === "ahavat-torah", slug);
  const open = { ...reg("sefer-yetzirah"), availability: { state: "OPEN", flag: null }, product: { ...reg("sefer-yetzirah").product, approval: null, opened: { on: "2026-12-27", decision: "x" } } };
  assert.deepEqual(news(null, { registrations: [open] }), [], "open without an approval");
  assert.deepEqual(news({ lock_books: { enabled: true, mode: "all" } }), []);
  assert.deepEqual(news({ lock_book_ahavat_torah: { enabled: true, mode: "all" } }), []);
});
test("a new gate in an open book is its own news, and leads to the gate", () => {
  const records = { "ahavat-torah": { renewed: [{ on: "2026-12-27", decision: "x", text: "שער חדש", href: "/book/ahavat-torah?page=19" }] } };
  const [gate] = news(null, { records }); assert.equal(gate.item.sourceKind, "book_gate"); assert.equal(gate.href, "/book/ahavat-torah?page=19"); assert.equal(gate.title, "אהבת תורה · שער חדש");
  // A correction with no decision, or with nothing to say, is not news.
  assert.ok(!news(null, { records: { "ahavat-torah": { renewed: [{ on: "2026-12-27", text: "תיקון קטן" }, { on: "2026-12-27", decision: "x" }] } } }).some(x => x.item.sourceKind === "book_gate"));
});
test("two gates of one book on one day are two news, each with its own id", () => {
  const gate = (text, page) => ({ on: "2026-12-27", decision: "x", text, href: `/book/ahavat-torah?page=${page}` });
  const gates = news(null, { records: { "ahavat-torah": { renewed: [gate("שער א", 19), gate("שער ב", 40), { ...gate("שער ג", 40) }] } } }).filter(x => x.item.sourceKind === "book_gate");
  assert.equal(gates.length, 3); assert.equal(new Set(gates.map(x => x.id)).size, 3);
  const x = homeNews(gates, { now: NOW }); assert.equal(new Set(x.others.flatMap(line => line.items).map(one => one.model.id)).size, 3);
});
test("nothing is told before its opening: a day that has not come, or a lock that moved without a recorded opening", () => {
  const book = reg("ahavat-torah"), product = more => [{ ...book, product: { ...book.product, ...more } }];
  assert.deepEqual(news(null, { registrations: product({ opened: { on: "2026-12-30", decision: "x" } }) }), []);
  assert.deepEqual(news(null, { registrations: product({ opened: undefined }) }), []); assert.deepEqual(news(null, { registrations: product({ opened: { on: "2026-12-27" } }) }), [], "an opening without a decision");
  assert.deepEqual(news({ lock_book_ahavat_torah: { enabled: false, updated_at: "2026-12-27T10:00:00Z" } }, { registrations: product({ opened: undefined }) }), []);
  assert.ok(!news(null, { records: { "ahavat-torah": { renewed: [{ on: "2026-12-30", decision: "x", text: "שער עתידי" }] } } }).some(x => x.item.sourceKind === "book_gate"));
});
test("a new book is told in one line among the other rooms, for everyone, and never in the place of a Post", () => {
  const row = (id, days, follow) => ({ id, at: new Date(NOW - days * DAY).toISOString(), follow, item: { sourceKind: "post", sourcePublishedAt: new Date(NOW - days * DAY).toISOString() }, row: {} });
  const rows = [...news(null), row("new", 2), row("mine", 6, "מימד חמש")], x = homeNews(rows, { now: NOW, read: {} });
  assert.equal(x.post.model.id, "new"); assert.equal(x.second.model.id, "mine"); assert.deepEqual(x.unread, []); assert.deepEqual(x.others.map(line => [line.kind, line.items[0].model.id]), [["book", "book:ahavat-torah"]]);
  const again = homeNews(rows, { since: NOW - 3 * DAY, now: NOW, read: {} }); assert.equal(again.count, 1, "seen already: it is not counted as new"); assert.equal(again.others[0].items[0].model.id, "book:ahavat-torah");
});
test("a reader follows the knowledge around a book and not its page: the registered subjects and the author", () => {
  const book = reg("ahavat-torah"), subjects = bookSubjects("ahavat-torah", ["number:1820", "cat:סוד 1820", "book:ahavat-torah", "gate:opening", "number:0"]);
  assert.deepEqual(subjects.slice(0, 2), [["number:1820", "המספר 1820"], ["cat:סוד 1820", "סוד 1820"]]); assert.equal(subjects.length, 3); assert.match(subjects[2][0], /^author:/);
  const [told] = news(null, { registrations: [{ ...book, product: { ...book.product, subjects: ["number:1820"] } }] });
  assert.equal(followedAs(["number:1820"], told.subjects), "המספר 1820"); assert.equal(followedAs(["book:ahavat-torah"], told.subjects), null);
  for (const [topic, name] of subjects) assert.equal(followedAs([topic], subjects), name);
  assert.deepEqual(bookSubjects("sefer-yetzirah"), [], "an attribution is not a writer"); assert.deepEqual(bookSubjects("unknown"), []);
});
test("journeys: no request while their lock is closed or unknown; once open, only the published library", async () => {
  let asked = 0; const read = async () => { asked += 1; return { ok: true, items: [{ slug: "a", title: "מסע", published_at: "2026-12-27T10:00:00Z" }, { slug: null, title: "פרטי" }] }; };
  assert.deepEqual(await journeyNews(null, read), []); assert.deepEqual(await journeyNews({ lock_journeys: { enabled: true } }, read), []); assert.equal(asked, 0);
  const list = await journeyNews({ lock_journeys: { enabled: false } }, read); assert.deepEqual(list.map(x => [x.id, x.href]), [["journey:a", "/journeys/a"]]);
  assert.deepEqual(await journeyNews({ lock_journeys: { enabled: false } }, async () => ({ ok: true, sandbox: true, items: [{ slug: "a", title: "x", published_at: "2026-12-27" }] })), []);
});
test("Raziel's offers wait silently: a true reason, no tokens, and none without a follow", () => {
  const [book] = news(null); assert.deepEqual(razielOffers([book]), []);
  assert.deepEqual(razielOffers([{ ...book, follow: "המספר 1820" }])[0], { subject: "book:ahavat-torah", href: "/book/ahavat-torah", title: "אהבת תורה", because: "כי בחרת לעקוב אחרי המספר 1820", tokens: 0, active: false });
});
test("the quiet check of knowledge opens one number or the new ciphers, and never a page or a book", () => {
  for (const topic of ["number:16", "number:1820", "codes:new"]) assert.equal(postPanelFollowAllowed("knowledge_follow_2029", topic), true, topic);
  for (const topic of ["number:0", "number:1234567", "number:x", "codes:all", "book:ahavat-torah", "author:x", "cat:x", "stream:reality", "number:16 "]) assert.equal(postPanelFollowAllowed("knowledge_follow_2029", topic), false, topic);
});

// The Home tells book news from a small generated list (bookNewsFacts2029.js), so that it does not load the reader's catalog and the shelf.
test("the small list is current, and tells exactly what the full registrations tell, under every lock", () => {
  assert.equal(fs.readFileSync(new URL("../src/data/bookNewsFacts2029.js", import.meta.url), "utf8"), bookNewsFactsText(), "run npm run refresh:derived");
  const row = (enabled, more) => ({ enabled, updated_at: "2026-12-27T10:00:00Z", ...more }), keys = ["lock_books", ...BOOK_REGISTRATIONS.map(item => item.availability.flag)];
  const locks = [null, {}, ...keys.flatMap(key => [row(true, { mode: "all" }), row(true, { mode: "anon" }), row(false)].map(value => ({ [key]: value })))];
  const full = { registrations: BOOK_REGISTRATIONS, records: BOOK_ACCEPTANCE };
  for (const flags of locks) for (const now of [NOW, Date.parse("2026-12-24T06:00:00Z"), NOW + 400 * DAY]) assert.deepEqual(bookNews(flags, { now }), bookNews(flags, { now, ...full }), JSON.stringify(flags));
  assert.ok(news(null).length, "the comparison is of real news");
});
test("an approval, an opening and a renewal are read from the book's record and never copied into the generated list", () => {
  assert.doesNotMatch(fs.readFileSync(new URL("../src/data/bookNewsFacts2029.js", import.meta.url), "utf8"), /"(approval|opened|renewed|state)":/);
  assert.match(fs.readFileSync(new URL("../src/lib/bookNews2029.js", import.meta.url), "utf8"), /from "\.\.\/data\/bookAcceptance2029\.js"/);
});
test("the Home's news never loads the reader's catalog, the shelf or the whole product map", () => {
  const seen = new Set(), walk = url => { if (seen.has(url.pathname)) return; seen.add(url.pathname);
    for (const [, from] of fs.readFileSync(url, "utf8").matchAll(/^(?:import|export)\s[^'"]*?from\s+["'](\.[^"']+)["']/gm)) walk(new URL(from, url)); };
  walk(new URL("../src/lib/bookNews2029.js", import.meta.url));
  const heavy = [...seen].filter(path => /bookReader2029|bookRegistrations2029|royalLibrary2029|productLifecycle2029|productAcceptance2029/.test(path));
  assert.deepEqual(heavy, []);
});
