// Replay of ONE early click on a stated gematria value (E1, ZURIEL 8.12.2026). The first document's inline script
// (public-reading-deploy/early-click.js) remembers the last trusted click made on a value button before the app adopted the article.
// The Post page calls replayEarlyArticleClick2029 in the same layout effect that adopts (or replaces) the article. The click is taken ONCE
// (the capture is closed at that moment, so a later click is the page's own and is never recorded twice) and replayed only when it is
// still the same place and the same thing:
//  - same address (path + search) and the tab is visible; younger than EARLY_CLICK_MAX_AGE_MS;
//  - the same button is still in the article's section and unchanged (only when the article was replaced, so the button is gone: the same value
//    with the same text and the same occurrence number), enabled, and no modal dialog is open;
//  - the replay is one click() on that button, in a microtask: before any further user input can be handled, so it cannot meet a second click.
// A click that fails any check is dropped silently (the reader clicks again). Nothing is sent or stored.
export const EARLY_CLICK_MAX_AGE_MS = 20000;
const GLOBAL = "__sodEarlyClick";

export function takeEarlyArticleClick2029({ root, win = typeof window === "undefined" ? null : window, now = Date.now } = {}) {
  const queue = win?.[GLOBAL];
  if (!queue || queue.done) return null;
  queue.done = true;                       // one consumption per document, whatever the outcome
  const click = queue.c; queue.c = null;
  if (!click || !root || !win.document) return null;
  const age = now() - click.t;
  if (!(age >= 0 && age <= EARLY_CLICK_MAX_AGE_MS)) return null;
  if (click.p !== `${win.location.pathname}${win.location.search}`) return null;
  if (win.document.visibilityState === "hidden") return null;
  if (win.document.querySelector('[role="dialog"][aria-modal="true"],dialog[open]')) return null;
  const usable = el => Boolean(el && el.isConnected && root.contains(el)
    && (el.tagName === "BUTTON" || el.getAttribute("role") === "button")
    && el.getAttribute("data-gem") === click.g && !el.disabled && el.getAttribute("aria-disabled") !== "true");
  if (click.n?.isConnected && root.contains(click.n)) return usable(click.n) ? click.n : null;   // the very button is still there: it decides, nothing else is guessed
  const sameValue = [...root.querySelectorAll("[data-gem]")].filter(el => el.getAttribute("data-gem") === click.g);
  const other = sameValue[click.i];
  return usable(other) && (other.textContent || "").trim().slice(0, 60) === click.x ? other : null;
}

export function replayEarlyArticleClick2029(root, { win = typeof window === "undefined" ? null : window, now = Date.now, defer = fn => queueMicrotask(fn) } = {}) {
  const target = takeEarlyArticleClick2029({ root, win, now });
  if (!target) return false;
  defer(() => { if (target.isConnected) target.click(); });
  return true;
}
