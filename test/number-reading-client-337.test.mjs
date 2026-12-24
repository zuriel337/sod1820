// number-ai-v1, client side (ZURIEL 20.12.2026): what the number page sends is accepted by BOTH the public worker and the server parser,
// and the client, worker and server keep one closed shape.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildNumberAiFactPack } from "../src/lib/research/numberAiFactPack2029.js";
import { parseNumberReadingRequest, NUMBER_READING_CONTRACT, NUMBER_READING_SURFACE } from "../supabase/functions/_shared/numberReading.js";
import { isPublicNumberReadingBody } from "../public-reading-deploy/admin-request.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const projections = [
  { root: 26, expression: "הויה", methods: [{ methodKey: "רגיל", computedValue: 26 }, { methodKey: "רגיל+מילוי", computedValue: 45 }, { methodKey: "en_ordinal", computedValue: 5 }, { methodKey: "אח״ס–בט״ע", computedValue: 7 }, { methodKey: "אטבח_רשי", computedValue: 3 }],
    connections: [{ kind: "expression", label: "אברהם" }], crossings: [{ partner: "יה", methods: ["רגיל"] }] },
  { root: 1820, methods: [{ methodKey: "רגיל", computedValue: 1820 }], connections: [], crossings: [] },
  { root: 613, expression: "תורה", methods: [{ methodKey: "רגיל", computedValue: 611 }], connections: [{ kind: "expression", label: "אב ואם" }], crossings: [] },
];

const bodyFor = (pack, extra = {}) => ({ kind: "number", again: false, contract: NUMBER_READING_CONTRACT, subject: pack.subject, visitor_id: "v123", number_request: pack.request, interaction_id: "i-1", surface: NUMBER_READING_SURFACE, mode: "regular", ...extra });

test("every fixture projection becomes a request the server parser and the public worker both admit", () => {
  for (const projection of projections) {
    const pack = buildNumberAiFactPack(projection);
    assert.ok(pack.request, JSON.stringify(projection));
    for (const body of [bodyFor(pack), bodyFor(pack, { again: true }), bodyFor(pack, { mode: "gemini" }), bodyFor(pack, { mode: "deep" })]) {
      assert.equal(parseNumberReadingRequest(body).ok, true, JSON.stringify(parseNumberReadingRequest(body)));
      assert.equal(isPublicNumberReadingBody(body), true);
    }
    const parsed = parseNumberReadingRequest(bodyFor(pack));
    assert.equal(parsed.request.subject, pack.subject, "the server derives the same subject as the client");
  }
});

test("an unfit projection yields no request (it is dropped, never repaired); the guest then has no AI path", () => {
  assert.equal(buildNumberAiFactPack({ root: 26, methods: [{ methodKey: "bad key!", computedValue: 1 }] }).request, null);
  assert.equal(buildNumberAiFactPack({ root: "x1", methods: [{ methodKey: "רגיל", computedValue: 1 }] }).request, null);
  assert.equal(buildNumberAiFactPack({ root: 2e12, methods: [{ methodKey: "רגיל", computedValue: 1 }] }).request, null);
});

test("client transport pins the closed contract: no facts text, fixed surface, no short or long variant", () => {
  const api = read("src/lib/supabaseApi2029.js");
  const fn = api.slice(api.indexOf("async function getNumberReading"), api.indexOf("export async function getAiAnalysis"));
  assert.match(fn, /contract: NUMBER_READING_CONTRACT/);
  assert.match(fn, /number_request: numberReading\?\.request/);
  assert.match(fn, /surface: NUMBER_READING_SURFACE/);
  assert.match(fn, /mode: numberReading\?\.mode/);
  assert.doesNotMatch(fn, /\blong\b|engine/);
  assert.doesNotMatch(fn, /\bfacts\b/);
  assert.match(api, /NUMBER_READING_SURFACE = 'number-page:ai-reading'/);
  assert.match(api, /NUMBER_READING_CONTRACT = 'number-ai-v1'/);
  assert.match(fn, /data\?\.reading_contract === NUMBER_READING_CONTRACT && data\?\.reading_kind === 'number'/, "an older server's generic answer is never shown as this reading");
  assert.match(read("src/lib/aiAnalysis.js"), /if \(numberReading\) return getAiAnalysis\(\{ kind: "number", again, surface, numberReading/);
});
