// Words typed while the account was still being recognized come back to their field (ZURIEL 28.12.2026, journal 4af9eb65).
// Every account gets a page of its own: when the account becomes known the page is rebuilt, and that stays so (ResearchProvider, RazielSessionMount2029).
// The rebuilt field was empty, so a person who began to type at once lost the words. AuthContext remembers what was typed during the wait, in this page's memory
// only, together with the session the device held at each keystroke; here the last field's words return to the same field of the rebuilt page.
// One rule for every way the wait can end (review 039d6f21): the words return only when the account now confirmed is the one that was stored at every
// keystroke, or when there was none and there is none. A session that is over, a sign-out and another account drop them. When nobody was confirmed but
// the same session is still stored (the server refused or failed, no network), they wait in memory, unseen, for that account on the same page.
// Never a password or a code, never into a field that already has words, and nothing is stored or sent.
import { supabase } from "./supabase.js";

// Whose session this device holds, confirmed or not: the account's id, or undefined when nothing is stored. It only separates one person's words
// from the next one's. It never admits anyone and never replaces the server's answer: a session that is stored but was not confirmed (refused,
// expired, no network) means "not known", which is neither that account nor a guest.
function accountOf(session) {
  if (!session) return undefined;
  try { return JSON.parse(session).user.id || "unreadable"; } catch { return "unreadable"; }
}
export const storedAccount = () => accountOf(supabase.auth.stored?.());

const NAMES = ["type", "name", "aria-label", "placeholder", "role", "class"];
const PRIVATE = /^(password|hidden|file|checkbox|radio)$/;
const WAIT = 8000;

// `typed`: [field, stored session] for each keystroke of the wait, emptied here. `account`: the confirmed account's id, undefined for none.
export function restoreTyping(typed, account, doc = document) {
  const [from] = typed.at(-1) || [], [owner, ...others] = new Set(typed.map(([, session]) => accountOf(session)));
  const path = doc.defaultView.location.pathname, typedAt = typed.path || path, mine = () => storedAccount() === owner && typedAt === path;
  typed.path = "";
  if (from && !others.length && !account && owner && mine() && !from.isConnected) {
    // Nobody is confirmed yet: keep them for that account, unless something newer is typed here first.
    typed.path = path;
    const held = new Set(typed);
    doc.addEventListener("input", () => { typed.path = ""; typed.splice(0, typed.length, ...typed.filter(entry => !held.has(entry))); }, { capture: true, once: true });
    return () => {};
  }
  typed.length = 0;
  if (!from || others.length || owner !== account || !mine()) return () => {};
  const words = from.value;
  // A field that is still on the page keeps its own words; an empty one was sent or cleared by the person.
  if (!words || from.isConnected || !/^(INPUT|TEXTAREA)$/.test(from.tagName) || PRIVATE.test(from.type) || /one-time-code|password/.test(from.autocomplete)) return () => {};
  const view = doc.defaultView, caret = [from.selectionStart, from.selectionEnd];
  const stop = () => { watch.disconnect(); view.clearTimeout(timer); doc.removeEventListener("input", moved, true); };
  // The person already types again: their new words win.
  const moved = event => { if (event.isTrusted) stop(); };
  const put = () => {
    if (view.location.pathname !== path || !mine()) return stop();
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
