// Page-local presentation of a writer's public gematria discoveries (the catalogue's "gematria" family, read from the canonical
// writer_public_material_v1). Nothing is counted, re-dated or re-attributed here: rows keep their source time, and a group is only
// a visual bundle of the same number by the same writer so one batch never pushes the writer's other discoveries out of view.
import { writerGematriaDiscovery } from "../../lib/research/contributorPublicationCatalog.js";

export const WRITER_DISCOVERY_WINDOW = 10;

const time = (row) => { const parsed = Date.parse(row?.createdAt || ""); return Number.isFinite(parsed) ? parsed : null; };

// Newest first by source time; ties by id so the order is stable. This is also the full history order.
export function writerDiscoveryHistory2029(catalogueFamily) {
  const rows = (catalogueFamily?.rows || []).map(writerGematriaDiscovery).filter(Boolean);
  return [...new Map(rows.map((row) => [row.id, row])).values()].sort((a, b) => {
    const at = time(a), bt = time(b);
    if (at === null || bt === null) return at === bt ? a.id.localeCompare(b.id) : at === null ? 1 : -1;
    return bt - at || a.id.localeCompare(b.id);
  });
}

// The newest `window` discoveries, bundled by number. A group sits where its newest member sits; members keep newest-first order.
export function writerDiscoveryGroups2029(history, { window = WRITER_DISCOVERY_WINDOW } = {}) {
  const groups = new Map();
  for (const row of history.slice(0, window)) {
    const group = groups.get(row.value) || { value: row.value, latestAt: row.createdAt, members: [] };
    group.members.push(row);
    groups.set(row.value, group);
  }
  return [...groups.values()].map((group) => ({ ...group, count: group.members.length,
    // The full count for this number across the writer's whole public history, so "4 of 6" is honest when the window cuts a batch.
    total: history.filter((row) => row.value === group.value).length }));
}

export function writerDiscoveryView2029(catalogueFamily) {
  const history = writerDiscoveryHistory2029(catalogueFamily);
  return { history, groups: writerDiscoveryGroups2029(history), complete: catalogueFamily?.complete === true,
    availability: catalogueFamily?.availability || "unavailable" };
}
