import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const html = read("public/tzofen.html");
const data = name => html.split('id="' + name + '" type="text/plain">')[1].split("</script>")[0];
const unpack = name => gunzipSync(Buffer.from(data(name), "base64")).toString();
const letters = unpack("torah-data"), lengths = data("verse-lens").split(",").map(Number);
const v = unpack("verse-text").split("\n");
const cut = (a, b) => {
  const i = html.indexOf("function " + a + "("), j = html.indexOf(b, i);
  assert(i > 0 && j > i);
  return html.slice(i, j);
};
const offsets = [0];
for (const n of lengths) offsets.push(offsets.at(-1) + n);
const terms = [html.match(/const FIN=.+/)[0], html.match(/const norm=s=>.+/)[0],
  cut("verseAt", "function locateLetter"), cut("verseWordParity", "function highlightVerseWords"),
  cut("findAtSkips", "const PALETTE="), "return {verseAt, verseWordParity, findAtSkips}"];
const make = rows => Function("T","N","VLENS","VCUM","VTEXT","scopeN",terms.join("\n"))(
  letters, letters.length, lengths, offsets, rows, () => letters.length);
const {verseAt, verseWordParity, findAtSkips} = make(v);
const digest = value => createHash("sha256").update(value).digest("hex");

test("canonical edition and whole-token alignment, all verses and endpoints", () => {
  assert.equal(digest(letters), "0b022e8eef6f9c16a20c3836c11e652e5cac45469016766f7f4fc670c9f84e1b");
  assert.equal(digest(data("verse-lens")), "19a707b8dad15a11aeffc1f0c41efff0879d0dddc60c507f412d6daa60b9e0df");
  assert.equal(data("verse-lens"), read("tools/els/data/tk-vlens.txt").trim());
  // Letter equality alone would miss a shifted word boundary (e.g. Gen 35:22).
  assert.equal(digest(v.join("\n")), "179cab00fbc5df38cdaf6c2215886f62319659d5199a5ee5bf2850c276cc2e82");
  assert.match(v[1033], /וישמע ישראל ויהיו/);
  assert.equal(v.length, 23204);
  assert.equal(lengths.length, v.length);
  assert.equal(offsets[5846], 304805);
  assert.equal(offsets.at(-1), letters.length);
  for (const [i, row] of v.entries()) {
    const s = row.replace(/[^א-ת]/gu, "").replace(/[ךםןףץ]/gu, x => "כמנפצ"["ךםןףץ".indexOf(x)]);
    assert.equal(letters.slice(offsets[i], offsets[i+1]), s, String(i));
    assert.equal(verseAt(offsets[i]), i);
    assert.equal(verseAt(offsets[i+1]-1), i);
    const parity = verseWordParity(i);
    assert.equal(parity.size, s.length);
    let pos = offsets[i];
    for (const [word, text] of row.split(/\s+/u).entries()) {
      for (const letter of text) {
        if (/[א-ת]/u.test(letter)) assert.equal(parity.get(pos++), word % 2);
      }
    }
    assert.equal(pos, offsets[i+1]);
  }
  assert.equal(verseAt(-1), -1);
  assert.equal(verseAt(letters.length), -1);
  assert.equal(make(["ש" + v[0].slice(1)]).verseWordParity(0), null);
  assert.equal(make([v[0].slice(1)]).verseWordParity(0), null);
  assert.equal(make([v[0] + "א"]).verseWordParity(0), null);
  assert.deepEqual(make([v[0].replaceAll(" ", "  ־–- ")]).verseWordParity(0), verseWordParity(0));
});

test("all canonical reference numbers and offsets including nonconsecutive chapters", () => {
  const document = {getElementById: name => ({textContent: data(name)})};
  const native = html.slice(html.indexOf("  const BOOKNM="), html.indexOf("  function verseSpan("));
  const {index,locate} = Function("document","T","N",native + "\nreturn {index:VREF, locate:locateLetter}")(document,letters,letters.length);
  const source = JSON.parse(read("public/tanakh-verses.json"));
  assert.equal(index.length, source.verses.length);
  for (let i = 0; i < index.length; i++) {
    const [b,c,n] = source.verses[i];
    assert.deepEqual(index[i],[b,c,n]);
    const first = locate(offsets[i]), last = locate(offsets[i+1]-1);
    assert.equal(first.book, source.books[b]);
    assert.equal(last.book, source.books[b]);
    assert.equal(first.chapter,c);
    assert.equal(last.verse,n);
    assert.equal(last.chapter,c);
    assert.equal(first.verse,n);
    assert.equal(first.offset,0);
    assert.equal(last.offset,lengths[i]-1);
  }
  assert.equal(locate(338080).verse,38);
});

test("findAtSkips enforces positive integer budgets even for a single letter", () => {
  for (const cap of [undefined, null, "5", 0, -1, NaN, Infinity, 0.5, 1, 5, 64]) {
    for (const t of [letters[0], letters.slice(0,2)]) {
      const rows = findAtSkips(t,[1],0,304805,cap);
      assert.equal(rows.length, Number.isSafeInteger(cap) && cap > 0 ? cap : 0);
      for (const hit of rows) assert.equal(hit.positions.map(p => letters[p]).join(""), t);
    }
  }
});

test("matrix calendar rejects a null clock but preserves epoch, default and Jerusalem civil days", async () => {
  const { openElsMatrixResearch } = await import("../src/lib/research/elsMatrixResearch.js");
  // A complete empty scan isolates calendar acceptance from candidate selection.
  const box = { S: 4, r0: 0, r1: 1, c0: 0, c1: 3 };
  const axis = { skip: 2, start: 0, dir: 1 };
  const origin = { ...axis, term: "בא", corpus: "torah", corpusId: "fixture" };
  const scanId = "calendar-fixture", contract = "els-matrix-research-v1";
  const packet = {
    source: { box, returnSnapshot: { normalizedTerm: origin.term, scope: origin.corpus, corpusId: origin.corpusId, axis } },
    scanId,
    data: {
      ok: true, origin, box, plan: { mode: "language", maxDistance: 4 },
      target: { scanId, research: contract, scope: origin.corpus, hitId: "2_1_0" },
      research: { contract, corpusLetters: 8, incomplete: 0, lines: [] },
      coverage: { complete: true, completedRays: 0, totalRays: 0 },
    },
  };
  for (const now of [null, new Date(NaN)]) {
    await assert.rejects(openElsMatrixResearch(packet, { now }), /invalid-matrix-research/);
  }
  for (const [now, day] of [
    [0, "1970-01-01"],
    [new Date("2026-12-26T21:59:59Z"), "2026-12-26"],
    [new Date("2026-12-26T22:00:00Z"), "2026-12-27"],
    [new Date("2026-07-01T20:59:59Z"), "2026-07-01"],
    [new Date("2026-07-01T21:00:00Z"), "2026-07-02"],
  ]) {
    const result = await openElsMatrixResearch(packet, { now });
    assert.equal(result.day, day);
    assert.equal(result.lastYear - result.firstYear, 2);
    assert.equal(result.coverage.complete, true);
  }
  const today = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jerusalem" }).format(new Date());
  const before = today();
  const result = await openElsMatrixResearch(packet);
  assert.ok([before, today()].includes(result.day));
});
