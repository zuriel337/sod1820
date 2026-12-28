import test from "node:test";
import assert from "node:assert/strict";
import { groupNews, homeNews, nextVisit } from "../src/lib/homeSince.js";
const NOW = Date.parse("2026-12-28T20:00:00Z"), H = 3600000, iso = h => new Date(NOW - h * H).toISOString();
const row = (id, sourceKind, h, more = {}) => ({ id, at: iso(h), item: { sourceKind, sourcePublishedAt: iso(h), ...more.item }, row: more.row || {} });
const old = (id, h) => row(id, "post", h, { item: { sourcePublishedAt: iso(3000) }, row: { edited: true } });

test("a visit ends after half an hour; a refresh or Back keeps the same boundary", () => {
  assert.deepEqual(nextVisit(null, NOW), { since: null, at: NOW });
  assert.deepEqual(nextVisit({ since: null, at: NOW - 40 * H }, NOW), { since: NOW - 40 * H, at: NOW });
  assert.deepEqual(nextVisit({ since: NOW - 40 * H, at: NOW - H / 4 }, NOW), { since: NOW - 40 * H, at: NOW });
  assert.deepEqual(nextVisit({ since: 5, at: NOW + H }, NOW), { since: null, at: NOW }, "a clock from the future is not believed");
});
test("only what came after the last visit is counted, and a new thing leads before a newer edit", () => {
  const news = homeNews([old("e1", 1), old("e2", 2), row("g1", "gallery_update", 3), row("p1", "post", 9), row("c1", "public_cipher", 20), row("p0", "post", 90)], NOW - 30 * H, NOW);
  assert.equal(news.mode, "since"); assert.equal(news.count, 5); assert.equal(news.lead.model.id, "p1");
  assert.deepEqual(news.lines.map(l => [l.kind, l.items.length]), [["public_cipher", 1], ["gallery_update", 1], ["edited", 2]]);
});
test("a Post that was published now and touched up a minute later is new, at the time it was published", () => {
  const news = homeNews([row("p", "post", 1, { item: { sourcePublishedAt: iso(2) }, row: { edited: true } })], NOW - 30 * H, NOW);
  assert.equal(news.lead.kind, "post"); assert.equal(news.lead.at, iso(2));
});
test("nothing new says so and shows the week; a first visit and a long absence show the week; a quiet week shows the latest", () => {
  const rows = [row("p1", "post", 50), row("p2", "post", 400)];
  assert.equal(homeNews(rows, NOW - 10 * H, NOW).mode, "seen");
  assert.equal(homeNews(rows, NOW - 10 * H, NOW).lead.model.id, "p1");
  assert.equal(homeNews(rows, null, NOW).mode, "week");
  assert.equal(homeNews(rows, NOW - 30 * 24 * H, NOW).mode, "week");
  assert.equal(homeNews([row("p2", "post", 400)], null, NOW).mode, "latest");
  assert.equal(homeNews([], null, NOW).lead, null);
});
test("the groups are one line: only messages the public reader placed in a named group, inside the window", () => {
  const m = (h, key = "torat-haremez") => ({ sourceKind: "group_message", at: iso(h), sourceGroup: { key, label: key } });
  assert.deepEqual(groupNews([m(1), m(2, "gilui-yomi"), m(3, null), m(99)], NOW - 30 * H, NOW), { count: 2, more: false, names: ["torat-haremez", "gilui-yomi"] });
  assert.equal(groupNews([m(99)], NOW - 30 * H, NOW), null);
  assert.equal(groupNews(null, 1, NOW), null);
});
