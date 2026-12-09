// Design V2 §14.14 item 4 (ZURIEL, 3.12.2026; owner direction 9.12.2026): alignment follows the RENDERED width.
// Text of up to two actually rendered lines is centred; continuous text above two lines stays at the logical start.
// The decision is the rendered line count, never a word or character count. It runs in the shared Post display (no per-post markup,
// no stored text changes): it only sets data-sod-lines="center" on a displayed block, and one CSS rule centres it.
export const MAX_CENTERED_LINES = 2;
const BLOCKS = '[data-sod-role="short"],[data-sod-role="prose"],[data-sod-role="source"],[data-sod-role="verse"]';
const TITLES = '[data-sod-role="title"]';
const SKIP = "li,table,pre,svg,details,summary,[data-sod-skip],[data-post-voice='original'] *";
const HAS_OWN_LAYOUT = "img,video,iframe,figure,table,ul,ol,pre";

// Pure: how many lines a block renders (content height over its line height). A tolerance of .35 line absorbs inline-button height.
export function renderedLineCount(contentHeight, lineHeight) {
  if (!(contentHeight > 0) || !(lineHeight > 0)) return 0;
  return Math.max(1, Math.round((contentHeight / lineHeight) - 0.001));
}
export const shouldCentre = (lines, max = MAX_CENTERED_LINES) => lines >= 1 && lines <= max;

function contentHeightOf(el, cs) {
  const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
  const border = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
  return el.getBoundingClientRect().height - pad - border;
}

export function applyRenderedLineAlignment(root) {
  if (!root || typeof root.querySelectorAll !== "function") return 0;
  const blocks = [...root.querySelectorAll(BLOCKS)].filter(el => /^(P|DIV)$/.test(el.tagName) && !el.closest(SKIP) && !el.querySelector(HAS_OWN_LAYOUT));
  // Read first, write after: one layout pass for the whole Post.
  const decisions = blocks.map(el => {
    const cs = getComputedStyle(el);
    const lh = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) || 16) * 1.5;
    return [el, shouldCentre(renderedLineCount(contentHeightOf(el, cs), lh))];
  });
  // Headings are always centred (§14.14 item 4), whatever their rendered length.
  for (const el of root.querySelectorAll(TITLES)) if (!el.closest(SKIP) && el.getAttribute("data-sod-lines") !== "center") el.setAttribute("data-sod-lines", "center");
  let centred = 0;
  for (const [el, centre] of decisions) {
    if (centre) { if (el.getAttribute("data-sod-lines") !== "center") el.setAttribute("data-sod-lines", "center"); centred += 1; }
    else if (el.hasAttribute("data-sod-lines")) el.removeAttribute("data-sod-lines");
  }
  return centred;
}

// Re-runs when the width, the fonts or the content change. Returns a cleanup.
export function watchRenderedLineAlignment(root) {
  if (!root) return () => {};
  let frame = null, stopped = false;
  const run = () => { frame = null; if (!stopped) applyRenderedLineAlignment(root); };
  const schedule = () => { if (frame == null && !stopped) frame = requestAnimationFrame(run); };
  const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
  observer?.observe(root);
  document.fonts?.ready?.then(schedule);
  schedule();
  return () => { stopped = true; observer?.disconnect(); if (frame != null) cancelAnimationFrame(frame); };
}
