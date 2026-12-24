import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gematriaMessage, gematriaMessages, GEMATRIA_SHOWN, METHOD_MISSING } from "../src/lib/community/communityRoyalTour6Gematria.js";
import sample from "../src/lib/community/communityRoyalTour6GematriaSample.json" with { type: "json" };

const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const member = (i, over = {}) => ({ id: `0000000${i}-0000-4000-8000-000000000000`, value: 100, method: "רגיל", method_label: "רגיל", phrase: "מילה" + i, created_at: `2026-12-24T1${i % 10}:00:00Z`, ...over });
const group = (members, over = {}) => ({ value: 100, credit_name: "סלי מור", credit_slug: "sali-mor", latest_at: members[0].created_at, total_count: members.length, is_anchor: false, members, ...over });

test("every gematria is a line of its own, newest first, with the method the reader states", () => {
  const out = gematriaMessages({ latest_groups: [group([member(1), member(2)]), group([member(3, { value: 7, method: "מסתתר", method_label: "מסתתר" })], { value: 7, credit_name: "יניב לוי", credit_slug: "yaniv" })] });
  assert.equal(out.length, 3);
  assert.deepEqual(out.map(m => m.gem.phrase), ["מילה3", "מילה2", "מילה1"]);
  const hidden = out.find(m => m.gem.value === 7);
  assert.equal(hidden.gem.method, "מסתתר"); assert.equal(hidden.writer, "יניב לוי"); assert.equal(hidden.slug, "yaniv");
  assert.equal(out[0].source, "gematria"); assert.equal(out[0].kind, "community"); assert.deepEqual(out[0].numbers, [7]);
});

test("only a person of the community: no credit, the owner or the system byline never enters", () => {
  assert.equal(gematriaMessage({ id: "a", phrase: "x", value: 5, createdAt: "2026-12-24T10:00:00Z", creditName: null }), null);
  const out = gematriaMessages({ latest_groups: [group([member(1)], { credit_name: "צוריאל", credit_slug: "zuriel" }), group([member(2)], { credit_name: null, credit_slug: null })] });
  assert.equal(out.length, 0);
  for (const m of gematriaMessages(sample)) { assert.notEqual(m.writer, "מערכת כי לה׳ המלוכה"); assert.doesNotMatch(m.writer, /צוריאל|zuriel/i); }
});

test("a malformed record, an empty or missing feed give nothing and never throw", () => {
  assert.deepEqual(gematriaMessages(null), []); assert.deepEqual(gematriaMessages({}), []); assert.deepEqual(gematriaMessages({ latest_groups: "x" }), []);
  assert.deepEqual(gematriaMessages({ latest_groups: [group([member(1, { phrase: "" }), member(2, { created_at: "no" })])] }), []);
});

test("the stream shows a bounded number and no duplicate", () => {
  const many = Array.from({ length: 30 }, (_, i) => member(i % 10, { phrase: "ביטוי" + i, id: `1000000${i}-0000-4000-8000-000000000000`.slice(0, 36), created_at: `2026-12-${String(1 + (i % 28)).padStart(2, "0")}T10:00:00Z` }));
  assert.equal(gematriaMessages({ latest_groups: [group(many)] }).length, GEMATRIA_SHOWN);
  assert.equal(new Set(gematriaMessages(sample).map(m => m.id)).size, gematriaMessages(sample).length);
});

test("the same phrase, method and value is one discovery: the newest record stands", () => {
  const a = member(1, { phrase: "אחד", created_at: "2026-12-24T10:00:00Z" }), b = member(2, { phrase: " אחד ", created_at: "2026-12-24T12:00:00Z" }), c = member(3, { phrase: "אחד", method: "מסתתר", method_label: "מסתתר" });
  const out = gematriaMessages({ latest_groups: [group([a, b, c])] });
  assert.equal(out.length, 2);
  assert.ok(out.some(m => m.id.endsWith("00000002-0000-4000-8000-000000000000")));
});

