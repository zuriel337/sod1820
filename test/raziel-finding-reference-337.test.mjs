import test from "node:test";
import assert from "node:assert/strict";
import { razielReferencedPosition, resolveRazielFindingReference } from "../src/lib/research/razielFindingReference2029.js";
import {
  createRazielNavigationTurnSucceededAction,
  prepareRazielSessionSubmission,
} from "../src/lib/research/razielSessionRequest2029.js";

const evidence = {
  calculations: [
    { expression: "שומרים", method: "רגיל", value: 596 },
    { expression: "ירושלים", method: "רגיל", value: 596 },
  ],
  findings: [],
};
const answer = (text, extra = {}) => ({ role: "raziel", text, evidenceSummary: evidence, ...extra });
const expanded = "הנה.\n\n🔎 מה רזיאל מצא\n• שומרים · רגיל = 596\n• ירושלים · רגיל = 596";
const numbered = "שני רמזים:\n1. ירושלים שווה 596.\n2. גם שומרים מגיע לאותו מספר.";
const compact = "יש כאן חיבור.\n\n🔎 רזיאל מצא 2 חיבורים מאחורי התשובה.";

const submit = (question, thread) => prepareRazielSessionSubmission({
  question,
  state: { thread },
  startedAt: "2027-01-02T00:00:00.000Z",
  createTurnId: () => "t-next",
});

test("ordinal follow-ups are recognised, ordinary questions are not", () => {
  for (const [q, n] of [["תעמיק בנקודה השנייה", 2], ["הממצא השלישי", 3], ["תרחיב על הרמז הראשון", 1],
    ["אפשר להעמיק בסעיף 2?", 2], ["מה עם הקשר ה-4", 4], ["תעמיק בשני", 2], ["ספר לי עוד על הממצא השני", 2]]) {
    assert.equal(razielReferencedPosition(q), n, q);
  }
  for (const q of ["מה זה שני", "תבדוק את 2", "תעמיק", "מה הקשר ל־358", "הבית השני", "תבדוק שני מספרים", "יום שני"]) {
    assert.equal(razielReferencedPosition(q), null, q);
  }
});

test("the item comes from the order the person sees, never from a new ranking", () => {
  assert.equal(resolveRazielFindingReference("תעמיק בממצא השני", [answer(expanded)]).label, "ירושלים");
  // A numbered answer is counted by its own lines, even when the evidence list is ordered differently.
  assert.equal(resolveRazielFindingReference("תעמיק בנקודה השנייה", [answer(numbered)]).label, "שומרים");
  const reversed = { calculations: [...evidence.calculations].reverse(), findings: [] };
  assert.equal(resolveRazielFindingReference("תעמיק בנקודה השנייה", [answer(numbered, { evidenceSummary: reversed })]).label, "שומרים");
});

test("no single item means a question back, with no old prose", () => {
  for (const text of [compact, "1. שומרים וגם ירושלים.\n2. עוד דבר."]) {
    const out = resolveRazielFindingReference("תעמיק בנקודה הראשונה", [answer(text)]);
    assert.equal(out.type, "finding_clarify", text);
    assert.match(out.message, /1\. שומרים = 596/u);
    assert.doesNotMatch(out.message, /עוד דבר|יש כאן חיבור/u);
  }
  assert.equal(resolveRazielFindingReference("הממצא הרביעי", [answer(expanded)]).type, "finding_clarify");
  assert.equal(resolveRazielFindingReference("הממצא השני", [{ role: "raziel", text: "בלי ממצאים" }]), null);
  // An answer without findings after a list: the earlier list is offered, no item is picked.
  assert.equal(resolveRazielFindingReference("הממצא השני", [answer(expanded), { role: "raziel", text: "לא קיבלתי נתונים" }]).type, "finding_clarify");
  assert.equal(resolveRazielFindingReference("הממצא השני", []), null);
});

test("after a question back, the ordinal counts the listed items", () => {
  const first = submit("תעמיק בנקודה השנייה", [answer(compact)]);
  assert.equal(first.request, null);
  assert.equal(first.navigation.type, "finding_clarify");
  const stored = createRazielNavigationTurnSucceededAction({
    state: { thread: [answer(compact)], currentTurn: first.turn }, navigation: first.navigation, completedAt: "2027-01-02T00:00:01.000Z",
  });
  const thread = stored.patch.thread;
  assert.equal(thread.at(-1).navigationAction, undefined);
  assert.equal(resolveRazielFindingReference("הממצא השני", thread).label, "ירושלים");
});

test("the resolved item is sent as one explicit subject for the server to check again", () => {
  const prepared = submit("תעמיק בנקודה השנייה", [answer(numbered)]);
  assert.equal(prepared.request.subject, "בדוק את שומרים בכל השיטות");
  assert.deepEqual(prepared.request.conversationResolution.identities.map((identity) => identity.label), ["שומרים"]);
  assert.equal(prepared.turn.question, "תעמיק בנקודה השנייה · שומרים");
  assert.doesNotMatch(JSON.stringify(prepared.request), /596|לאותו מספר/u);
});

test("a long source sentence is reached through its number", () => {
  const summary = { calculations: [], findings: [{ label: "טענת מקור ארוכה מאוד על דבר שנכתב בספר ישן", value: 358 }] };
  const out = resolveRazielFindingReference("הממצא הראשון", [{ role: "raziel", text: "x\n• טענה", evidenceSummary: summary }]);
  assert.equal(out.question, "מה זה 358");
});
