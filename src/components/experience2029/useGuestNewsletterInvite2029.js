import { useEffect, useRef, useState } from "react";

// Reuse Legacy's dismissal hints only. Neither key proves consent to site-updates.
const UNTIL = "sod_legacy_newsletter_invite_until";
const JOINED = "sod_legacy_newsletter_invite_joined";
export const GUEST_NEWSLETTER_DWELL_MS = 30000;
// ZURIEL 24.12.2026: the site does not ask a visitor to join the newsletter for now. The forms a reader opens (Home, footer, /newsletter) stay.
// It comes back with package 8 of docs/2029-implementation-dependency-plan-v1.md, after an owner decision: set this to true.
export const GUEST_NEWSLETTER_ASKS = false;
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* optional browser hint */ } };
const suppressed = () => read(JOINED) === "yes" || Number(read(UNTIL) || 0) > Date.now();
export function dismissGuestNewsletterInvite2029() { write(UNTIL, String(Date.now() + 14 * 86400000)); }
export function confirmGuestNewsletterInvite2029() {
  write(JOINED, "yes");
  write(UNTIL, String(Date.now() + 365 * 86400000));
}

export function guestNewsletterRoute2029(pathname) {
  let path;
  try { path = decodeURIComponent(pathname || "/"); } catch { return false; }
  // Only existing public reading surfaces invite; never interrupt personal work,
  // login, service actions, closed modules, or an arbitrary missing document.
  // A Post is read without interruption (ZURIEL 29.11.2026): a direct entry to a Post shows its content at once, and the site-updates window opens
  // there only at the reader's own initiative (the existing "עדכונים" entry in the footer). The Posts list keeps the invitation.
  if (/^\/(?:2029\/)?post\/./.test(path)) return false;
  return path === "/" || /^\/(?:world|post|category|tag|gallery|number|phrase|gematria|community)(?:\/|$)/.test(path)
    || /^\/2029\/(?:posts|post|number|phrase)(?:\/|$)/.test(path);
}

export function useGuestNewsletterInvite2029({ eligible, blocked, routeKey, onOpen }) {
  const [due, setDue] = useState(null);
  const open = useRef(onOpen);
  open.current = onOpen;
  const attempted = useRef(false);
  const generation = useRef(0);
  useEffect(() => {
    const lease = ++generation.current;
    setDue(null);
    attempted.current = false;
    if (!eligible || suppressed()) return;
    let triggered = false;
    const reveal = () => { if (!triggered) { triggered = true; setDue({ routeKey, lease }); } };
    // ZURIEL 16.11.2026: the invitation comes only after the visitor has browsed the page for half a minute, whatever the scroll distance (no pixel trigger).
    // The half minute is spent on a VISIBLE page: a hidden tab waits and the invitation can come once it is visible again.
    let timer = 0;
    const arm = () => { timer = window.setTimeout(() => { if (document.hidden) document.addEventListener("visibilitychange", onVisible); else reveal(); }, GUEST_NEWSLETTER_DWELL_MS); };
    const onVisible = () => { if (!document.hidden) { document.removeEventListener("visibilitychange", onVisible); reveal(); } };
    arm();
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [eligible, routeKey]);
  useEffect(() => {
    if (due?.routeKey !== routeKey || due?.lease !== generation.current || !eligible || blocked || attempted.current || suppressed()) return;
    const reveal = () => {
      if (attempted.current || suppressed()) return;
      if (document.activeElement?.matches?.("input,textarea,select,[contenteditable=true]") || String(window.getSelection?.() || "").trim()) return;
      if (document.querySelector('[role=dialog],[aria-modal=true]')) return;
      attempted.current = true;
      observer.disconnect();
      open.current();
    };
    // A slow Post or an existing dialog may finish after the invitation is due.
    // Observe only while waiting; never restart the timer or interrupt that dialog.
    const observer = new MutationObserver(reveal);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['role', 'aria-modal'] });
    reveal();
    document.addEventListener("focusout", reveal);
    document.addEventListener("selectionchange", reveal);
    return () => { observer.disconnect(); document.removeEventListener("focusout", reveal); document.removeEventListener("selectionchange", reveal); };
  }, [due, eligible, blocked, routeKey]);
}
