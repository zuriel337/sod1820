// Finds the control of a functional identity on the open screen, and names it by what it says there today.
import { TARGETS } from "./identities.js";

export const shownOnScreen = node => node.getClientRects().length > 0 && !node.closest(".g29-companion, .g29-pill, .g29-light, .g29-lab");

export function findTarget(target, { doc = document, shown = shownOnScreen } = {}) {
  if (!target) return null;
  for (const selector of [`[data-action-id="${target.id}"]`, ...target.marks]) {
    let nodes;
    try { nodes = doc.querySelectorAll(selector); } catch { continue; } // an engine without :has simply moves on
    for (const node of nodes) if (shown(node)) return node;
  }
  return null;
}

// The live words of a control (short ones only), then its spoken name, then the registry's name. A «בבנייה» badge beside
// the word is the control's state, not its name (renderCopy says the state).
export function labelOf(node, target) {
  const visible = (node?.textContent || "").replace(/\s*בבנייה\s*/g, " ").replace(/\s+/g, " ").replace(/\s*\d+$/, "").trim();
  if (visible && visible.length <= 24) return visible;
  const spoken = node?.getAttribute?.("aria-label")?.split(" · ")[0].trim();
  return spoken || target?.shown || target?.name || "";
}

// «{id}» in a lesson text becomes the control's name; a closed capability is always said to be closed.
export function renderCopy(text, { labels = {}, closed = new Set(), targets = TARGETS } = {}) {
  return String(text).replace(/\{([a-z0-9.]+)\}/g, (_, id) => {
    const target = targets[id];
    const name = labels[id] || target?.shown || target?.name || "";
    return `״${name}״${closed.has(id) || target?.closed ? " (בבנייה)" : ""}`;
  });
}

export const placeholdersOf = text => [...String(text).matchAll(/\{([a-z0-9.]+)\}/g)].map(m => m[1]);
