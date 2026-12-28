import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BOOK_REGISTRATIONS } from "../src/data/bookRegistrations2029.js";
import { getAllBookReaderManifests } from "../src/data/bookReader2029.js";
import { BOOK_SUBJECTS, bookNews, bookSubjects, bookTopicLabel, journeyNews, razielOffers } from "../src/lib/bookNews2029.js";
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
  const open = { ...reg("sefer-yetzirah"), availability: { state: "OPEN", flag: null }, product: { ...reg("sefer-yetzirah").product, opened: { on: "2026-12-27", decision: "x" } } };
  assert.deepEqual(news(null, { registrations: [open] }), [], "open without an approval");
  assert.deepEqual(news({ lock_books: { enabled: true, mode: "all" } }), []);
  assert.deepEqual(news({ lock_book_ahavat_torah: { enabled: true, mode: "all" } }), []);
  assert.equal(bookTopicLabel("book:sefer-hapliah").label, "ספר מהספרייה"); assert.equal(bookTopicLabel("cat:x"), null);
});
test("a new gate in an open book is its own news, and leads to the gate", () => {
  const records = { "ahavat-torah": { renewed: [{ on: "2026-12-27", decision: "x", text: "שער חדש", href: "/book/ahavat-torah?page=19" }] } };
  const [gate] = news(null, { records }); assert.equal(gate.item.sourceKind, "book_gate"); assert.equal(gate.href, "/book/ahavat-torah?page=19"); assert.equal(gate.title, "אהבת תורה · שער חדש");
});
test("a new book stands in the centre for everyone, and the reader's own news keep the second place", () => {
  const row = (id, days, follow) => ({ id, at: new Date(NOW - days * DAY).toISOString(), follow, item: { sourceKind: "post", sourcePublishedAt: new Date(NOW - days * DAY).toISOString() }, row: {} });
  const x = homeNews([...news(null), row("new", .1), row("mine", 1, "מימד חמש")], { now: NOW });
  assert.equal(x.lead.model.id, "book:ahavat-torah"); assert.equal(x.beyond.model.id, "mine");
  assert.equal(homeNews([...news(null), row("new", .1)], { since: NOW - DAY, now: NOW }).lead.model.id, "new", "seen already: it does not come back as new");
});
test("a book, its author, the library and its subjects can be followed through the one engine, and nothing else opens with them", () => {
  const subjects = bookSubjects("ahavat-torah"), topics = subjects.map(([topic]) => topic);
  assert.ok(topics.includes("book:ahavat-torah") && topics.includes("books:new") && topics.includes("subject:letters") && topics.some(topic => topic.startsWith("author:")));
  for (const topic of topics) { assert.ok(postPanelFollowAllowed("book_follow_2029", topic), topic); assert.ok(followedAs([topic], subjects)); }
  for (const topic of ["number:345", "cat:x", "book:", "book:Bad Slug"]) assert.equal(postPanelFollowAllowed("book_follow_2029", topic), false, topic);
  assert.ok(!bookSubjects("sefer-yetzirah").some(([topic]) => topic.startsWith("author:")), "an attribution is not a writer");
  const { subjects: named } = JSON.parse(readFileSync(new URL("../public/book-data/royal-library.index.json", import.meta.url), "utf8"));
  for (const [id, label] of Object.entries(BOOK_SUBJECTS)) assert.equal(named.find(item => item.id === id)?.label, label);
});
test("journeys: no request while their lock is closed or unknown; once open, only the published library", async () => {
  let asked = 0; const read = async () => { asked += 1; return { ok: true, items: [{ slug: "a", title: "מסע", published_at: "2026-12-27T10:00:00Z" }, { slug: null, title: "פרטי" }] }; };
  assert.deepEqual(await journeyNews(null, read), []); assert.deepEqual(await journeyNews({ lock_journeys: { enabled: true } }, read), []); assert.equal(asked, 0);
  const list = await journeyNews({ lock_journeys: { enabled: false } }, read); assert.deepEqual(list.map(x => [x.id, x.href]), [["journey:a", "/journeys/a"]]);
  assert.deepEqual(await journeyNews({ lock_journeys: { enabled: false } }, async () => ({ ok: true, sandbox: true, items: [{ slug: "a", title: "x", published_at: "2026-12-27" }] })), []);
});
test("Raziel's offers wait silently: a true reason, no tokens, and none without a follow", () => {
  const [book] = news(null); assert.deepEqual(razielOffers([book]), []);
  assert.deepEqual(razielOffers([{ ...book, follow: "ספריית הספרים" }])[0], { subject: "book:ahavat-torah", href: "/book/ahavat-torah", title: "אהבת תורה", because: "כי בחרת לעקוב אחרי ספריית הספרים", tokens: 0, active: false });
});
