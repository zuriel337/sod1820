// Royal Community stream — exact return between the classic chat and the royal stream (337, 24.12.2026). Pure over a storage handed in (sessionStorage in the page).
// Before a switch the leaving view saves where it was (its own address with every filter, the scroll and the message row in sight); the view it returns to restores it.
// Only a same-site community address is ever kept or followed, nothing personal is stored, and a saved place expires after six hours.
const KEY = view => "sod1820:t6:return:" + view;
export const RETURN_MAX_AGE = 6 * 3600 * 1000;
export const VIEWS = Object.freeze(["classic", "stream"]);

// «/community?…» only; the view parameter and the return marker are never part of what is kept.
export function communityHrefOf(pathname, search) {
  if (pathname !== "/community") return null;
  const p = new URLSearchParams(search);
  p.delete("ret");
  if (p.get("view") === "classic") p.delete("view");
  const q = p.toString();
  return "/community" + (q ? "?" + q : "");
}
export function saveReturn(storage, view, data, now = Date.now()) {
  if (!VIEWS.includes(view) || !data) return false;
  const href = typeof data.href === "string" && /^\/community(?:\?[^#\s]*)?$/.test(data.href) ? data.href : null;
  if (!href) return false;
  const anchor = data.anchor && typeof data.anchor.id === "string" && /^[\w-]{1,200}$/.test(data.anchor.id) && Number.isFinite(data.anchor.top) ? { id: data.anchor.id, top: Math.round(data.anchor.top) } : null;
  try { if (!storage) return false; storage.setItem(KEY(view), JSON.stringify({ href, y: Math.max(0, Math.round(Number(data.y) || 0)), anchor, at: now })); return true; } catch { return false; }
}
export function readReturn(storage, view, now = Date.now()) {
  try {
    const v = JSON.parse(storage.getItem(KEY(view)));
    if (!v || !Number.isFinite(v.at) || now - v.at > RETURN_MAX_AGE || now < v.at) return null;
    return /^\/community(?:\?[^#\s]*)?$/.test(v.href) ? v : null;
  } catch { return null; }
}
// Where the switch link of a view leads: the other view as it was left, or its plain address.
export function targetHref(storage, to, now = Date.now()) {
  const saved = readReturn(storage, to, now);
  const base = saved ? saved.href : to === "stream" ? "/community?view=stream" : "/community";
  const sep = base.includes("?") ? "&" : "?";
  return base + sep + "ret=1";
}
// The tab's own storage (a position only, gone with the tab); null where it does not exist or is refused.
export function returnStore() { try { return typeof window !== "undefined" ? window.sessionStorage : null; } catch { return null; } }
