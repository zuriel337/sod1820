// Per history entry, per tab (28.11.2026, world finding -> number page -> Back): a page that remounts on Back has to come back as the reader left it.
// The browser gives each history entry a stable key (react-router keeps it in history.state), so a small flag set can be remembered in sessionStorage:
// "this entry was left in-app" (so the page does not re-run its first-arrival scroll over the reader's restored place) and "this panel was open".
// Nothing here is data; it is the reader's place, ephemeral, and every access is guarded (private windows, blocked storage).
const PREFIX = "sod29:entry:";

export function historyEntryKey(win = globalThis.window) {
  try {
    const state = win?.history?.state;
    return String(state?.key || state?.idx || win?.location?.href || "");
  } catch { return ""; }
}

function slot(entry, name) { return `${PREFIX}${entry}:${name}`; }

export function rememberForEntry(name, value = true, entry = historyEntryKey()) {
  if (!entry) return;
  try { value ? win().sessionStorage.setItem(slot(entry, name), "1") : win().sessionStorage.removeItem(slot(entry, name)); } catch { /* storage unavailable */ }
}

export function recallForEntry(name, entry = historyEntryKey()) {
  if (!entry) return false;
  try { return win().sessionStorage.getItem(slot(entry, name)) === "1"; } catch { return false; }
}

export function rememberNumberForEntry(name, value, entry = historyEntryKey()) {
  if (!entry || !Number.isFinite(value)) return;
  try { win().sessionStorage.setItem(slot(entry, name), String(Math.round(value))); } catch { /* storage unavailable */ }
}

export function recallNumberForEntry(name, entry = historyEntryKey()) {
  if (!entry) return null;
  try { const raw = win().sessionStorage.getItem(slot(entry, name)); const value = Number(raw); return raw !== null && Number.isFinite(value) && value >= 0 ? value : null; } catch { return null; }
}

// The component the reader was looking at, and where on the screen it was: the pressed control's nearest element with an id (the story intro, a source
// card), else the first element with an id on screen. Restoring by it keeps the reader's view when a row appears above it after Back (the "back to"
// row of the page intro) and at scroll 0, where an absolute scroll position has nothing to compensate with.
export function readAnchor(target = null, w = globalThis.window) {
  try {
    const doc = w.document;
    const small = (el) => Boolean(el?.id && el.getBoundingClientRect().height > 0
      && (el.hasAttribute("data-world-return-anchor") || el.getBoundingClientRect().height <= 2.5 * w.innerHeight));
    // A panel and the backdrop behind it do not scroll with the page, so they say nothing about the reader's place in it (a press inside the number window).
    const floats = (node) => { for (let n = node; n && n !== doc.body; n = n.parentElement) if (w.getComputedStyle?.(n).position === "fixed") return true; return false; };
    let el = null;
    if (!floats(target)) for (let node = target; node && node !== doc.body && !el; node = node.parentElement) if (small(node)) el = node;   // nearest component, not the page frame
    if (!el) {
      let best = Infinity;
      for (const candidate of doc.querySelectorAll("[id]")) {
        if (!small(candidate)) continue;
        const r = candidate.getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= w.innerHeight) continue;   // what is not on screen cannot say where the reader was
        const d = r.top < 0 ? 100000 - r.top : r.top;   // the first one on screen, else the last above it
        if (d < best && !floats(candidate)) { best = d; el = candidate; }
      }
    }
    if (!el) return null;
    // the pressed control itself, found again by its place inside the component (child indexes), so a row that grows elsewhere in the component does not move it
    const path = [];
    let ok = Boolean(target) && el.contains(target) && target !== el;
    for (let node = target; ok && node !== el; node = node.parentElement) {
      const index = Array.prototype.indexOf.call(node.parentElement.children, node);
      if (index < 0 || path.length >= 14) ok = false; else path.unshift(index);
    }
    const base = el.getBoundingClientRect().top;
    if (!ok || !path.length) return { id: el.id, path: [], offset: base, base };
    return { id: el.id, path, control: target.getAttribute("data-world-return-control") || target.getAttribute("href"),
      offset: target.getBoundingClientRect().top, base };
  } catch { return null; }
}

