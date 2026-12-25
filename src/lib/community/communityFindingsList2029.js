// Findings by number — the community's view of the shared list (337, 24.12.2026). PREVIEW data: a frozen, read-only photograph of the rows
// that the PROPOSED reader research_findings_list_v1 would return (see supabase/proposed/research-findings-list-337-20261224). Nothing here counts, writes or connects.
// Three things stay separate on every finding: the research state (approved or not yet), the permission to show it (public, source open),
// and real privacy (private and person-only rows are never listed). A place in the one tree is a mark, never a condition.
import { numberWorldHref } from "../research/numberWorldMaterial2029.js";
import { findingKey } from "./communityFindingIdentity2029.js";
import snapshot from "./communityFindingsListSnapshot2029.json" with { type: "json" };

export const FINDINGS_NUMBERS = Object.freeze(Object.keys(snapshot.numbers).map(Number).sort((a, b) => b - a));
export const PAGE_SIZE = 12;
export const PROVENANCE = Object.freeze({ ...snapshot.provenance });

const CHANNELS = Object.freeze({
  "torat-haremez": "תורת הרמז",
  "gilui-yomi": "הגילוי היומי",
  "or-geula": "אור הגאולה",
  "sfot-vheker": "ספות וחקר",
});
const SITE_CHANNELS = new Set(["or-geula"]);
export const isFindingsNumber = n => FINDINGS_NUMBERS.includes(Number(n));

export function sourceOfFinding(f) {
  if (f.k === "w") return { label: "מילון הגימטריה", site: false };
  if (f.k === "x") return { label: "צופן בספרייה", site: false };
  return { label: CHANNELS[f.ch] || "קבוצה", site: SITE_CHANNELS.has(f.ch) };
}
// The one quiet word of state a visitor reads. "Not approved yet" is a research state, not a privacy state.
export const researchLabel = f => (f.r ? "אושר במחקר" : "גילוי ציבורי, טרם אושר");
// The four research states of a finding (package 20A terms, accepted by ZURIEL 24.12.2026): approved · partially approved · pending · no decision recorded.
// The public face stays clean: one quiet word, and none at all when no decision was ever recorded. The counts and every evidence's own state live in the research details.
export const STATE_LABEL = Object.freeze({ approved: "אושר", partial: "אושר חלקית", pending: "ממתין", none: "ללא החלטה רשומה" });
export const cardLabel = c => (c.state === "none" ? "" : STATE_LABEL[c.state]);
export const evidenceLabel = e => STATE_LABEL[e.status];
// The finding's place in the one tree is the world's own number material (findings), not the number page.
export const treeHref = n => numberWorldHref({ value: Number(n), kind: "findings" });

// One card = the evidences that share the canonical claim identity (fn_research_claim_uid) and the calculation method, at this number.
// Every source, researcher and credit is kept. The approval of one evidence is never carried to another: each evidence keeps its own state.
export function cards(items) {
  const byKey = new Map();
  for (const f of items) {
    const key = findingKey(f);
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(f);
  }
  return [...byKey.values()].map(group => {
    const lead = [...group].sort((a, b) => (b.r - a.r) || (b.c - a.c) || (b.tr ? 1 : 0) - (a.tr ? 1 : 0))[0];
    const names = [...new Map(group.filter(g => g.n).map(g => [g.s || g.n, { name: g.n, slug: g.s || null }])).values()];
    const sources = [...new Map(group.map(g => { const o = sourceOfFinding(g); return [o.label, o]; })).values()];
    const wordings = [...new Set(group.map(g => g.t))];
    // An evidence is "decidable" when it goes through a research decision (a research object, a phrase, an approved contribution). A cipher, or a contribution nobody put to a decision,
    // is shown as evidence and never changes the state of the finding (package 20A). The snapshot cannot tell a contribution that was never put to a decision from a pending one: see README 20.
    const evidences = group.map(g => {
      const decidable = g.k !== "x", approved = decidable && Boolean(g.r);
      return { sid: g.sid, d: g.d, text: g.t, source: sourceOfFinding(g).label, who: g.n || null, approved, decidable, status: approved ? "approved" : decidable ? "pending" : "none", verified: Boolean(g.c), tree: Boolean(g.tr), method: g.m || null };
    });
    const decidable = evidences.filter(e => e.decidable).length, n = evidences.filter(e => e.approved).length;
    const state = decidable === 0 ? "none" : n === 0 ? "pending" : n === decidable ? "approved" : "partial";
    return Object.freeze({ lead, group, names, sources, wordings, more: wordings.filter(w => w !== lead.t), image: group.find(g => g.i)?.i || null, tree: group.some(g => g.tr), state, approvedCount: n, decidableCount: decidable, evidences, verified: group.every(g => g.c) });
  });
}
export function findingsFor(number, { count = PAGE_SIZE } = {}) {
  const all = cards(snapshot.numbers[String(Number(number))] || []);
  const shown = all.slice(0, count);
  return Object.freeze({ number: Number(number), total: all.length, cards: shown, rest: Math.max(0, all.length - shown.length), hasMore: all.length > count, capped: (snapshot.numbers[String(Number(number))] || []).length >= PROVENANCE.limit });
}
