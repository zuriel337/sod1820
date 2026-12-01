// PERSONAL_AREA_ROYAL_LOOK_337 (ZURIEL 1.12.2026): two visual alternatives for the Personal Area ONLY, for an owner's choice.
// Not a second design system: both are the same Royal components (royal2029.css) and the same canonical palette roles (--s29-* via
// SystemFrame2029, resolved per preset Night / Day / Parchment). The look only chooses which existing roles carry the area:
//   "warm"     = א׳ · royal brown and rich gold (Crown gold + warm accent over the warm surfaces)
//   "sapphire" = ב׳ · royal sapphire blue and rich gold (brand sapphire + Crown gold)
// The attribute is data-pa29-look on the two existing roots (.pa29 panel, .wp-layout pages); the CSS lives in personalArea2029.css.
//
// Choosing for review (branch only, until ZURIEL decides): ?look=a | ?look=b on any personal-area address, remembered in this browser.
// After the decision one look stays and the switch is removed; nothing here is a stored product setting.
export const PERSONAL_LOOKS = Object.freeze(["warm", "sapphire"]);
export const PERSONAL_LOOK_KEY = "sod2029:personal-look";
export const PERSONAL_LOOK_DEFAULT = "warm";
const ALIASES = Object.freeze({ a: "warm", "א": "warm", warm: "warm", b: "sapphire", "ב": "sapphire", sapphire: "sapphire" });

export function normalizePersonalLook(value) {
  return ALIASES[String(value || "").trim().toLowerCase()] || null;
}

export function personalLook({ search = typeof location === "undefined" ? "" : location.search, store = null } = {}) {
  let storage = store;
  try { storage = storage || (typeof localStorage === "undefined" ? null : localStorage); } catch { storage = null; }
  const fromQuery = normalizePersonalLook(new URLSearchParams(search || "").get("look"));
  if (fromQuery) {
    try { storage?.setItem(PERSONAL_LOOK_KEY, fromQuery); } catch { /* storage blocked: the query still applies */ }
    return fromQuery;
  }
  try { return normalizePersonalLook(storage?.getItem(PERSONAL_LOOK_KEY)) || PERSONAL_LOOK_DEFAULT; } catch { return PERSONAL_LOOK_DEFAULT; }
}
