import { NUMBER_MATERIAL_LABELS, worldOrbitReturnHref } from "./numberWorldMaterial2029.js";
import { worldExactSourceHref } from "./worldExactSource2029.js";
import { WORLD_LANDING_VIEW } from "./worldLandingNavigation.js";

const storageKey = "sod29.world.orbitReading";
const origin = "https://world.invalid";
const uuid = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
const materialAnchor = new RegExp(`^#world-number-material-(?:(?:channel_updates|gallery_images)-)?${uuid}$`, "i");

const postUnitAnchor = new RegExp(`^#world-post-unit-${uuid}$`, "i");

function worldUrl(href) {
  if (typeof href !== "string" || !href.startsWith("/world?") || /[\\\u0000-\u0020]/.test(href)) return null;
  try {
    const url = new URL(href, origin);
    return url.origin === origin && url.pathname === "/world" ? url : null;
  } catch { return null; }
}

function readingOrigin(href) {
  const url = worldUrl(href);
  const orbit = url?.searchParams.get("orbit");
  const fallback = worldOrbitReturnHref(orbit);
  if (!fallback) return null;
  const anchor = fallback.slice(fallback.indexOf("#"));
  const material = url.searchParams.get("material");
  if (url.hash !== anchor && !materialAnchor.test(url.hash) && !(material === "posts" && postUnitAnchor.test(url.hash))) return null;
  const params = new URLSearchParams({ orbit });
  if (material === "related" || material === "posts" || Object.hasOwn(NUMBER_MATERIAL_LABELS, material)) params.set("material", material);
  if (url.searchParams.get("view") === WORLD_LANDING_VIEW.REALITY_MAP) {
    params.set("view", WORLD_LANDING_VIEW.REALITY_MAP);
    const selected = url.searchParams.get("selected");
    if (/^[a-z0-9-]{1,100}$/i.test(selected || "")) params.set("selected", selected);
  }
  return { orbit, returnTo: `/world?${params}${url.hash}` };
}

export function worldOrbitFindingPoint(href, returnTo) {
  const from = readingOrigin(returnTo);
  const finding = worldUrl(href)?.searchParams.get("finding");
  return from && worldOrbitReturnHref(finding) ? { ...from, finding } : null;
}

export function worldOrbitSourcePoint(sourceRef, returnTo, offset = 0) {
  const from = readingOrigin(returnTo);
  if (!from || !worldExactSourceHref(sourceRef)) return null;
  return { ...from, sourceRef, offset: Number.isFinite(offset) ? Math.min(100000, Math.max(0, Math.round(offset))) : 0 };
}

// A single public reader locator is kept in this browser. Reader content and
// credentials are never stored, and the readers still check access on reopen.
export function readWorldOrbitReading() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return saved?.sourceRef
      ? worldOrbitSourcePoint(saved.sourceRef, saved.returnTo, saved.offset)
      : worldOrbitFindingPoint(`/world?${new URLSearchParams({ finding: saved?.finding || "" })}`, saved?.returnTo);
  } catch { return null; }
}

export function saveWorldOrbitReading(point) {
  try { localStorage.setItem(storageKey, JSON.stringify(point)); } catch { /* storage is optional */ }
}

export function worldOrbitReadingLink(point) {
  if (!point) return null;
  if (point.sourceRef) {
    const url = worldUrl(worldExactSourceHref(point.sourceRef));
    url.searchParams.set("returnTo", point.returnTo);
    return { href: url.pathname + url.search + url.hash, state: { worldOrbitReadingOffset: point.offset } };
  }
  const params = new URLSearchParams({ finding: point.finding, returnTo: point.returnTo });
  return { href: `/world?${params}#finding-${point.finding}` };
}
