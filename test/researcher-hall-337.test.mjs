import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { hallModel2029, cleanWords, hallTone } from "../src/components/contributor2029/hall/hallModel2029.js";
import { placeWorldSky2029 } from "../src/components/contributor2029/hall/worldSky2029.js";
import { courseAt, daysOfNumber, placeStars } from "../src/components/contributor2029/hall/hallCourse2029.js";
import { hallOf } from "../src/components/contributor2029/hall/hallSwitch2029.js";

const dir = new URL("../src/components/contributor2029/hall/", import.meta.url), read = (file) => readFileSync(new URL(file, dir), "utf8");
const gem = (id, value, phrase) => ({ id, value, phrase, method: "ragil", createdAt: "2026-12-10T08:00:00Z" });
const item = (id, date, extra) => ({ id, kind: "message", label: "", title: "", summary: "", date, href: `/x/${id}`, ...extra });
const view = { profile: { name: "כותב" }, identity: { id: "abc" }, discoveries: { availability: "ok", history: [gem("1", 358, "משיח"), gem("2", 358, "נחש"), gem("3", 26, "הויה")] }, items: [
  item("old", "2026-01-01T00:00:00Z", { summary: "משיח = 358, והויה = 26" }),
  item("new", "2026-12-01T00:00:00Z", { title: "📷 עדכון", summary: "" }),
  item("near", "2026-06-01T00:00:00Z", { summary: "נולד בשנת 358 ולא כתוב כתוצאה" }),
  item("topic", "2026-05-01T00:00:00Z", { kind: "topic", type: "topics", title: "358 — משיח" })] };

test("a hall shows the page's own material, newest first, and invents no words", () => {
  const model = hallModel2029(view);
  assert.deepEqual(model.works.map((work) => work.id), ["new", "near", "topic", "old"]);
  assert.equal(model.works[0].headline, "");
  assert.ok(!model.showable.some((work) => work.id === "new"), "a picture-less placeholder never stands alone");
  assert.equal(cleanWords("*א* __ב__"), "א ב");
});
test("a number joins a topic or a message only where they write it themselves", () => {
  const entry = hallModel2029(view).numbers.find((number) => number.value === 358);
  assert.equal(entry.rows.length, 2); assert.equal(entry.topic.id, "topic");
  assert.deepEqual(entry.mentions.map((work) => work.id), ["old"], "a plain year is not a gematria");
});
test("two researchers are joined only by a number both hold", () => {
  const { shared } = placeWorldSky2029([{ slug: "a", numbers: [{ value: 5, rows: [1] }, { value: 7, rows: [1] }] }, { slug: "b", numbers: [{ value: 7, rows: [1] }] }]);
  assert.deepEqual(shared.map((row) => row.value), [7]);
});
test("a researcher's light is steady and only names an existing role; an unknown direction opens the page itself", () => {
  assert.equal(hallTone("x"), hallTone("x")); assert.equal(hallOf(new URLSearchParams("hall=9")), null); assert.equal(hallOf(new URLSearchParams("")), null);
});
test("halls carry no colour of their own, no new library, and load only when chosen", () => {
  for (const file of readdirSync(dir)) { const source = read(file); assert.doesNotMatch(source.replace(/url\(#[^)]*\)|#rh-[\w-]+/g, ""), /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i, file); assert.doesNotMatch(source, /from "(three|@react-three|gsap|framer-motion)/, file); }
  assert.doesNotMatch(readFileSync(new URL("../src/pages/PublicContributor2029Page.jsx", import.meta.url), "utf8"), /^import .*(ResearcherHall2029|HallParts2029|hallModel2029)/m);
});
test("every hall has a still state for reduced motion", () => { assert.match(read("hall2029.css"), /prefers-reduced-motion:reduce/); for (const file of ["HallClock2029.jsx", "HallRiver2029.jsx", "HallGates2029.jsx", "HallStone2029.jsx", "HallScroll2029.jsx", "HallFirmamentRiver2029.jsx"]) assert.match(read(file), /reducedMotion/); });

test("the firmament and the river share one course: stars never touch, stay in the sky, and the drawn light uses the same numbers", () => {
  for (const frame of [{ width: 1230, sky: 738, narrow: false, count: 40 }, { width: 354, sky: 470, narrow: true, count: 16 }]) {
    const stars = placeStars(Array.from({ length: frame.count }, (_, index) => ({ key: index, label: String(1111 - index), weight: 1 + (index % 7) })), frame);
    for (let i = 0; i < stars.length; i += 1) { const a = stars[i]; assert.ok(a.x - a.w / 2 >= -1 && a.x + a.w / 2 <= frame.width + 1 && a.y < frame.sky);
      for (const b of stars.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - 2, `${a.label} touches ${b.label}`); }
    assert.ok(courseAt(0, frame).half > courseAt(frame.sky, frame).half * 5, "a wide sky, a narrow river");
  }
  const light = read("hallLight2029.js"), course = read("hallCourse2029.js");
  for (const [shader, script] of [["mix(330.,230.,N)", "narrow ? 230 : 330"], ["min(74.,W*.055),5.,N", "narrow ? 5 : Math.min(74, width * .055)"], ["mix(W*.3,W*.44,N)", "narrow ? width * .44 : width * .3"], ["mix(58.,13.,N)", "narrow ? 13 : 58"], ["mix(W*.5,W-3.,N)", "narrow ? width - 3 : width * .5"]]) { assert.ok(light.includes(shader), shader); assert.ok(course.includes(script), script); }
});
test("a star turns the river only to days on which its number was really written", () => {
  const model = hallModel2029(view), entry = model.numbers.find((number) => number.value === 358);
  assert.deepEqual([...daysOfNumber(entry)].sort(), ["2026-01-01", "2026-12-10"]);
});
test("the light rests, stops out of sight, and is never needed to read", () => {
  const light = read("hallLight2029.js"); for (const part of ["IntersectionObserver", "document.hidden", "REST", "if (!gl) return null"]) assert.ok(light.includes(part), part);
  assert.match(read("HallFirmamentRiver2029.jsx"), /import\("\.\/hallLight2029\.js"\)/); assert.match(read("HallFirmamentRiver2029.jsx"), /isLowPowerContext/);
});
