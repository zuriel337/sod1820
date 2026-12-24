// A result of a method, in the two shapes the product already has: stations of a journey and a finding for the world. Both are made by the product's own functions.
import { makeUniversalFinding } from "../../../src/lib/research/universalFinding.js";
import { normalizeResearchPathStep } from "../../../src/lib/research/researchContext.js";
import { VERSION, fmt } from "./model.js";
export const uniq = list => [...new Set(list)];
// Stations through the product's own normaliser: the page of the book, the places in the text, and the number when there is one.
export function stationsOf({ method, run, text }) {
  const places = uniq(run.places).slice(0, 3), raw = [
    { entity_type: "source", entity_ref: `book:hebrewbooks:5635#p${method.sheet}`, label_key: `אהבת תורה, עמ׳ ${method.sheet}`, href: "/book/ahavat-torah", reason: method.did, lens: method.id },
    ...places.map((v, i) => ({ entity_type: "verse", entity_ref: text.at(v), label_key: text.at(v), href: null, reason: i ? "עוד מקום של אותה תוצאה." : run.say, locator: text.at(v) })),
    ...(run.number ? [{ entity_type: "number", entity_ref: String(run.number), label_key: fmt(run.number), href: `/2029/number/${run.number}`, reason: "המספר שיצא מן השיטה." }] : []),
  ];
  return raw.map((step, i) => normalizeResearchPathStep({ ...step, step_index: i })).filter(Boolean);
}
export const findingOf = ({ method, run, text, scope, line }) => makeUniversalFinding({
  kind: "observation", stage: "candidate", subject: { type: "source", key: `book:hebrewbooks:5635#method:${method.id}`, label: run.say, lang: "he" },
  source: { engine: "book-procedure", adapter: "methods-study", sourceRef: `book:hebrewbooks:5635#p${method.sheet}`, method: method.id, corpus: text.title, lang: "he" },
  identity: { sourceIdentity: `${method.id}@${VERSION}`, occurrence: { text: text.title, scope: scope.title, inputs: run.note } },
  verification: { engine_method_tested: method.id, engine_result: { value: run.n ?? run.big, control: run.check }, verification_state: "not_tested" }, evidence: { refs: uniq(run.places).slice(0, 5).map(v => text.at(v)), facts: [{ type: "trace", text: line }] }, access: { tier: null, reason: "preview" },
});
// The same envelope for a result of the palace or of the findings list, which has its words and its address but no open run.
export const candidateFinding = ({ title, say, go, place, method }) => makeUniversalFinding({
  kind: "observation", stage: "candidate", subject: { type: "source", key: `book:hebrewbooks:5635#method:${method?.id || "count"}`, label: title, lang: "he" },
  source: { engine: "book-procedure", adapter: "methods-study", sourceRef: `book:hebrewbooks:5635#p${method?.sheet || ""}`, method: method?.id || "count", corpus: "תנ״ך", lang: "he" },
  identity: { sourceIdentity: `${method?.id || "count"}@${VERSION}`, occurrence: { inputs: go || "" } }, verification: { engine_method_tested: method?.id || null, engine_result: { value: say }, verification_state: "not_tested" },
  evidence: { refs: place ? [place] : [], facts: [{ type: "trace", text: say }] }, access: { tier: null, reason: "preview" },
});