// Holds the reader's place while a block above it arrives late: the browser's scroll anchoring would keep whatever it chose under the finger
// (the content that was below the missing block), so it is turned off for the window; the place is set again every frame (by the anchor component
// when it is there, else by the absolute position) until nothing has needed a correction for `quiet` ms once `settled()` says the late block is
// there, and any touch, wheel, key or pointer ends it at once. Returns the stop function.
export function holdPlace(top, { win: w = globalThis.window, ms = 20000, settled = () => true, anchor = null, quiet = 1200 } = {}) {
  if (!w || (!Number.isFinite(top) && !anchor)) return () => {};
  const root = w.document.documentElement;
  const events = ["wheel", "touchstart", "pointerdown", "keydown"];
  const priorOverflowAnchor = root.style.overflowAnchor;
  const startedAt = w.performance.now();
  let frame = 0, stopped = false, lastCorrection = startedAt;
  let mutations, resize;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    w.cancelAnimationFrame(frame);
    mutations?.disconnect();
    resize?.disconnect();
    root.style.overflowAnchor = priorOverflowAnchor;
    for (const event of events) w.removeEventListener(event, stop);
  };
  const target = () => {
    const el = anchor ? w.document.getElementById(anchor.id) : null;
    if (el && el.getBoundingClientRect().height > 0) {
      let node = el;
      if (anchor.control) {
        node = Array.from(el.querySelectorAll("[data-world-return-control], a[href]")).find((child) =>
          (child.getAttribute("data-world-return-control") || child.getAttribute("href")) === anchor.control);
      } else {
        for (const index of anchor.path || []) node = node?.children?.[index];
      }
      const aligned = node?.getBoundingClientRect().height > 0 ? node : el;
      const offset = aligned === el ? anchor.base : anchor.offset;
      return Math.max(0, Math.round(aligned.getBoundingClientRect().top + w.scrollY - offset));
    }
    return anchor && !Number.isFinite(top) ? null : top;
  };
  const align = () => {
    if (stopped) return;
    const want = target();
    const max = Math.max(0, root.scrollHeight - w.innerHeight);
    if (Number.isFinite(want) && max >= want && Math.abs(w.scrollY - want) > 1) {
      w.scrollTo({ top: want, left: 0, behavior: "instant" });
      lastCorrection = w.performance.now();
    }
  };
  const step = () => {
    const now = w.performance.now();
    if (stopped || now - startedAt >= ms) { stop(); return; }
    align();
    if (settled() && !w.document.querySelector("[data-world-return-pending]") && now - lastCorrection >= quiet) { stop(); return; }
    frame = w.requestAnimationFrame(step);
  };
  root.style.overflowAnchor = "none";
  for (const event of events) w.addEventListener(event, stop, { passive: true });
  if (w.MutationObserver) {
    mutations = new w.MutationObserver(align);
    mutations.observe(w.document.body || root, { childList: true, subtree: true, attributes: true,
      attributeFilter: ["open", "hidden", "data-world-return-pending"] });
  }
  if (w.ResizeObserver && w.document.body) {
    resize = new w.ResizeObserver(align);
    resize.observe(w.document.body);
  }
  align();
  frame = w.requestAnimationFrame(step);
  return stop;
}

// In-memory, per page load: this entry was opened by coming back to it. Read by owners that otherwise run a first-arrival jump (an anchor, a card to the top).
const returned = new Set();
export function markReturnedEntry(entry, value) { if (!entry) return; value ? returned.add(entry) : returned.delete(entry); }
export function wasReturnedEntry(entry = historyEntryKey()) { return Boolean(entry) && returned.has(entry); }

// Entries left in-app during this document's life, with the place the reader was at and the component they were looking at (survives a dev double-run;
// sessionStorage serves a reload or a Back that crosses documents).
const departed = new Map();
export function departEntry(entry, top, anchor = null) {
  if (!entry) return;
  departed.set(entry, { top, anchor });
  rememberForEntry("left-entry", true, entry);
  rememberNumberForEntry("entry-scroll", top, entry);
  try { anchor ? win().sessionStorage.setItem(slot(entry, "anchor"), JSON.stringify(anchor)) : win().sessionStorage.removeItem(slot(entry, "anchor")); } catch { /* storage unavailable */ }
}
/** The reader left this entry by another way since: its kept place is no longer where they were. */
export function forgetEntry(entry) {
  if (!entry) return;
  departed.delete(entry);
  try { for (const name of ["left-entry", "entry-scroll", "anchor"]) win().sessionStorage.removeItem(slot(entry, name)); } catch { /* storage unavailable */ }
}
export function returnDecision(entry = historyEntryKey()) {
  if (!entry) return { returning: false, top: null, anchor: null };
  if (departed.has(entry)) { const { top, anchor } = departed.get(entry); return { returning: true, top: Number.isFinite(top) ? top : null, anchor }; }
  let crossDocument = false;
  try { const type = globalThis.performance?.getEntriesByType?.("navigation")?.[0]?.type; crossDocument = type === "reload" || type === "back_forward"; } catch { /* no navigation timing */ }
  if (!(crossDocument && recallForEntry("left-entry", entry))) return { returning: false, top: null, anchor: null };
  let anchor = null;
  try { const raw = JSON.parse(win().sessionStorage.getItem(slot(entry, "anchor")) || "null"); if (raw && typeof raw.id === "string" && Number.isFinite(raw.offset) && Number.isFinite(raw.base) && Array.isArray(raw.path) && raw.path.every(Number.isInteger)) anchor = raw; } catch { anchor = null; }
  return { returning: true, top: recallNumberForEntry("entry-scroll", entry), anchor };
}

function win() { return globalThis.window; }


// An in-site return button can reuse the original history entry when it is
// immediately behind this one. Direct links and modifier clicks still work.
export function worldReturnLinkState(href) {
  const idx = win()?.history?.state?.idx;
  return { returnTo: href, worldReturnIndex: Number.isInteger(idx) ? idx : null };
}

export function canPopWorldReturn(href, state) {
  const index = state?.worldReturnIndex;
  return /^\/world(?:[?#]|$)/.test(href || "") && href === state?.returnTo
    && Number.isInteger(index) && win()?.history?.state?.idx === index + 1;
}
