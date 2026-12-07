// Reads the RENDERED Post (the reading source, after the proven units and any preview unit were placed) and returns its outline (postOutline2029.js).
// It only READS the structure and gives a heading / unit the id it lacks (an attribute on the rendered node, never a change of text or of the stored Post).
import { useEffect, useState } from "react";
import { buildPostOutline, OUTLINE_MAX_LEVEL1 } from "./postOutline2029.js";

const FIXED = Object.freeze([["post-connections", "חיבורים"], ["post-sources", "מקורות"]]);
const DATED_UPDATE = /^(?:[🗓️\s]*)(?:עדכון|עודכן|עודכנה|עדכונים)\s*(?:קודם|אחרון)?[\s·:–—-]*\d{1,2}[./-]\d{1,2}(?:[./-]\d{2,4})?(?!\d)/u;

export function scanPostOutline(root) {
  if (!root || !root.ownerDocument) return [];
  const doc = root.ownerDocument;
  const entries = [];
  const additions = [];
  const firstPrayer = root.querySelector("[data-prayer-text]");
  const prayerTarget = firstPrayer?.id ? firstPrayer : firstPrayer?.previousElementSibling;
  let n = 0;
  const ensure = (node, base) => {
    if (!node.id) { let id = base; while (doc.getElementById(id)) id += "-x"; node.id = id; node.style.scrollMarginTop = "96px"; }
    return node.id;
  };
  const nodes = root.querySelectorAll("h2, h3, [data-sod-update-stack], [data-sod-unit], figure[id], [data-prayer-text][id]");
  for (const node of nodes) {
    if (node.id && !node.closest("details, aside, nav, footer, table, [hidden], [aria-hidden='true']")) {
      if (node === prayerTarget && (node === firstPrayer || node.matches("h2,h3"))) {
        additions.push({ id: node.id, kind: node.parentElement?.closest("[data-sod-unit]") ? "h3" : "unit-top", text: "נוסח התפילה" });
      } else if (node.matches("figure") && !node.closest("[data-sod-unit], blockquote")) {
        const caption = node.querySelector(":scope > figcaption")?.textContent?.trim();
        if (caption && caption.length >= 4 && caption.length <= 100 && !/^תמונה(?:\s*\d+)?$/.test(caption)) {
          additions.push({ id: node.id, kind: "unit-top", text: caption });
        }
      } else if (node.matches("h3") && !node.closest("[data-sod-unit], [data-sod-update-stack], blockquote") && DATED_UPDATE.test(node.textContent.trim())) {
        additions.push({ id: node.id, kind: "unit-top", text: node.textContent });
      }
    }
    if (node.matches("[data-sod-update-stack]")) { entries.push({ kind: "updates", id: ensure(node, "post-updates"), text: "מה התחדש", label: node.hasAttribute("data-reading-timeline") ? "יחידות הפוסט" : null }); continue; }
    if (node.matches("[data-sod-unit]")) {
      const title = node.querySelector("h2, h3, [data-sod-role='title']")?.textContent || node.getAttribute("aria-label") || "";
      entries.push({ kind: node.closest("[data-sod-update-stack]") ? "unit" : "unit-top", id: ensure(node, `post-unit-${++n}`), text: title });
      continue;
    }
    if (!node.matches("h2,h3") || node.closest("[data-sod-unit], [data-sod-update-stack], aside, nav, footer, details, blockquote, table")) continue;
    entries.push({ kind: node.tagName.toLowerCase(), id: ensure(node, `post-sec-${++n}`), text: node.textContent });
  }
  const fixed = FIXED.filter(([id]) => doc.getElementById(id)).map(([id, label]) => ({ id, label }));
  const original = buildPostOutline({ entries, fixed });
  if (!additions.length) return original;
  const present = new Set(original.map(item => item.id));
  const fixedIds = new Set(fixed.map(item => item.id));
  const sections = original.filter(item => item.level === 1 && !fixedIds.has(item.id)).length;
  const extra = additions.filter(item => !present.has(item.id)).slice(0, OUTLINE_MAX_LEVEL1 - sections);
  if (!extra.length) return original;
  const order = new Map(Array.from(nodes, (node, index) => [node.id, index]));
  const byId = new Map(entries.map(entry => [entry.id, entry]));
  for (const item of extra) byId.set(item.id, item);
  const expanded = buildPostOutline({ entries: [...byId.values()].sort((a, b) => order.get(a.id) - order.get(b.id)), fixed });
  // A promoted date, caption or prayer must leave every existing destination reachable.
  const stillPresent = new Set(expanded.map(item => item.id));
  return original.every(item => stillPresent.has(item.id)) ? expanded : original;
}

// the outline of the Post in `rootRef` and the item the reader is at (the one closest to the reading line); re-read when the Post changes and a few
// times while its units and media settle
export function usePostOutline2029(rootRef, key) {
  const [outline, setOutline] = useState([]);
  const [activeId, setActiveId] = useState(null);
  useEffect(() => {
    let alive = true;
    let signature = "";
    const run = () => {
      const root = rootRef.current;
      if (!alive || !root) return;
      const next = scanPostOutline(root);
      const sig = JSON.stringify(next.map((i) => [i.id, i.label, i.level, i.parentId]));
      if (sig !== signature) { signature = sig; setOutline(next); }
    };
    const timers = [0, 600, 1800, 4000].map((ms) => window.setTimeout(run, ms));
    document.addEventListener("sod29:preview-unit-rebuilt", run);
    return () => { alive = false; timers.forEach((t) => window.clearTimeout(t)); document.removeEventListener("sod29:preview-unit-rebuilt", run); };
  }, [rootRef, key]);
  useEffect(() => {
    setActiveId((current) => (outline.some((i) => i.id === current) ? current : outline[0]?.id || null));
    if (!outline.length || typeof IntersectionObserver === "undefined") return undefined;
    const targets = outline.map((item) => ({ item, node: document.getElementById(item.targetId || item.id) })).filter((row) => row.node);
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top))[0];
      const match = visible && targets.find((row) => row.node === visible.target);
      if (match) setActiveId(match.item.id);
    }, { rootMargin: "-18% 0px -66% 0px", threshold: [0, 0.01, 1] });
    targets.forEach((row) => observer.observe(row.node));
    return () => observer.disconnect();
  }, [outline]);
  return { outline, activeId };
}
