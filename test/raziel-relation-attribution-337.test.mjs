// Two expressions: engine values are compared before a relation is denied, and equal values are never
// presented as an approved relation. System definitions reach a Raziel prompt in the system voice.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildRazielGroundedSourceComposer } from "../src/lib/research/razielGroundedSourceComposer.js";
import {
  neutralizeOwnerAttribution,
  RAZIEL_NO_PERSONAL_ATTRIBUTION_RULE,
} from "../supabase/functions/_shared/razielAttribution.js";

const SEARCHED = {
  key: "crossings",
  status: "negative_result",
  negative_result: { searched: true, reason: "completed bounded search" },
  access_filtered: { count: 0, reasons: [] },
};
const FAILED = { key: "crossings", status: "failed", access_filtered: { count: 0, reasons: [] } };
const LABELS = { ragil: "רגיל", gadol: "גדול", misratar: "מסתתר", miluy: "מילוי", atbash: "אתבש" };

// The values below are inputs to the comparison, not calculations made here.
const projection = (values, capability = SEARCHED, findings = [], named = null) => ({
  model_input: {
    ...(named ? { calculation_expressions: [named] } : {}),
    findings,
    capabilities: [capability],
    output_bounds: { source_truncated: false, consumer_truncated: false },
    calculation_profile: Object.entries(values).map(([key, value]) => ({ method_key: key, method_label: LABELS[key], method_version: 1, value })),
  },
  human_view: { cards: [] },
  guards: { existing_result_bundle_is_authority: true },
});

const pair = (expression, related, first, second, { capability = SEARCHED, requestedMethod, findings, firstNamed = expression, secondNamed = related } = {}) => (
  buildRazielGroundedSourceComposer([{
    subject: { type: "expression", value: expression, relatedExpression: related, ...(requestedMethod ? { requestedMethod } : {}) },
    projection: projection(first, capability, findings, firstNamed),
    ...(second ? { relatedProjection: projection(second, SEARCHED, [], secondNamed) } : {}),
  }]).direct_answer
);

test("equal values are stated as arithmetic equality, separately from an approved relation", () => {
  const out = pair("משיח", "נחש", { ragil: 358, gadol: 358 }, { ragil: 358, gadol: 358 });
  assert.equal(out.kind, "exact_expression_relation_value_equality");
  assert.match(out.answer, /שוויון חשבוני מאומת במנוע: משיח = נחש = 358 בשיטת רגיל\./);
  assert.match(out.answer, /קשר משמעות מאושר .* לא נמצא/);
  assert.match(out.answer, /שוויון ערכים לבדו אינו קשר מאושר/);
  assert.doesNotMatch(out.answer, /גדול/, "without final letters גדול is not a second equality");
  assert.deepEqual(out.facts.map((fact) => fact.value), ["358", "358"]);
});

test("every shared method is compared, not only the regular one", () => {
  const final = pair("שומרים", "ירושלים", { ragil: 596, gadol: 1156 }, { ragil: 596, gadol: 1156 });
  assert.match(final.answer, /= 596 בשיטת רגיל; .*= 1156 בשיטת גדול/);

  const hiddenOnly = pair("אלף", "בית", { ragil: 11, misratar: 40 }, { ragil: 12, misratar: 40 });
  assert.equal(hiddenOnly.kind, "exact_expression_relation_value_equality");
  assert.match(hiddenOnly.answer, /אלף = בית = 40 בשיטת מסתתר/);
});

test("a value matching across methods against the regular value is named with both methods", () => {
  const out = pair("חכמה", "בינה", { ragil: 73, misratar: 67 }, { ragil: 67, atbash: 5 });
  assert.equal(out.kind, "exact_expression_relation_value_equality");
  assert.match(out.answer, /חכמה בשיטת מסתתר = 67, ובינה בשיטת רגיל = 67/);
});

test("a requested method limits the comparison to it", () => {
  const out = pair("משיח", "נחש", { ragil: 358, atbash: 1 }, { ragil: 358, atbash: 2 }, { requestedMethod: "אתבש" });
  assert.equal(out.kind, "exact_expression_relation_negative");
});

test("no equal value: both the values and the approved relation are reported as not found", () => {
  const out = pair("חכמה", "בינה", { ragil: 73 }, { ragil: 67 });
  assert.equal(out.kind, "exact_expression_relation_negative");
  assert.match(out.answer, /לא נמצא שוויון ערכים/);
  assert.match(out.answer, /אין בכך הוכחה שאין קשר במקורות אחרים/);
});

