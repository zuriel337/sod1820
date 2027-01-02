// Review b47086df / b640c436: the shared context call is a service-role read. Nothing in it without a permission for the reader may
// reach a model, on any route that asks for it. Synthetic markers in every field it returns, with a positive control per route.
import test from "node:test";
import assert from "node:assert/strict";
import { runAiAnalyze } from "./helpers/ai-analyze-handler.mjs";
import { readerContext, numberContextFacts } from "../supabase/functions/_shared/numberReading.js";

const BLOCKED = ["MARK_ENGRAVED", "MARK_CONTRIBUTOR", "MARK_UNDECLARED_NOTE", "MARK_QA", "MARK_POST", "MARK_MATCH", "MARK_PERSONAL", "MARK_COLLECTIVE", "MARK_SUGGESTION"];
const CONTEXT = {
  rules: "", context_version: { rules_hash: "x" },
  canonical: {
    engraved_facts: [{ statement: "MARK_ENGRAVED 5555", contributor: "MARK_CONTRIBUTOR" }],
    definitions: [{ content: "MARK_UNDECLARED_NOTE 5555" }],
    qa: [{ q: "MARK_QA", a: "MARK_QA" }], posts: [{ title: "MARK_POST", slug: "d" }], matches: [{ phrase: "MARK_MATCH", value: 5555 }],
    graph: [{ type: "convergence", label: "MARK_PUBLIC_NODE" }],
  },
  personal: { bio: "MARK_PERSONAL" }, collective: [{ value: 5555, sample: ["MARK_COLLECTIVE"] }], suggestions: ["MARK_SUGGESTION"],
};
const NOTES = [
  { content: "MARK_DECLARED_NOTE", context: "value:5555" },
  { content: "MARK_UNDECLARED_NOTE 5555", context: "בקשת שיטה" },
];
// A graph label reaches a reader only when a guest can read that node, so the fixture answers that read for the public one.
const notesRoute = ({ url }) => url.pathname === "/rest/v1/researcher_definitions" ? new Response(JSON.stringify(NOTES), { status: 200 })
  : url.pathname === "/rest/v1/nodes" ? new Response(JSON.stringify([{ type: "convergence", label: "MARK_PUBLIC_NODE" }]), { status: 200 }) : null;
const sent = (run) => JSON.stringify(run.models) + JSON.stringify(run.calls.filter((c) => c.url.includes("api.anthropic.com") || c.url.includes("generativelanguage")).map((c) => c.payload));
const noneBlocked = (text) => { for (const mark of BLOCKED) assert.ok(!text.includes(mark), `${mark} reached the model`); };

test("the reader's copy of the shared context holds only rules, services, counts and graph labels", () => {
  const out = readerContext(CONTEXT);
  assert.deepEqual(Object.keys(out).sort(), ["canonical", "context_version", "rules"]);
  assert.deepEqual(Object.keys(out.canonical).sort(), ["capabilities", "convergences", "graph"]);
  assert.equal(readerContext(null), null);
});

test("a number reading never takes a research statement, even when one is handed to it", () => {
  // The reading keeps Hebrew graph labels only, so the positive control is a Hebrew one.
  const out = numberContextFacts({ canonical: { ...CONTEXT.canonical, graph: [{ type: "convergence", label: "צומת ציבורי" }] } }, 5555, null);
  assert.ok(!out.includes("MARK_ENGRAVED"));
  assert.match(out, /צומת ציבורי/);
});

for (const question of ["מה משמעות האור והגילוי", "מה משמעות 5555"]) {
  test(`Raziel sends no unpermitted context to a model: ${question}`, async () => {
    const run = await runAiAnalyze({ answer: null, allowed: true, metatron: CONTEXT, extraRoute: notesRoute,
      body: { subject: question } });
    const text = sent(run);
    assert.ok(run.models.length > 0, "a model was asked");
    noneBlocked(text);
    assert.match(text, /MARK_PUBLIC_NODE/, "positive control: the permitted context still arrives");
    assert.equal(text.includes("MARK_DECLARED_NOTE"), question.includes("5555"), "a note arrives only for the number it declares and that was asked");
  });
}

for (const subject of ["אור וגילוי", "5555 אור"]) {
  test(`the general analysis sends no unpermitted context to a model: ${subject}`, async () => {
    const run = await runAiAnalyze({ answer: null, allowed: true, metatron: CONTEXT, extraRoute: notesRoute, genericProviderText: "תשובה",
      body: { persona: "", kind: "analysis", subject, facts: "אור = 207" } });
    const text = sent(run);
    assert.ok(run.models.length > 0 || run.calls.some((c) => c.url.includes("api.anthropic.com")), "a model was asked");
    noneBlocked(text);
    assert.match(text, /MARK_PUBLIC_NODE/, "positive control");
    assert.ok(!text.includes("MARK_DECLARED_NOTE"), "the general analysis reads no notes at all");
  });
}
