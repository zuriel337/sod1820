export const NUMBER_WORLD_ANCHOR = "number-world-public";
export const WORLD_NUMBER_ANCHOR = "world-number-material";
export const NUMBER_MATERIAL_LABELS = Object.freeze({
  people: "חוקרים", findings: "ממצאים", topics: "התכנסויות", media: "מדיה", sources: "מקורות",
});

const kindValid = (kind) => Object.hasOwn(NUMBER_MATERIAL_LABELS, kind);
const publicSlug = (slug) => /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,95}$/u.test(slug);

export function numberWorldScope(search) {
  const params = new URLSearchParams(search);
  const raw = params.get("number");
  if (!/^\d+$/.test(raw || "") || !Number.isSafeInteger(Number(raw))) return null;
  const kind = params.get("kind");
  const researcher = params.get("researcher") || "";
  if (!kindValid(kind) || (researcher && !publicSlug(researcher))) return null;
  return { value: Number(raw), kind, researcher };
}

export function numberWorldHref({ value, kind, researcher = "", returnTo, orbit }) {
  const params = new URLSearchParams({ view: "number-material", number: value, kind });
  if (researcher) params.set("researcher", researcher);
  if (returnTo) params.set("returnTo", returnTo);
  if (worldOrbitReturnHref(orbit)) params.set("orbit", orbit);
  return `/world?${params}#${WORLD_NUMBER_ANCHOR}`;
}

export function worldOrbitReturnHref(id) {
  return /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id || "")
    ? `/world?orbit=${id}#world-orbit-finding-${id}` : null;
}

export function numberWorldFocus(hash) {
  let decoded;
  try { decoded = decodeURIComponent(hash || ""); } catch { return null; }
  const match = /^#number-world-public(?:-([a-z]+))?(?:--(.+))?$/.exec(decoded);
  if (!match || (match[1] && !kindValid(match[1])) || (match[2] && !publicSlug(match[2]))) return null;
  return { kind: match[1] || "", researcher: match[2] || "" };
}

export function numberWorldReturnAnchor(kind = "", researcher = "") {
  return NUMBER_WORLD_ANCHOR + (kind ? "-" + kind : "") + (researcher ? "--" + encodeURIComponent(researcher) : "");
}

export function safeNumberWorldReturn(href, value) {
  if (typeof href !== "string" || !href.startsWith("/") || href.startsWith("//") || /[\\\u0000-\u0020]/.test(href)) return null;
  try {
    const url = new URL(href, "https://preview.invalid");
    return url.origin === "https://preview.invalid" && new RegExp(`^/(?:2029/)?number/${value}$`).test(url.pathname)
      && (numberWorldFocus(url.hash) || url.hash === "#number-deep-view") ? href : null;
  } catch { return null; }
}
