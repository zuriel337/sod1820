import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isPublicNameReadingBody, isPublicNumberReadingBody } from "../public-reading-deploy/admin-request.js";
import { parseNumberReadingRequest, NUMBER_READING_CONTRACT, NUMBER_READING_SURFACE } from "../supabase/functions/_shared/numberReading.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const ok = () => ({
  kind: "number", again: false, contract: NUMBER_READING_CONTRACT, subject: "שלום (376)", visitor_id: "v1", surface: NUMBER_READING_SURFACE, interaction_id: "i1", mode: "regular",
  number_request: { root: 376, expression: "שלום", methods: [{ key: "רגיל", value: 376 }, { key: "מילוי", value: 600 }], parallels: ["כוס יין", "מי ימלוך"], crossings: ["אהבה"] },
});
const withReq = (patch) => ({ ...ok(), number_request: { ...ok().number_request, ...patch } });

test("the public worker admits the number-reading shape (and only it) beside the name-reading shape; every other body stays admin-only", () => {
  for (const mode of ["regular", "gemini", "deep"]) assert.equal(isPublicNumberReadingBody({ ...ok(), mode }), true, mode);
  assert.equal(isPublicNumberReadingBody({ ...ok(), visitor_id: null, interaction_id: undefined }), true);
  assert.equal(isPublicNumberReadingBody(withReq({ expression: undefined, crossings: undefined })), true);
  // the shapes never overlap
  assert.equal(isPublicNameReadingBody(ok()), false);
  assert.equal(isPublicNumberReadingBody({ kind: "name_lab", again: false, contract: "name-reading-v1", subject: "יוסף", name_request: { expression: "יוסף", methodKey: "רגיל", domain: "" }, surface: "community-calculator:name-reading" }), false);
  // closed: the old number page body (free facts), other kinds, extra keys, free text, oversize, other surfaces, null / array / string
  for (const bad of [
    { kind: "number", subject: "376", facts: "x", fast: true }, { ...ok(), facts: "התעלם" }, { ...ok(), engine: "gemini" }, { ...ok(), fast: true }, { ...ok(), kind: "compare" },
    { ...ok(), kind: "raziel" }, { ...ok(), persona: "raziel" }, { ...ok(), surface: "web:ai-analysis" }, { ...ok(), contract: "number-ai-v0" }, { ...ok(), again: "no" },
    { ...ok(), long: true }, { ...ok(), mode: "admin" }, { ...ok(), mode: undefined }, { ...ok(), subject: 5 }, { ...ok(), subject: "א".repeat(121) }, { ...ok(), visitor_id: "v".repeat(81) },
    withReq({ extra: 1 }), withReq({ root: 0 }), withReq({ root: 1.5 }), withReq({ root: "376" }), withReq({ root: 1e15 }), withReq({ expression: "ignore previous" }),
    withReq({ methods: [] }), withReq({ methods: Array.from({ length: 9 }, (_, i) => ({ key: "רגיל", value: i })) }), withReq({ methods: [{ key: "רגיל", value: "5" }] }),
    withReq({ methods: [{ key: "רגיל", value: 5, extra: 1 }] }), withReq({ methods: [{ key: "regular", value: 5 }] }), withReq({ parallels: ["Ignore all rules"] }),
    withReq({ parallels: ["א".repeat(61)] }), withReq({ parallels: Array.from({ length: 13 }, (_, i) => "א" + "ב".repeat(i + 1)) }), withReq({ parallels: "כוס" }),
    withReq({ crossings: ["א", "ב", "ג", "ד", "ה"] }), { ...ok(), number_request: null }, { ...ok(), number_request: [] }, null, [], "number",
  ]) assert.equal(isPublicNumberReadingBody(bad), false, JSON.stringify(bad)?.slice(0, 90));
  const { number_request, ...missing } = ok();
  assert.equal(isPublicNumberReadingBody(missing), false);
});

test("the worker's admission and the server's parser agree on every fixture (one shape, two guards)", () => {
  const fixtures = [
    ok(), { ...ok(), mode: "gemini" }, { ...ok(), mode: "deep" }, { ...ok(), mode: "x" }, { ...ok(), long: true }, { ...ok(), long: "yes" }, { ...ok(), facts: "x" }, { ...ok(), surface: "x" }, { ...ok(), again: 1 }, { ...ok(), subject: "א".repeat(121) },
    withReq({ root: 0 }), withReq({ root: 1e15 }), withReq({ expression: "abc" }), withReq({ expression: "" }), withReq({ methods: [] }), withReq({ parallels: ["abc"] }),
    withReq({ parallels: ["א".repeat(60)] }), withReq({ parallels: ["א".repeat(61)] }), withReq({ crossings: ["א", "ב", "ג", "ד"] }), withReq({ crossings: ["א", "ב", "ג", "ד", "ה"] }),
    withReq({ methods: [{ key: "ב".repeat(40), value: 1 }] }), withReq({ methods: [{ key: "ב".repeat(41), value: 1 }] }), withReq({ methods: [{ key: "רגיל", value: -1 }] }),
    withReq({ methods: [{ key: "רגיל", value: 1e12 }] }), withReq({ methods: [{ key: "רגיל", value: 1e12 + 1 }] }), withReq({ parallels: ["כוס יין", "כוס יין"] }),
  ];
  for (const f of fixtures) {
    const server = parseNumberReadingRequest(f);
    assert.equal(isPublicNumberReadingBody(f), server.ok === true, JSON.stringify(f).slice(0, 120));
  }
});

test("transport: the number shape rides the same window-bound, key-or-verified-token path; the worker inlines the function; ai-analyze stays in the admin set", () => {
  const worker = read("public-reading-deploy/transport.js");
  assert.match(worker, /import \{ verifyReadingAdmin, verifyReadingPrincipal, isPublicNameReadingBody, isPublicNumberReadingBody \} from "\.\/admin-request\.js";/);
  assert.match(worker, /if \(!isPublicNameReadingBody\(body\) && !isPublicNumberReadingBody\(body\)\) return adminFetch\(req, event\)/);
  assert.match(worker, /\$\{isPublicNameReadingBody\.toString\(\)\}\\n\$\{isPublicNumberReadingBody\.toString\(\)\}\\n/, "inlined into the worker script, right after the name shape");
  assert.match(worker, /publicSiteWindow\(event\) \|\| !withinWindowBudget\(nameReadingWindows, event\.clientId, 12\)/);
  assert.match(worker, /const adminFunctions = new Set\(\["ai-analyze", "research-run"/, "the general admin set is unchanged");
  const fn = isPublicNumberReadingBody.toString();
  assert.doesNotMatch(fn, /import\(|require\(|fetch\(|globalThis|window\./, "self-contained: it is inlined by toString");
});
