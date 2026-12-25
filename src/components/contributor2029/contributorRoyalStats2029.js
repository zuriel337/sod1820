// The numbers at the head of a writer page (337, 24.12.2026): only counts the page already holds and knows to be complete. A count that is not fully known is left out
// (never zero, never estimated). The mix of the material is the same counts as proportions; it invents nothing and ranks nobody.
import { selectContributorItems } from "./publicContributor2029Model.js";

export const MIX = Object.freeze([["findings", "ממצאים", "findings"], ["writings", "כתבים ומאמרים", "writings"], ["sources", "מקורות ועדכונים", "sources"], ["topics", "התכנסויות ונושאים", "topics"]]);

export function royalStats(view) {
  if (!view || view.opening) return { tiles: [], mix: [], total: 0 };
  const known = !view.partial && !view.deferred;
  const counts = known ? MIX.map(([key, label]) => ({ key, label, count: selectContributorItems(view, key, "newest").rows.length })) : [];
  const history = view.discoveries?.availability === "ok" ? view.discoveries.history : null;
  const tiles = [];
  // Only a complete read is a total: a history that is still a window (more exist) is never drawn as the writer's count.
  if (history?.length && view.discoveries.complete === true) tiles.push({ key: "gematria", label: history.length === 1 ? "גימטריה" : "גימטריות", value: history.length, more: false });
  for (const row of counts) if (row.count > 0) tiles.push({ key: row.key, label: row.label, value: row.count, more: false });
  const media = known ? selectContributorItems(view, "media", "newest").rows.length : 0;
  if (media > 0) tiles.push({ key: "media", label: "מדיה וגלריות", value: media, more: false });
  const mix = counts.filter(row => row.count > 0), total = mix.reduce((sum, row) => sum + row.count, 0);
  return { tiles, mix, total };
}
