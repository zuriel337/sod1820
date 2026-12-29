import test from "node:test";
import assert from "node:assert/strict";
import { TREND_ROOMS, trendBoard, trendLanes, explainTrend, threadPlace } from "../src/lib/trendBoard337.js";
import { behaviourTrends, halfWeekTrends } from "../src/lib/weeklyTrend2029.js";

const day = (hours, sections, human, more = {}) => ({ version: 1, hours, threshold: { events: 10 }, sections: Object.entries(sections).map(([section, views]) => ({ section, views })), totals: { human }, activity: [], ...more });
// 552 hours before the week are 3.2857 weeks: 460 are an average week of 140.
const week = day(168, { number: 70, books: 280, posts: 133, community: 9 }, { page_views: 700, computes: 210, els_searches: 30 }, { added: { posts: 3, codes: 1, contributions: 0 } });
const month = (moves) => day(720, { number: 530, books: 740, posts: 593, community: 60 }, { page_views: 3000, computes: 670, els_searches: 490 }, moves ? { moves } : {});
const of = (board, id) => board.rooms.find(r => r.id === id);

test("a direction is shown only when the server checked it, and only as the server says", () => {
  const plain = trendBoard(week, month());
  assert.equal(plain.checked, false); assert.ok(plain.rooms.every(r => r.trend === null && !r.odd)); assert.equal(of(plain, "number").value, 70);
  const board = trendBoard(week, month({ number: "down", books: "up", posts: "flat", computes: "down" }));
  assert.equal(of(board, "number").trend.dir, "down"); assert.equal(of(board, "number").trend.pct, -50);
  assert.equal(of(board, "books").trend.dir, "up"); assert.equal(of(board, "posts").trend.dir, "flat");
  assert.equal(of(board, "els").trend, null, "a room the server did not name has no direction");
  assert.equal(of(board, "calculator").trend, null, "a direction against the figures is dropped");
  assert.equal(of(board, "community").value, null, "under ten there is no figure");
});

test("four lanes: rising, falling, new and unusual; numbers only from the list of three visitors", () => {
  const board = trendBoard(week, month({ number: "down", books: "up" })), lanes = Object.fromEntries(trendLanes(board, { numbers: [{ n: 358, turn: 1 }, { n: 776, turn: null }, { n: 26, turn: -1 }] }, week).map(l => [l.id, l.items.map(x => x.text)]));
  assert.deepEqual(lanes, { up: ["ספרים", "358"], down: ["מספרים", "26"], new: ["3 מאמרים חדשים", "צופן חדש"], odd: ["ספרים", "מספרים"] });
  assert.deepEqual(trendLanes(null, null, null).map(l => l.items.length), [0, 0, 0, 0]);
});

test("the explanation says what it leans on, and never a person, a count of visitors or a cause", () => {
  const board = trendBoard(week, month({ number: "down", books: "up", posts: "flat" })), all = [null, ...board.rooms].map(r => explainTrend(board, r));
  assert.equal(all[0].say, "הכניסות לאתר דומות לשבוע ממוצע. מספרים, ספרים נעים אחרת מהאתר.");
  assert.match(explainTrend(board, of(board, "books"), true).say, /280 כניסות השבוע, מול 140 בשבוע ממוצע קודם\. העלייה חזקה/);
  assert.match(explainTrend(board, of(board, "els")).say, /אין כיוון ברור/);
  assert.match(explainTrend(trendBoard(week, month()), of(board, "books")).note, /אחרי שהשרת יבדוק/);
  for (const x of all) { assert.ok(x.say && x.note); assert.doesNotMatch(x.say + x.note, /בעלים|undefined|NaN|null/); }
});

test("the thread keeps its two ends, and every room has a name and a safe address", () => {
  assert.deepEqual([{ pct: -300 }, { pct: 0 }, { pct: 50 }, null].map(threadPlace), [0, .5, .75, null]);
  assert.equal(new Set(TREND_ROOMS.map(r => r.id)).size, 10); assert.ok(TREND_ROOMS.every(r => r.href === null || /^\/[a-z]+$/.test(r.href)));
});

test("the trends that stand elsewhere on the site follow the same check", () => {
  const act = (hours, events, more) => ({ version: 1, hours, threshold: { events: 10 }, totals: { human: {} }, activity: [{ surface: "activity_2029", event_type: "compute", events }], ...more });
  assert.equal(behaviourTrends(act(168, 280), act(720, 740)).length, 1, "a server that does not check yet: as it was");
  assert.equal(behaviourTrends(act(168, 280), act(720, 740, { moves: {} })).length, 0);
  assert.equal(behaviourTrends(act(168, 280), act(720, 740, { moves: { computes: "up" } }))[0].dir, "up");
  const half = moves => halfWeekTrends({ version: 1, trend: [{ surface: "activity_2029", event_type: "compute", recent: 40, earlier: 20 }], ...(moves ? { moves } : {}) }).length;
  assert.deepEqual([half(), half({}), half({ computes: "down" }), half({ computes: "up" })], [1, 0, 0, 1]);
});

test("the exact count of entries is the administrator's; everyone else reads a relation (ZURIEL 29.12.2026)", async () => {
  const { roomWords } = await import("../src/lib/trendBoard337.js");
  const room = { value: 547, unit: "כניסות", trend: { dir: "down", pct: -27, recent: 547, earlier: 749 }, gap: 0 }, board = { checked: true, rooms: [room], site: null };
  assert.equal(roomWords(room), "27% פחות משבוע ממוצע"); assert.equal(roomWords(room, true), "547 כניסות השבוע");
  for (const r of [room, { ...room, trend: null }, { ...room, trend: { ...room.trend, dir: "flat", pct: 3 } }]) for (const checked of [true, false]) {
    assert.doesNotMatch(explainTrend({ ...board, checked }, r).say + roomWords(r), /547|749/); assert.match(explainTrend({ ...board, checked }, r, true).say, /547/);
  }
});
