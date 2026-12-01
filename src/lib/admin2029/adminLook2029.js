// ADMIN_CENTER_DESIGN_337 (ZURIEL 1.12.2026): two genuinely different design alternatives for the administration centre ONLY, for the owner's
// choice. One design system: the same Royal family (royal2029.css), the same canonical --s29-* roles, the same data, readers and gates.
//   "hall"  = א׳ · היכל המלכות — ceremonial: halls with medallions, coins, ornaments, an oracle presence for Raziel.
//   "live"  = ב׳ · לוח הפיקוד החי — modern: a bento board, family colour inside the numbers, pulse and trend, a Raziel companion dock.
// Review switch (branch only, until ZURIEL decides): ?look=a | ?look=b on /admin, remembered in this browser. Not a product setting.
export const ADMIN_LOOKS = Object.freeze(["hall", "live"]);
export const ADMIN_LOOK_KEY = "sod2029:admin-look";
export const ADMIN_LOOK_DEFAULT = "hall";
const ALIASES = Object.freeze({ a: "hall", "א": "hall", hall: "hall", b: "live", "ב": "live", live: "live" });

export const normalizeAdminLook = value => ALIASES[String(value || "").trim().toLowerCase()] || null;

export function adminLook({ search = typeof location === "undefined" ? "" : location.search, store = null } = {}) {
  let storage = store;
  try { storage = storage || (typeof localStorage === "undefined" ? null : localStorage); } catch { storage = null; }
  const fromQuery = normalizeAdminLook(new URLSearchParams(search || "").get("look"));
  if (fromQuery) { try { storage?.setItem(ADMIN_LOOK_KEY, fromQuery); } catch { /* blocked storage: the query still applies */ } return fromQuery; }
  try { return normalizeAdminLook(storage?.getItem(ADMIN_LOOK_KEY)) || ADMIN_LOOK_DEFAULT; } catch { return ADMIN_LOOK_DEFAULT; }
}
