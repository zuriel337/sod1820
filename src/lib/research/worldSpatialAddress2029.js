export const spatialOperationAnchor = (slug, index) => `#spatial-${slug}-operation-${index}`;
const KEY = "spatialResearch";
const PATH = "spatialPath";
const MODE = "spatialMode";
const PARTS = "spatialParts";
const CUBE_KEYS = ["cube", "face", "door", "dir"];

export function readSpatialAddress(location, slug, count) {
  const params = new URLSearchParams(location.search);
  const anchor = `#spatial-${slug}`;
  const open = params.get(KEY) === slug
    && (location.hash === anchor || location.hash.startsWith(anchor + "-operation"));
  if (!open) return null;
  const path = Number(params.get(PATH));
  return { path: Number.isSafeInteger(path) && path >= 0 && path < count ? path : 0,
    threeDimensional: params.get(MODE) === "3d", exploded: params.get(PARTS) === "split" };
}

export function updateSpatialAddress(location, slug, change = {}) {
  const params = new URLSearchParams(location.search);
  if (change.close || params.get(KEY) !== slug) {
    [KEY, PATH, MODE, PARTS, ...CUBE_KEYS].forEach((key) => params.delete(key));
  }
  if (!change.close) {
    params.set(KEY, slug);
    if (change.path != null) params.set(PATH, String(change.path));
    if (change.threeDimensional === true) params.set(MODE, "3d");
    if (change.threeDimensional === false) params.delete(MODE);
    if (change.exploded === true) params.set(PARTS, "split");
    if (change.exploded === false) params.delete(PARTS);
  }
  const query = params.toString();
  return `${location.pathname}${query ? "?" + query : ""}${change.hash || `#spatial-${slug}`}`;
}

export const discoveryModels = ["keter-esrimon-620", "yesharim-cube-3060"];

export function localSpatialPreview(hostname) {
  return import.meta.env?.DEV === true && ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
}

// Keep research filters, source locators and the selected operation on both surfaces.
export function spatialSurfaceHref(location, slug, world = false) {
  const params = new URLSearchParams(location.search);
  if (world) {
    params.set("view", "explore");
    params.set("kind", "spatial");
  }
  const same = slug && readSpatialAddress(location, slug, Infinity);
  return updateSpatialAddress({
    pathname: world ? "/world" : "/spatial-gematria", search: params.toString(),
  }, slug, { close: !slug, hash: same ? location.hash : !slug ? "#world-spatial-research" : undefined });
}
