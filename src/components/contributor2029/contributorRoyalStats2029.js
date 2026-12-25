// The numbers at the head of a writer page (337, 24.12.2026): only counts the page already holds and knows to be complete. A count that is not fully known is left out
// (never zero, never estimated). The mix of the material is the same counts as proportions; it invents nothing and ranks nobody.
import { selectContributorItems } from "./publicContributor2029Model.js";

// Each item is counted in one part of the mix only: a gematria or a cipher is its own kind of material, not one more finding or source.
const PARTS = Object.freeze([
  ["findings", "ממצאים", (item) => item.type === "findings" && !["gematria", "ciphers"].includes(item.kind)],
  ["gematria", "גימטריות", (item) => item.kind === "gematria"],
  ["writings", "כתבים ומאמרים", (item) => item.type === "writings"],
  ["sources", "הודעות ומקורות", (item) => item.type === "sources" && item.kind !== "ciphers"],
  ["ciphers", "צפנים", (item) => item.kind === "ciphers"],
  ["topics", "טופיקים", (item) => item.type === "topics"],
]);


export function royalStats(view) {
  if (!view || view.opening) return { tiles: [], mix: [], total: 0 };
  const known = !view.partial && !view.deferred;
  const items = view.items || [];
  const counts = known ? PARTS.map(([key, label, test]) => ({ key, label, count: items.filter(test).length })) : [];
  // The page opens with the findings placed in the tree. Until the full public list has been counted, the number says exactly that.
  const findings = counts.find((row) => row.key === "findings");
  if (findings && view.findingsScope === "tree") {
    if (view.findings?.total != null) findings.count = view.findings.total + items.filter((item) => PARTS[0][2](item) && item.kind !== "finding").length;
    else findings.label = "ממצאים בעץ";
  }
  const history = view.discoveries?.availability === "ok" ? view.discoveries.history : null;
  const tiles = [];
  // Only a complete read is a total: a history that is still a window (more exist) is never drawn as the writer's count.
  if (history?.length && view.discoveries.complete === true) tiles.push({ key: "gematria", label: history.length === 1 ? "גימטריה" : "גימטריות", value: history.length, more: false });
  for (const row of counts) if (row.key !== "gematria" && row.count > 0) tiles.push({ key: row.key, label: row.label, value: row.count, more: false });
  const media = known ? selectContributorItems(view, "media", "newest").rows.length : 0;
  if (media > 0) tiles.push({ key: "media", label: "תמונות וסרטונים", value: media, more: false });
  const reality = known ? items.filter((item) => item.reality === true).length : 0;
  if (reality > 0) tiles.push({ key: "reality", label: reality === 1 ? "תיעוד מציאות" : "תיעודי מציאות", value: reality, more: false });
  const mix = counts.filter(row => row.count > 0), total = mix.reduce((sum, row) => sum + row.count, 0);
  return { tiles, mix, total };
}
