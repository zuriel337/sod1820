import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as engine from "../src/lib/gematria.js";
import { currentYearFilter2029, readTimeFindings2029, timeFindings2029, withTimeFindings2029 } from "../src/lib/research/timeFindings2029.js";
import { realmTime2029 } from "../src/lib/research/worldRealm2029.js";
import { TIME_DISCOVERIES } from "../src/lib/research/timeDiscoveries2029.js";

const now = { hebrew: 5787, gregorian: 2026 };
const row = (id, phrase, other_method = "רגיל", extra = {}) => ({ id, phrase, other_method, source: "חבר קהילה", created_at: `2026-12-${10 + Number(id)}T10:00:00Z`, ...extra });
const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
const client = (answer) => ({ from: () => new Proxy({}, { get: (_, key, self) => (key === "then" ? (ok, no) => Promise.resolve(answer).then(ok, no) : () => self) }) });

test("only a finding that names the current year, in its recorded method, newest first and once", () => {
  const found = timeFindings2029([row(1, "גאולה בתשפז"), row(2, "גאולה תשפו"), row(3, "גאולה"), row(4, "אור תשפז", "קדמי"), row(5, "אור תשפז", null), row(6, "תשפז"), row(7, "גאולה בתשפז")], { engine, now });
  assert.deepEqual(found.map((x) => [x.phrase, x.method, x.methodKey]), [["גאולה בתשפז", "רגיל", "רגיל"], ["אור תשפז", "משולש", "קדמי"]]);
  assert.equal(found[1].value, engine.METHODS.find((m) => m.key === "קדמי").fn("אור תשפז"));
});

test("a method that is missing or unknown is never shown as regular", () => {
  assert.deepEqual(timeFindings2029([row(1, "אור תשפז", null), row(2, "גאולה בתשפז", ""), row(3, "נס בתשפז", "שיטה אחרת")], { engine, now }), []);
});

test("an approved discovery is not shown twice; a process or the owner is not a credit", () => {
  assert.deepEqual(timeFindings2029([row(1, "תפרצי בתשפז", "ריבוע")], { engine, now, curated: TIME_DISCOVERIES }), []);
  const [a] = timeFindings2029([row(1, "אור תשפז", "רגיל", { source: "admin_curated" })], { engine, now }); assert.equal(a.credit, null); assert.doesNotMatch(a.why, /גילוי של/);
  const list = withTimeFindings2029(TIME_DISCOVERIES, timeFindings2029([row(9, "אור תשפז")], { engine, now }), () => "/number/1");
  assert.equal(list.length, TIME_DISCOVERIES.length + 1); assert.ok(list.every((x) => x.id && x.href && x.source && x.why));
  assert.deepEqual(list.map((x) => Date.parse(x.date)), list.map((x) => Date.parse(x.date)).sort((x, y) => y - x));
});

test("the year in the read moves by itself, and an answer that failed is not an empty year", async () => {
  assert.match(currentYearFilter2029(now), /תשפז/); assert.match(currentYearFilter2029({ hebrew: 5788, gregorian: 2027 }), /תשפח.*5788.*2027/);
  assert.equal(await readTimeFindings2029(client({ data: null, error: { message: "down" } }), { now }), null);
  assert.equal((await realmTime2029(client({ data: [row(1, "אור תשפז")], error: null }), now))[0].phrase, "אור תשפז");
  assert.equal((await realmTime2029(client({ data: [], error: null }), now))[0].value, 787);
  assert.deepEqual(await realmTime2029(client({ data: [], error: null }), { hebrew: 5788, gregorian: 2027 }), [], "last year's sign is not shown as this year's");
});

test("one window, one reader: no store and no second list", () => {
  const host = read("components/experience2029/TimeNow2029.jsx");
  assert.match(host, /import TimeWindow2029 from/); assert.match(host, /useApproach2029/);
  assert.doesNotMatch(host + read("lib/research/timeFindings2029.js"), /\.(insert|update|upsert|delete|rpc)\(|localStorage|sessionStorage/);
  assert.doesNotMatch(read("components/research/WorldRealm2029.jsx"), /תשפ״ז|787/);
});

test("the draw's picture is part of the hint: the one public file, whole, and its reading is what the engine gives", () => {
  const { picture } = TIME_DISCOVERIES.find((x) => x.id === "zman-geulatenu"), regular = engine.METHODS.find((m) => m.key === "רגיל").fn;
  assert.match(picture.src, /\/object\/public\/media\//); assert.match(picture.small, /_thumb/); assert.ok(picture.width && picture.height && picture.alt && picture.credit);
  assert.deepEqual([regular("תשפז"), regular("גמר"), regular("שקר")], [787, 243, 600]);
  assert.match(read("components/experience2029/TimeWindow2029.jsx"), /tw29-picture/); assert.doesNotMatch(read("components/experience2029/timeWindow2029.css"), /object-fit:\s*cover/);
});
