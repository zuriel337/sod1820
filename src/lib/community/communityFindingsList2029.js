// Findings by number — the community's view of the shared list (337, 24.12.2026). PREVIEW data: a frozen, read-only photograph of the rows
// that the PROPOSED reader research_findings_list_v1 would return (see supabase/proposed/research-findings-list-337-20261224). Nothing here counts, writes or connects.
// Three things stay separate on every finding: the research state (approved or not yet), the permission to show it (public, source open),
// and real privacy (private and person-only rows are never listed). A place in the one tree is a mark, never a condition.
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
export const treeHref = n => `/number/${Number(n)}`;

// The finding is the claim; a message may state it in several wordings. The face shows one card per source message and keeps the other
// wordings behind a click. The count of findings is NOT changed by this: it is the reader's, one per claim identity.
export function cards(items) {
  const bySource = new Map();
  for (const f of items) {
    const key = `${f.k}:${f.sid}`;
    if (!bySource.has(key)) bySource.set(key, []);
    bySource.get(key).push(f);
  }
  return [...bySource.values()].map(group => {
    const lead = [...group].sort((a, b) => (b.r - a.r) || (b.c - a.c) || (b.tr ? 1 : 0) - (a.tr ? 1 : 0))[0];
    return Object.freeze({ lead, more: group.filter(g => g !== lead), group });
  });
}
export function findingsFor(number, { count = PAGE_SIZE } = {}) {
  const all = snapshot.numbers[String(Number(number))] || [];
  const shown = all.slice(0, count);
  return Object.freeze({ number: Number(number), total: all.length, shown, cards: cards(shown), rest: Math.max(0, all.length - shown.length), hasMore: all.length > count });
}