test("a missing profile is never reported as inequality", () => {
  const out = pair("משיח", "נחש", { ragil: 358 }, null);
  assert.equal(out.kind, "exact_expression_relation_unverified");
  assert.match(out.answer, /לא נבדק אם ערכיהם שווים/);
  assert.doesNotMatch(out.answer, /לא נמצא שוויון/);
});

test("an incomplete relation search is not a denial, and equality is still reported", () => {
  const equal = pair("משיח", "נחש", { ragil: 358 }, { ragil: 358 }, { capability: FAILED });
  assert.equal(equal.kind, "exact_expression_relation_value_equality");
  assert.match(equal.answer, /לא ידוע אם יש ביניהם קשר משמעות מאושר/);
  assert.equal(pair("חכמה", "בינה", { ragil: 73 }, { ragil: 67 }, { capability: FAILED }), null);
});

test("the second expression is a comparison input only, never a subject", () => {
  const out = buildRazielGroundedSourceComposer([{
    subject: { type: "expression", value: "משיח", relatedExpression: "נחש" },
    projection: projection({ ragil: 358 }),
    relatedProjection: projection({ ragil: 358 }),
  }]);
  assert.equal(JSON.parse(out.prompt).bundles.length, 1);
  assert.doesNotMatch(out.prompt, /relatedProjection/);
});

test("system definitions lose the personal attribution and keep their content", () => {
  const cases = [
    ["הגדרת צוריאל — צמח = 358 = משיח:", "הגדרת המערכת — צמח = 358 = משיח:"],
    ["פרשנות צוריאל — צומת 358", "פרשנות המערכת — צומת 358"],
    ["רמז (תורת צוריאל, מופרד מהעובדה): 50", "רמז (תורת המערכת, מופרד מהעובדה): 50"],
    ["כלל-הצגה (צוריאל): 358 הוא צומת", "כלל-הצגה: 358 הוא צומת"],
    ["אלופו של עולם (צוריאל 23.7.2026): חוק", "אלופו של עולם (23.7.2026): חוק"],
    ["נקבע ע\"י צוריאל, 17.7.2026.", "נקבע ע\"י המערכת, 17.7.2026."],
    ["ההגדרה הנעולה של צוריאל: חלוקת", "ההגדרה הנעולה של המערכת: חלוקת"],
    ["בקשת-שיטה חדשה מצוריאל: אטב\"ח", "בקשת-שיטה חדשה מהמערכת: אטב\"ח"],
    ["• צוריאל: איזון אדם", "• איזון אדם"],
    ["אם צוריאל עורך את הפוסט", "אם המנהל עורך את הפוסט"],
    ["HUMAN-GATE ZURIEL · 14.9.2026", "HUMAN-GATE · 14.9.2026"],
    ["הגדרות-צוריאל", "הגדרות-המערכת"],
  ];
  for (const [input, expected] of cases) assert.equal(neutralizeOwnerAttribution(input), expected, input);
});

test("the name as a word under study and other credits are untouched", () => {
  for (const kept of [
    "צוריאל = 337",
    "צוריאל: 337",
    "צוריאל: צ=90 ו=6",
    "הגימטריה של צוריאל היא 337",
    "צוריאל בשיטת רגיל = 337",
    "לפי הזוהר",
    "פרשנות רש\"י",
    "הגדרת החוקר יסכה",
  ]) assert.equal(neutralizeOwnerAttribution(kept), kept);
});

test("every Raziel injection point applies it", () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const site = read("supabase/functions/ai-analyze/index.ts");
  assert.match(site, /neutralizeOwnerAttribution\(rules\)/);
  assert.match(site, /neutralizeOwnerAttribution\(d\?\.content\)/);
  assert.match(site, /RAZIEL_NO_PERSONAL_ATTRIBUTION_RULE \+ "\\n"/);
  assert.doesNotMatch(site, /הגדרות-צוריאל/);
  assert.match(site, /relatedProjection: read\.relatedProjection/);
  assert.match(read("supabase/functions/wa-raziel/index.ts"), /neutralizeOwnerAttribution\(rules\)/);
  assert.match(read("supabase/functions/number-researcher/index.ts"), /neutralizeOwnerAttribution\(/);
  assert.match(RAZIEL_NO_PERSONAL_ATTRIBUTION_RULE, /קרדיט מקור/);
});
