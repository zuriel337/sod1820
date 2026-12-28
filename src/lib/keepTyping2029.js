// Words typed while the account was still being recognized come back to their field (ZURIEL 28.12.2026, journal 4af9eb65).
// Every account gets a page of its own: when the account becomes known the page is rebuilt, and that stays so (ResearchProvider, RazielSessionMount2029).
// The rebuilt field was empty, so a person who began to type at once lost the words. AuthContext remembers one field, in this page's memory only and only
// until the first account (or guest) of this page load is known; here its words return to the same field of the rebuilt page.
// Never a password or a code, never after a sign-in, a sign-out or an account switch, never into a field that already has words, and nothing is stored or sent.
const NAMES = ["type", "name", "aria-label", "placeholder", "role", "class"];
const PRIVATE = /^(password|hidden|file|checkbox|radio)$/;
const WAIT = 8000;

export function restoreTyping(from, doc = document) {
  const words = from?.value;
  // A field that is still on the page keeps its own words; an empty one was sent or cleared by the person.
  if (!words || from.isConnected || !/^(INPUT|TEXTAREA)$/.test(from.tagName) || PRIVATE.test(from.type) || /one-time-code|password/.test(from.autocomplete)) return () => {};
  const view = doc.defaultView, path = view.location.pathname, caret = [from.selectionStart, from.selectionEnd];
  const stop = () => { watch.disconnect(); view.clearTimeout(timer); doc.removeEventListener("input", moved, true); };
  // The person already types again: their new words win.
  const moved = event => { if (event.isTrusted) stop(); };
  const put = () => {
    if (view.location.pathname !== path) return stop();
    const same = [...doc.querySelectorAll(from.tagName)].filter(el => NAMES.every(name => el.getAttribute(name) === from.getAttribute(name)));
    if (same.length !== 1) return undefined;
    const [field] = same;
    stop();
    if (field.value || field.disabled || field.readOnly) return undefined;
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field), "value").set.call(field, words);
    field.dispatchEvent(new view.Event("input", { bubbles: true }));
    if (doc.activeElement && doc.activeElement !== doc.body) return undefined;
    field.focus({ preventScroll: true });
    try { field.setSelectionRange(...caret); } catch { /* an email or a number field has no caret to set */ }
    return undefined;
  };
  const watch = new view.MutationObserver(put), timer = view.setTimeout(() => stop(), WAIT);
  doc.addEventListener("input", moved, true);
  watch.observe(doc.body, { childList: true, subtree: true });
  put();
  return stop;
}
