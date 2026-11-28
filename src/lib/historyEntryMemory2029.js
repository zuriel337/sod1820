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
  try { const value = Number(win().sessionStorage.getItem(slot(entry, name))); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; }
}

// Holds the reader's place while a block above it arrives late: the browser's scroll anchoring would keep whatever it chose under the finger
// (the content that was below the missing block), so it is turned off for the short window, the place is set again every frame until it holds
// for four frames once `settled()` says the late block is there, and any touch, wheel, key or pointer ends it at once. Returns the stop function.
export function holdPlace(top, { win: w = globalThis.window, ms = 20000, settled = () => true } = {}) {
  if (!w || !Number.isFinite(top)) return () => {};
  const root = w.document.documentElement;
  const events = ["wheel", "touchstart", "pointerdown", "keydown"];
  const deadline = w.performance.now() + ms;
  let frame = 0, stopped = false, held = 0;
  const stop = () => {
    if (stopped) return;
    stopped = true; w.cancelAnimationFrame(frame); root.style.overflowAnchor = "";
    for (const event of events) w.removeEventListener(event, stop);
  };
  const step = () => {
    if (stopped || w.performance.now() >= deadline) { stop(); return; }
    const max = Math.max(0, root.scrollHeight - w.innerHeight);
    if (max >= top) {
      w.scrollTo({ top, left: 0, behavior: "instant" });
      held = Math.abs(w.scrollY - top) <= 1 ? held + 1 : 0;
      if (held >= 4 && settled()) { stop(); return; }
    }
    frame = w.requestAnimationFrame(step);
  };
  root.style.overflowAnchor = "none";
  for (const event of events) w.addEventListener(event, stop, { passive: true });
  frame = w.requestAnimationFrame(step);
  return stop;
}

// In-memory, per page load: this entry was opened by coming back to it. Read by owners that otherwise run a first-arrival jump (an anchor, a card to the top).
const returned = new Set();
export function markReturnedEntry(entry, value) { if (!entry) return; value ? returned.add(entry) : returned.delete(entry); }
export function wasReturnedEntry(entry = historyEntryKey()) { return Boolean(entry) && returned.has(entry); }

// Entries left in-app during this document's life, with the place the reader was at (survives a dev double-run; sessionStorage serves a reload or a
// Back that crosses documents).
const departed = new Map();
export function departEntry(entry, top) { if (entry) { departed.set(entry, top); rememberForEntry("left-entry", true, entry); rememberNumberForEntry("entry-scroll", top, entry); } }
export function returnDecision(entry = historyEntryKey()) {
  if (!entry) return { returning: false, top: null };
  if (departed.has(entry)) return { returning: true, top: departed.get(entry) > 0 ? departed.get(entry) : null };
  let crossDocument = false;
  try { const type = globalThis.performance?.getEntriesByType?.("navigation")?.[0]?.type; crossDocument = type === "reload" || type === "back_forward"; } catch { /* no navigation timing */ }
  return crossDocument && recallForEntry("left-entry", entry)
    ? { returning: true, top: recallNumberForEntry("entry-scroll", entry) }
    : { returning: false, top: null };
}

function win() { return globalThis.window; }
