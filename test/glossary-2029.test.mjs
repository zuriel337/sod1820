// The glossary page (/2029/glossary). Run: node --test test/glossary-2029.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findTerms, glossaryKey, readGlossary } from "../src/lib/glossary2029.js";
import { METHODS, miluiTextV } from "../src/lib/gematria.js";
import { calcGem, GEM } from "../src/lib/gematriaCore.js";
import { publicReadingPath } from "../src/lib/publicReadingRelease2029.js";

const { terms } = JSON.parse(readFileSync(new URL("../src/data/glossary2029.json", import.meta.url), "utf8"));
const names = query => findTerms(terms, query).map(term => term.id);

test("ten complete terms, each with its own address, and no owner's voice", () => {
  assert.equal(terms.length, 10); assert.equal(new Set(terms.map(term => term.id)).size, 10);
  for (const term of terms) { assert.match(term.id, /^[a-z-]+$/); for (const key of ["name", "short", "text"]) assert.ok(term[key].trim(), `${term.id} ${key}`); assert.ok(term.figure.caption); }
  assert.doesNotMatch(JSON.stringify(terms), /בעלים|בעל האתר|צוריאל|—/);
});

test("every number is what the registered engines answer", () => {
  const engine = key => METHODS.find(one => one.key === key).fn;
  for (const { id, figure } of terms) {
    if (!figure.value) continue;
    for (const phrase of figure.expressions || [figure.phrase]) assert.equal(engine(figure.method)(phrase), figure.value, `${id}: ${phrase}`);
    if (figure.cells) { assert.equal(figure.cells.reduce((sum, [, value]) => sum + value, 0), figure.value); for (const [text, value] of figure.cells) assert.equal(calcGem(text), value, `${id}: ${text}`); }
  }
  const at = id => terms.find(term => term.id === id).figure;
  assert.equal(at("milui").cells.map(([letter]) => letter).join(""), miluiTextV("א", {}));
  const mirror = METHODS.find(one => one.key === "אתבש").map;
  assert.equal(at("atbash").pairs.map(([from]) => from).join(""), "משיח"); for (const [from, to] of at("atbash").pairs) assert.equal(mirror[from], GEM[to]);
  assert.equal(glossaryKey(at("initials").words.map(word => word[0]).join("")), glossaryKey(at("initials").result));
});

test("the skip and the board are the first verse of the Torah, letter by letter", () => {
  const verse = "בראשית ברא אלהים את השמים ואת הארץ".replaceAll(" ", ""), at = id => terms.find(term => term.id === id).figure;
  assert.equal(at("cipher").rows.join(""), verse); assert.ok(at("cipher").rows.every(row => row.length === 7)); assert.ok(verse.startsWith(at("skip").letters));
  for (const id of ["skip", "cipher"]) assert.equal(at(id).lit.map(i => verse[i]).join(""), "ברא");
  assert.equal(at("skip").lit.map(i => at("skip").letters[i]).join(""), "ברא"); assert.deepEqual(at("skip").lit, [0, 7, 14]); assert.equal(at("skip").step, 7);
});

test("a search forgives marks, quotes and final letters, and says nothing when there is nothing", () => {
  for (const one of ["אתב״ש", "אתבש", "אטב״ש", 'אטב"ש', " אתב''ש "]) assert.deepEqual(names(one), ["atbash"], one);
  assert.deepEqual(names("גמטריה"), ["gematria"]); assert.equal(names("מספר")[0], "number-page"); assert.deepEqual(names("דִּלּוּג"), []); assert.deepEqual(names("דִּילּוּג"), ["skip"]);
  assert.equal(names("").length, 10); assert.deepEqual(names("קקק"), []); assert.equal(glossaryKey("ממצאים"), glossaryKey("ממצאימ"));
});

test("a failed, empty or slow answer is a failure and never an empty glossary", async () => {
  const answer = (body, ok = true) => async () => ({ ok, status: ok ? 200 : 503, json: async () => body });
  assert.equal((await readGlossary("x", { fetcher: answer({ terms }) })).length, 10);
  await assert.rejects(readGlossary("x", { fetcher: answer({}, false) }), /503/); await assert.rejects(readGlossary("x", { fetcher: answer({ terms: [] }) }), /not readable/);
  const never = (_, { signal }) => new Promise((_, no) => signal.addEventListener("abort", () => no(new Error("stopped"))));
  await assert.rejects(readGlossary("x", { fetcher: never, timeoutMs: 20 }), /stopped/);
});

test("the page and every way out of it are public addresses", () => {
  assert.equal(publicReadingPath("/2029/glossary"), "public");
  for (const { link } of terms) assert.equal(publicReadingPath(link.href.split("?")[0]), "public", link.href);
});
