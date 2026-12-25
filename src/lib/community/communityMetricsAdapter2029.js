// Royal Community — the seam to the shared research metrics of package 20A (337, 24.12.2026). View-model only: it reads nothing, stores nothing, counts nothing.
// The community components take ONE prop, `metrics`: either null ("keep what is shown today") or the view this file builds from the output of
// findingsModel() in package 20A's researchMetrics2029.js. So when 20A is approved and applied, connecting is one change at one place (useMetrics in
// RoyalTourMetrics2029.jsx) and no component is redrawn.
//   null  → the visitor sees nothing in its place; the manager sees "לא זמין עדיין". Never a zero, never an estimate.
// Rules kept here, from the 20A contract: five stages are counted separately and never added; "approved + awaiting + noReview" are the total, so the
// difference is never computed on a screen; sources may add up to more than the findings and are never summed; a person's counts come only from the
// `researchers` field of the same answer; "frozen" and "sample" are never drawn as live.
import { STAGE_IDS } from "./communityGateway2029.js";

const whole = n => Number.isSafeInteger(n) && n >= 0;
const CAPTION = Object.freeze({ intake: "נקלטו", calc: "החישוב אומת", research: "אושרו מחקרית", tree: "שולבו בעץ", promo: "פורסמו" });

/** model: the object findingsModel(await readFindings()) returns (scope "all"), or null. `mode`: "live" (a real answer) or "sample" (structure only, manager preview). */
export function metricsView(model, { mode = "live" } = {}) {
  if (!model || model.scope !== "all" || !whole(model.findings)) return null;
  const stages = Array.isArray(model.stages) ? model.stages : [];
  if (stages.length !== STAGE_IDS.length || !STAGE_IDS.every((id, i) => stages[i]?.id === id && whole(stages[i].count))) return null;
  if (!whole(model.awaiting) || !whole(model.noReview) || !model.added || !["day", "week", "month"].every(k => whole(model.added[k]))) return null;
  const byStage = Object.fromEntries(stages.map(s => [s.id, s.count]));
  if (byStage.research + model.awaiting + model.noReview !== model.findings) return null; // the contract's own identity; a screen never repairs it
  const people = new Map((Array.isArray(model.researchers) ? model.researchers : []).filter(r => r?.slug && whole(r.findings) && whole(r.approved) && whole(r.published))
    .map(r => [r.slug, Object.freeze({ findings: r.findings, approved: r.approved, published: r.published })]));
  return Object.freeze({
    mode: mode === "sample" ? "sample" : "live", at: model.at || null, findings: model.findings, added: Object.freeze({ ...model.added }),
    stages: Object.freeze(stages.map(s => Object.freeze({ id: s.id, label: CAPTION[s.id], count: s.count }))),
    awaiting: model.awaiting, noReview: model.noReview,
    sources: Object.freeze((Array.isArray(model.sources) ? model.sources : []).filter(s => s?.label && whole(s.count)).map(s => Object.freeze({ key: s.key, label: s.label, count: s.count }))),
    people,
  });
}

/** What one researcher holds, from the same answer; null when the answer does not carry that person (then the page shows what it showed before). */
export const heldBy = (view, slug) => (view?.people?.get(slug) || null);

/** The five stage rows for the manager: a count, or null with the reason. Never a zero in place of a missing answer. */
export function stageRows(view) {
  return STAGE_IDS.map(id => ({ id, label: CAPTION[id], count: view ? view.stages.find(s => s.id === id).count : null }));
}
export const isSample = view => view?.mode === "sample";
