// The rows of the saved strip: pinned first, then the newest saved, one row for one identity. Pure projection, no store.
import { entityIdentity } from "./researchSyncState.js";
import { sameItem } from "./itemIdentity2029.js";

const samePage = (href, here) => { const cut = value => { try { return decodeURIComponent(String(value || "").split("#")[0]); } catch { return String(value || "").split("#")[0]; } }; return Boolean(href) && cut(href) === cut(here); };

export function recentKept(research, { limit = 4, currentHref = "" } = {}) {
  const pinned = Array.isArray(research?.pinned) ? research.pinned : [], saved = Array.isArray(research?.saved) ? research.saved : [];
  const rows = [];
  const add = (entity, isPinned) => {
    let id = entityIdentity(entity);
    if (!id || entity.type === "raziel_session" || rows.some(row => sameItem(row.entity, entity))) return;
    if (rows.some(row => row.id === id)) id += entity.metadata?.method;   // one expression, two methods: two rows, two keys
    const value = Number(entity.metadata?.value ?? (entity.type === "number" ? entity.ref : NaN));
    const title = String(entity.title || entity.metadata?.expression || entity.ref || "").trim();
    rows.push({ id, entity, pinned: isPinned, title: title || "פריט שמור", current: samePage(entity.link, currentHref),
      value: Number.isSafeInteger(value) && value > 0 && title !== String(value) ? value : null });
  };
  const newest = list => [...list].sort((a, b) => Number(b?.addedAt || 0) - Number(a?.addedAt || 0));
  for (const entity of newest(pinned)) add(entity, true);
  for (const entity of newest(saved)) add(entity, false);
  return { rows: rows.slice(0, limit), total: rows.length };
}

// "בחשבון" is said only on the server's receipt; "ממתין" only when something really waits. A page that has not read the account yet claims neither.
export function keptPlace({ guest, syncStatus, syncPending }) {
  if (guest) return "במכשיר הזה בלבד";
  return syncStatus === "synced" && !(syncPending > 0) ? "שמור בחשבון" : ["auth_loading", "loading"].includes(syncStatus) ? "קורא מהחשבון…" : syncPending > 0 ? "ממתין לאישור החשבון" : "";
}

// "Nothing saved" is said only when it is known: on a guest's device, or after the account itself answered. Until then the line says what is happening.
export function emptyKept({ guest, syncStatus, emptyText }) {
  if (guest || syncStatus === "synced") return emptyText;
  return ["error", "conflict", "local_error", "local_recovery_required"].includes(syncStatus)
    ? "לא הצלחנו לקרוא את השמורים מהחשבון כרגע. הם לא נמחקו." : "קורא את השמורים מהחשבון…";
}
