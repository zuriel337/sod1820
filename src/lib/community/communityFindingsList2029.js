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
// state of a card: each evidence keeps its own approval; the card says "approved" only when every evidence is. The count (1 of 2) lives in the research details, not on the face.
export const cardLabel = c => (c.state === "approved" ? "אושר במחקר" : c.state === "partial" ? "אושר חלקית" : "גילוי ציבורי, טרם אושר");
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
    const evidences = group.map(g => ({ sid: g.sid, d: g.d, text: g.t, source: sourceOfFinding(g).label, who: g.n || null, approved: Boolean(g.r), verified: Boolean(g.c), tree: Boolean(g.tr), method: g.m || null }));
    const n = evidences.filter(e => e.approved).length;
    const state = n === 0 ? "open" : n === evidences.length ? "approved" : "partial";
    return Object.freeze({ lead, group, names, sources, wordings, more: wordings.filter(w => w !== lead.t), image: group.find(g => g.i)?.i || null, tree: group.some(g => g.tr), state, approvedCount: n, evidences, verified: group.every(g => g.c) });
  });
}
export function findingsFor(number, { count = PAGE_SIZE } = {}) {
  const all = cards(snapshot.numbers[String(Number(number))] || []);
  const shown = all.slice(0, count);
  return Object.freeze({ number: Number(number), total: all.length, cards: shown, rest: Math.max(0, all.length - shown.length), hasMore: all.length > count, capped: (snapshot.numbers[String(Number(number))] || []).length >= PROVENANCE.limit });
}
