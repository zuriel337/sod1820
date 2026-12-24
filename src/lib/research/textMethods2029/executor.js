// The one door through which the rest of the product may ask the methods of the book: a capability of the existing research composer (researchComposerW2.js).
// It is a private candidate. No product surface requests it; nothing is registered, stored or shown by it. The laboratory of the Hall, and later Raziel,
// the journeys, the number page and the world, receive the same runs, the same check and the same envelope.
import { ACCESS_CLASS, CAPABILITY_STATUS, EVIDENCE_RELATION, SEMANTIC_CLASS } from "../researchResultBundle.js";
import { makeUniversalFinding } from "../universalFinding.js";
import { VERSION } from "./model.js";
import { SOURCE } from "./source.js";
import { CANON } from "./tanakh.js";
import { chained, first, offers, readTopic, together } from "./topic.js";
import { runTool, toolNamed } from "./tools.js";
import { chanceOf, standing, verify } from "./verify.js";
import { askedOf, cameOf } from "./words.js";
export const CAPABILITY = "text_methods", OWNER = "ahavat-torah:text-methods@candidate";
/** A run in the envelope the bundle carries: a candidate, a derivation of the text, with everything needed to repeat it. */
export function findingOfRun(run, stages = []) {
  const came = cameOf(run), asked = askedOf(run), place = run.answer?.places?.list?.[0] || run.answer?.from || run.answer?.place || run.args.passage, c = chanceOf(run);
  return makeUniversalFinding({
    kind: "observation", stage: "candidate", subject: { type: "text", key: `tanakh#${run.method}:${JSON.stringify(run.args)}`, label: `${asked}: ${came.head}`, lang: "he" },
    source: { engine: "textMethods2029", adapter: "methods-hall-lab", sourceRef: SOURCE, method: run.method, corpus: run.args.text, lang: "he" },
    identity: { sourceIdentity: `${run.method}@${VERSION}:${JSON.stringify(run.args)}`, occurrence: { inputs: JSON.stringify(run.args) } },
    verification: { engine_method_tested: run.method, engine_result: { value: came.head, control: c?.says || null }, verification_state: "not_tested" },
    evidence: { refs: place ? [Array.isArray(place) ? place[0] : place] : [], facts: [{ type: "trace", text: `${run.tool} ${JSON.stringify(run.args)} v${run.version}` }, ...stages.map(s => ({ type: "verification_stage", text: `${s.title}: ${s.state}. ${s.say}` }))], relation: EVIDENCE_RELATION.DERIVATION },
    access: { tier: null, reason: "private laboratory" },
  });
}
/** @param {(id: string) => Promise<object>} open the one loader of texts. `ask` may name the methods, the chain and the text; without it the subject decides. */
export const createTextMethodsExecutor = ({ open, ask = {}, check = true, tell = () => {} }) => async ({ plan, intake, signal } = {}) => {
  const raw = ask.topic ?? intake?.raw_input?.value ?? plan?.question ?? "", topic = readTopic(raw), base = { owner: OWNER, accessClass: ACCESS_CLASS.PUBLIC_SOURCE, semanticClass: SEMANTIC_CLASS.DERIVATION, sourceRefs: [SOURCE], versionRefs: [`methods@${VERSION}`, `tanakh@sha256:${CANON.sha256}`] };
  if (topic.kind === "none") return { ...base, status: CAPABILITY_STATUS.CONTEXT_REQUIRED, reason: "no word, passage or number in the subject", findings: [] };
  const chosen = ask.methods?.length ? ask.methods : first(topic), options = { topic, text: ask.text, rule: ask.rule, open, tell: r => { if (signal?.aborted) throw new DOMException("aborted", "AbortError"); tell("run", r); } };
  const { runs, chapter } = ask.lead ? await chained({ ...options, lead: ask.lead, then: chosen.filter(id => id !== ask.lead) }) : await together({ ...options, chosen }), stages = [];
  if (check) for (const r of runs) { if (signal?.aborted) break; tell("check", r); stages.push(await verify(r, { open, asked: runs.length, chosenPlace: r.step === "then" })); }
  const kept = runs.map((r, i) => ({ run: r, stages: stages[i] || [], standing: stages[i] ? standing(stages[i]) : null })), answered = kept.filter(k => k.run.answer), none = answered.length > 0 && answered.every(k => k.run.negative || k.standing === "usual");
  return { ...base, status: !answered.length ? CAPABILITY_STATUS.FAILED : none ? CAPABILITY_STATUS.NEGATIVE_RESULT : CAPABILITY_STATUS.EXECUTED, reason: !answered.length ? runs[0]?.error || "no method fits the subject" : none ? "every answer came out as often by chance" : null, ...(none && { negativeScope: `${ask.text || "התנ״ך"}, ${chosen.join(", ")}` }), findings: none ? [] : answered.filter(k => !k.run.negative && k.standing !== "broken").map(k => findingOfRun(k.run, k.stages)), trace: { topic, chosen, lead: ask.lead || null, chapter, runs: kept } };
};
/** What the page of a number may ask: where the number falls when the Torah is counted, and which words are written exactly so many times. Counts, not signs. */
export async function numberFacts(n, open, most = 12) {
  const falls = []; for (const unit of ["words", "verses"]) { const r = await runTool("at_position", { text: "התורה", unit, n }, open); if (r.answer?.place) falls.push(r); }
  const torah = await open("torah"), count = new Map(); for (const v of torah.verses) for (const w of v) count.set(w, (count.get(w) || 0) + 1); const words = [...count].filter(([w, k]) => k === n && w.length > 1).map(([w]) => w); return { number: n, falls, written: words.slice(0, most), more: Math.max(0, words.length - most), note: "מניינים מדויקים. למספר ולמילה אין קשר מעצם המניין." };
}
/** Raziel sees a tool the way he sees the others: its definition, and one function that runs it. It does not decide when he may use it. */
export const razielTool = name => { const t = toolNamed(name); return t && { name, title: t.title, description: t.description, input_schema: t.input_schema, run: (args, open) => runTool(name, args, open) }; };
export { offers, readTopic };