test("the frozen review sample is the real reader's groups", () => {
  const out = gematriaMessages(sample);
  assert.equal(out.length, 7);
  assert.equal(out[0].writer, "סלי מור");
});

test("wiring: the Home row's own reader, the shared controls, one read, nothing written", () => {
  const parts = read("src/components/community2029/RoyalT6Parts2029.jsx"), hook = read("src/components/community2029/RoyalT6Live2029.jsx"), lib = read("src/lib/community/communityRoyalTour6Gematria.js"), view = read("src/components/community2029/RoyalT6Gematria2029.jsx");
  assert.match(parts, /msg\.source === "gematria"\) return <GematriaEntry6/);
  assert.match(hook, /gem\.current\.asked/); assert.match(hook, /readGematria\(\)/);
  assert.match(lib, /readDiscoveryFeed/); assert.match(lib, /discoveryGroups/);
  assert.doesNotMatch(lib, /\.from\(|supabase|\.insert\(|\.update\(|\.upsert\(|\.delete\(|\.rpc\(/);
  assert.match(view, /GematriaLine2029/); assert.match(read("src/components/experience2029/GematriaLine2029.jsx"), /GemValue2029[\s\S]*GemExpression2029/);
  assert.doesNotMatch(view, /supabase|fetch\(|\.from\(|localStorage/);
  const css = read("src/components/community2029/communityRoyalTour6.css").split("Gematria a member")[1] + read("src/components/experience2029/gematriaLine2029.css");
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
});

test("a method is shown only when the feed states one: a missing method says so and is never shown as regular", () => {
  const stated = member(1), missing = member(2, { method: undefined, method_label: undefined }), blank = member(3, { method: "  ", method_label: "" });
  const out = gematriaMessages({ latest_groups: [group([stated, missing, blank])] });
  const by = phrase => out.find(m => m.gem.phrase === phrase).gem;
  assert.equal(by("מילה1").method, "רגיל");
  for (const phrase of ["מילה2", "מילה3"]) { assert.equal(by(phrase).method, null); assert.equal(by(phrase).methodLabel, METHOD_MISSING); }
  assert.equal(METHOD_MISSING, "לא נרשמה שיטה");
  const line = read("src/components/experience2029/GematriaLine2029.jsx");
  assert.doesNotMatch(line, /"רגיל"/, "the shared line carries no default method");
  assert.match(line, /לא נרשמה שיטה/);
  // The same phrase and value with a stated and a missing method are two different discoveries (the method is part of the identity).
  assert.equal(gematriaMessages({ latest_groups: [group([member(1, { phrase: "אחד" }), member(2, { phrase: "אחד", method: undefined, method_label: undefined })])] }).length, 2);
});

test("ready for automatic publication: a verified, published gematria of Kandro or Levi arrives as a line with no change here, and an unpublished one does not exist for the stream", () => {
  const kandro = group([member(1, { phrase: "ממשלת שינוי", value: 1186 })], { value: 1186, credit_name: "יצחק שחר קנדרו", credit_slug: "shachar-kandro" });
  const levi = group([member(2, { phrase: "ביטוי של לוי", value: 300 })], { value: 300, credit_name: "יניב לוי", credit_slug: "yaniv-levi" });
  const out = gematriaMessages({ latest_groups: [kandro, levi] });
  assert.deepEqual(out.map(m => [m.writer, m.slug]).sort(), [["יניב לוי", "yaniv-levi"], ["יצחק שחר קנדרו", "shachar-kandro"]]);
  // The stream reads only what the public reader returns (published and verified); it has no path to a pending record.
  const src = read("src/lib/community/communityRoyalTour6Gematria.js");
  assert.doesNotMatch(src, /from\("gematria_words"\)|\.rpc\(|is_published\s*[:=]|update\(|insert\(/);
});
