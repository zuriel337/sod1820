import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { keptUnitGlance, newestUnitGlance, readUnitGlance } from "../src/lib/research/unitGlance2029.js";

const doc = html => new JSDOM(html).window.document, NOW = Date.parse("2026-12-29T18:00:00Z");
const line = (phrase, value, method = "רגיל") => `<p data-expression="${phrase}" data-method="${method}" data-result="${value}">${phrase} = <a data-gem="${value}" href="/number/${value}">${value}</a></p>`;
const unit = (id, inside, day = "29.12.2026", title = "יחידה") => `<section id="${id}"><h2>${title}</h2>${day ? `<p><time datetime="${day.split(".").reverse().join("-")}">נוסף לפוסט ב־${day}</time></p>` : ""}${inside}</section>`;
const FULL = unit("a-1", line("יעקב אשר", 683) + line("בנימין נתניהו", 683) + `<p>הקדוש ברוך הוא נמצא איתנו בכל מציאות ובכל מקום.</p><blockquote>״יעקב אשר בחרתיך״</blockquote><p><a href="https://www.sefaria.org/Isaiah.41.8">ישעיהו מ״א, ח׳</a> · <a href="/post/x">הרב על הפסוק — לסרטון המלא של השיעור</a></p>`, "29.12.2026", "יעקב אשר = 683");
const glance = (html, proofs = []) => newestUnitGlance(doc(html), { proofs, now: NOW });

test("the discovery is read as it was written: expressions, result, the verse with its place, and what the unit says", () => {
  const g = glance(FULL);
  assert.deepEqual(g.equations, [{ phrase: "יעקב אשר", value: 683, method: null }, { phrase: "בנימין נתניהו", value: 683, method: null }]);
  assert.equal(g.meet, 683);
  assert.equal(g.verse, "״יעקב אשר בחרתיך״");
  assert.equal(g.verseAt, "ישעיהו מ״א, ח׳");
  assert.equal(g.text, "הקדוש ברוך הוא נמצא איתנו בכל מציאות ובכל מקום.");
  assert.equal(g.at, "2026-12-29");
  assert.equal(g.title, null, "a name that only repeats the shown line is not told twice");
});

test("a method is named only when it is not the regular one, and different results never meet", () => {
  const g = glance(unit("a", line("אור", 207) + line("רז", 214, "מילוי")));
  assert.equal(g.equations[1].method, "מילוי");
  assert.equal(g.meet, null);
  assert.equal(g.title, "יחידה");
});

test("no more than three lines, each once; the rest are counted and never dropped in silence", () => {
  const g = glance(unit("a", [1, 2, 3, 4, 5].map(n => line(`ביטוי ${n}`, 1186)).join("") + line("ביטוי 1", 1186)));
  assert.equal(g.equations.length, 3);
  assert.equal(g.more, 2);
  assert.equal(g.meet, 1186);
});

test("a line written without the marks is read only when it is one plain equation; nothing is guessed or calculated", () => {
  const g = glance(unit("a", `<p>אייזנקוט = <a data-gem="246">246</a></p><p>שמות רבים = 100 = <a data-gem="100">100</a></p><p>בלי תוצאה = <a data-gem="7">שבע</a></p>`));
  assert.deepEqual(g.equations, [{ phrase: "אייזנקוט", value: 246, method: null }]);
});

test("what is folded or hidden in the unit stays there", () => {
  const g = glance(unit("a", `<details>${line("סוד", 70)}<p>טקסט ארוך שמחכה בתוך הפרטים של היחידה.</p></details><div hidden>${line("נסתר", 710)}</div>`));
  assert.equal(g.equations.length, 0);
  assert.equal(g.text, null);
});

test("the picture is the unit's own, never the cover of the Post; a video without a poster has none and says it is a video", () => {
  assert.equal(glance(unit("a", `<video poster="/media/p.jpg"></video>`)).picture, "/media/p.jpg");
  assert.deepEqual([glance(unit("a", "<video></video>")).picture, glance(unit("a", "<video></video>")).video], [null, true]);
  assert.equal(glance(`<img src="https://x.test/cover.jpg">` + FULL).picture, null);
  assert.equal(glance(unit("a", `<img src="javascript:alert(1)"><img src="data:image/gif;base64,AA">`)).picture, null);
});

test("the newest is told: by the registered proof, or by the day the unit itself says it was added", () => {
  const html = FULL + unit("b-2", line("איזנקוט", 246), "12.12.2026") + `<section id="c-3"><h2>סוד ההיפוך</h2></section>`;
  const proofs = [{ targetId: "c-3", updatedAt: "2026-12-07T10:00:00Z", label: "עלה בידי" }];
  assert.equal(glance(html, proofs).id, "a-1");
  assert.deepEqual([glance(html, [{ ...proofs[0], updatedAt: "2026-12-30T00:00:00Z" }]).id], ["a-1"], "a time that has not come is not news");
  const known = glance(html, [...proofs, { targetId: "a-1", updatedAt: "2026-12-29T13:23:58Z", label: "שם" }]);
  assert.deepEqual([known.id, known.at], ["a-1", "2026-12-29T13:23:58Z"], "the registered time is the exact one");
  assert.equal(glance(`<section id="c-3"><h2>סוד</h2></section>`, proofs).id, "c-3");
});

test("no proof, no unit: a date in the text, a future day, a bad id or a removed unit are not an addition", () => {
  assert.equal(glance(`<section id="x"><h2>א</h2><time datetime="2026-12-28">28.12.2026</time></section>`), null);
  assert.equal(glance(unit("x", "", "05.01.2027")), null);
  assert.equal(glance(unit('x y"', "")), null);
  assert.equal(glance("<p>פוסט</p>", [{ targetId: "gone", updatedAt: "2026-12-07T10:00:00Z" }]), null);
});

test("one bounded read of one public Post, shared by everyone who asks, and a failure is not kept", async () => {
  let reads = 0, fail = true;
  const io = async id => { reads += 1; if (fail) throw new Error("offline"); return { id, slug: "s", content: FULL }; };
  const parse = html => doc(html), ask = () => readUnitGlance(9, { io, parse, proofs: [], now: NOW });
  await assert.rejects(ask()); fail = false;
  const [a, b] = await Promise.all([ask(), ask()]);
  assert.equal(reads, 2); assert.equal(a, b); assert.equal(a.id, "a-1");
  await ask(); assert.equal(reads, 2);
  assert.equal(keptUnitGlance(9, NOW + 1000).id, "a-1", "a page change has it at once");
  assert.equal(keptUnitGlance(9, NOW + 6 * 60 * 1000), undefined); assert.equal(keptUnitGlance(10, NOW), undefined);
  const source = readFileSync(new URL("../src/lib/research/unitGlance2029.js", import.meta.url), "utf8");
  for (const must of ['.eq("home_hidden", false)', "publicPostOnlyFilter()", "getPublicResearchClient()"]) assert.ok(source.includes(must), must);
});

test("the Home reads the unit only after the list is on the screen and the browser is free", () => {
  const source = readFileSync(new URL("../src/components/experience2029/HomeSince.jsx", import.meta.url), "utf8");
  assert.match(source, /glance = useUnit\(!loading\)/);
  const hook = source.slice(source.indexOf("function useUnit"), source.indexOf("function useShelf"));
  assert.match(hook, /if \(!ready \|\| glance !== undefined\) return undefined;[\s\S]*requestIdleCallback/);
});
