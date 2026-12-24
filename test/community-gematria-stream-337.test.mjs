import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { admitWord, communityPerson, gematriaMessages, readGematria, GEMATRIA_PHRASES_SHOWN } from "../src/lib/community/communityRoyalTour6Gematria.js";
import sample from "../src/lib/community/communityRoyalTour6GematriaSample.json" with { type: "json" };

const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const row = (over = {}) => ({ id: "11111111-1111-4111-8111-111111111111", phrase: "מילה", ragil: 100, gadol: 200, siduri: 10, kadmi: 300, source: "סלי מור", created_at: "2026-12-24T10:00:00Z", ...over });

test("only a person of the community enters the stream: never the owner, a system or a post", () => {
  assert.equal(communityPerson("סלי מור"), "סלי מור");
  for (const s of ["צוריאל", "zuriel", "sod1820", "ZURIEL Human Gate · 2026-09-30", "culture_cipher:screen_deep_matrix_squid_v1", "פוסט 5112", "", null, "x".repeat(60)]) assert.equal(communityPerson(s), null, String(s));
  assert.equal(admitWord(row({ source: "צוריאל" })), null);
});

test("a row without a valid id, phrase, value or time is not admitted", () => {
  assert.ok(admitWord(row()));
  for (const bad of [{ id: "x" }, { phrase: "" }, { ragil: null }, { ragil: 0 }, { created_at: "no" }, { phrase: "א".repeat(91) }]) assert.equal(admitWord(row(bad)), null);
});

test("same person + same value within half a day is ONE entry; another person or another value is another entry", () => {
  const a = row({ id: "11111111-1111-4111-8111-111111111111", phrase: "א" }), b = row({ id: "22222222-2222-4222-8222-222222222222", phrase: "ב", created_at: "2026-12-24T08:00:00Z" });
  const c = row({ id: "33333333-3333-4333-8333-333333333333", phrase: "ג", source: "יניב לוי" }), d = row({ id: "44444444-4444-4444-8444-444444444444", phrase: "ד", ragil: 101 });
  const e = row({ id: "55555555-5555-4555-8555-555555555555", phrase: "ה", created_at: "2026-12-20T08:00:00Z" });
  const out = gematriaMessages([a, b, c, d, e]);
  assert.equal(out.length, 4);
  const one = out.find(m => m.writer === "סלי מור" && m.gem.value === 100 && m.gem.phrases.length === 2);
  assert.ok(one); assert.equal(one.source, "gematria"); assert.equal(one.kind, "community"); assert.deepEqual(one.numbers, [100]);
});

test("many phrases of one value show a few and say how many more", () => {
  const rows = Array.from({ length: 7 }, (_, i) => row({ id: `0000000${i}-0000-4000-8000-000000000000`, phrase: "מילה" + "אבגדהוז"[i] }));
  const [m] = gematriaMessages(rows);
  assert.equal(m.gem.phrases.length, GEMATRIA_PHRASES_SHOWN); assert.equal(m.gem.more, 7 - GEMATRIA_PHRASES_SHOWN);
});

test("the frozen review sample is all people of the community", () => {
  assert.equal(gematriaMessages(sample).length >= 3, true);
  for (const m of gematriaMessages(sample)) assert.notEqual(m.writer, "מערכת כי לה׳ המלוכה");
});

test("the reader asks only for published, verified, readable words and fails loudly", async () => {
  const calls = [];
  const q = { select: c => (calls.push(["select", c]), q), eq: (k, v) => (calls.push(["eq", k, v]), q), or: x => (calls.push(["or", x]), q), order: () => q, limit: () => Promise.resolve({ data: [row()], error: null }) };
  const out = await readGematria({ from: t => (calls.push(["from", t]), q) });
  assert.equal(out.length, 1);
  assert.deepEqual(calls.filter(c => c[0] === "eq"), [["eq", "is_verified", true], ["eq", "is_published", true]]);
  assert.ok(calls.some(c => c[0] === "or" && /is_encrypted/.test(c[1])));
  await assert.rejects(readGematria({ from: () => ({ select: () => ({ eq: () => ({ eq: () => ({ or: () => ({ order: () => ({ limit: () => Promise.resolve({ data: null, error: { message: "x" } }) }) }) }) }) }) }) }));
});

test("wiring: a gematria message gets its own entry, the stream reads it once, and nothing is written", () => {
  const parts = read("src/components/community2029/RoyalT6Parts2029.jsx"), hook = read("src/components/community2029/RoyalT6Live2029.jsx"), lib = read("src/lib/community/communityRoyalTour6Gematria.js");
  assert.match(parts, /msg\.source === "gematria"\) return <GematriaEntry6/);
  assert.match(hook, /gem\.current\.asked/); assert.match(hook, /readGematria\(getPublicResearchClient\(\)\)/);
  assert.doesNotMatch(lib, /\.insert\(|\.update\(|\.upsert\(|\.delete\(|\.rpc\(/);
  assert.doesNotMatch(read("src/components/community2029/RoyalT6Gematria2029.jsx"), /supabase|fetch\(|\.from\(|localStorage/);
  const css = read("src/components/community2029/communityRoyalTour6.css").split("Gematria a member")[1];
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
});
