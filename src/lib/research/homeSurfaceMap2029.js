// The Home map for the canonical context panel ("כאן" / the left panel), built from the sections the Home actually renders (ZURIEL 4.12.2026).
// There is no section list to maintain: a section that appears on the Home (default or living layout) appears here, one that disappears leaves.
// Pure functions only (DOM in, plain data out); the hook that publishes the result lives in useHomeSurfaceMap2029.js.

export const HOME_MAP_ROOT = '[data-experience-capability="home-composition"]';
export const HOME_MAP_LABEL = "בתוך הבית";
export const HOME_MAP_MAX = 24;

const clean = (value) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 80);

let counter = 0;
const assigned = new WeakMap();

/** A stable id for one section element; the element's own id when it has one. */
export function homeSectionId(element) {
  if (element.id) return element.id;
  if (!assigned.has(element)) assigned.set(element, `home-sec-${++counter}`);
  const id = assigned.get(element);
  element.id = id;
  return id;
}

function sectionLabel(element) {
  const own = clean(element.getAttribute("aria-label"));
  if (own) return own;
  const labelled = element.getAttribute("aria-labelledby");
  if (labelled) { const node = element.ownerDocument.getElementById(labelled); if (node) return clean(node.textContent); }
  return clean(element.querySelector("h1,h2")?.textContent);
}

/**
 * The sections of the Home, in page order: every visible, labelled top-level `section` under the root.
 * Hidden reserves (aria-hidden, `hidden`, zero height) and nested sections (parts of a section already listed) are skipped.
 * `measure` is injectable so the rule can be tested without a layout engine.
 */
export function discoverHomeSections(root, { measure = (element) => element.getBoundingClientRect().height, minHeight = 40 } = {}) {
  if (!root?.querySelectorAll) return [];
  const rows = [];
  for (const element of root.querySelectorAll("section")) {
    if (element.hidden || element.getAttribute("aria-hidden") === "true") continue;
    const parent = element.parentElement?.closest("section");
    if (parent && root.contains(parent)) continue;
    const label = sectionLabel(element);
    if (!label || !(measure(element) >= minHeight)) continue;
    rows.push({ id: homeSectionId(element), label, targetId: element.id });
    if (rows.length >= HOME_MAP_MAX) break;
  }
  return rows;
}

/** The active section: the last one whose top has passed the reading line; the first one before any has. */
export function activeHomeSectionId(rows, topOf, line) {
  let active = rows[0]?.id || null;
  for (const row of rows) { const top = topOf(row); if (Number.isFinite(top) && top <= line) active = row.id; }
  return active;
}

export const homeMapSignature = (rows) => rows.map((row) => `${row.id}:${row.label}`).join("|");

/** The context a Home map publishes (the same shapes the Topic page publishes; nothing new for the frame to learn). */
export function homeMapContext({ rows, activeId, href }) {
  const active = rows.find((row) => row.id === activeId) || rows[0] || null;
  return {
    subject: { id: "home", type: "home", label: "דף הבית", href: "/" },
    selection: null,
    lens: "home",
    dimensions: {
      surfaceContextHref: href,
      surfaceSections: rows,
      activeSectionId: active?.id || null,
      surfaceMapLabel: HOME_MAP_LABEL,
      bottomTrail: [{ id: "home", label: "בית" }, ...(active ? [{ id: "section", label: active.label, active: true }] : [])],
      surfaceFocus: { id: "home", type: "home", sectionLabel: active?.label || "דף הבית", label: "דף הבית", primary: "דף הבית", locator: active ? `#${active.targetId}` : undefined },
      readingFocus: null,
      surfaceFindings: [],
      homeMap: true,
    },
  };
}
