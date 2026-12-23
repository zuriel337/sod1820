import { useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const position = () => ({ left: window.scrollX, top: window.scrollY });
// Outside the account-keyed provider: login is not navigation. Positions are
// ephemeral per history entry; hash/source and same-page query owners stay intact.
export default function RouteScrollReset2029() {
  const { key, pathname, hash, state } = useLocation();
  const returnKey = import.meta.env?.VITE_ROYAL_FOUNDATION_PREVIEW === 'true' && state?.sodEntryArrival === 'exact_return' ? state.sodScrollEntry : null;
  const navigationType = useNavigationType();
  const previous = useRef({ key, pathname });
  const last = useRef(null);
  const positions = useRef(new Map());

  useLayoutEffect(() => {
    // The application started on another address than the first-document article's (OLD_POST_ARTICLE_FIRST): that article is not this page's.
    const documentArticle = document.getElementById("sod29-ssr-article");
    const same = value => { try { return decodeURIComponent(value).toLowerCase(); } catch { return value; } };
    if (documentArticle && same(documentArticle.dataset.ssrPath || "") !== same(window.location.pathname)) documentArticle.remove();
    const record = () => { last.current = position(); };
    record();
    window.addEventListener("scroll", record, { passive: true });
    return () => window.removeEventListener("scroll", record);
  }, []);

  useLayoutEffect(() => {
    const from = previous.current;
    if (from.key !== key) {
      positions.current.set(from.key, last.current || position());
      if (positions.current.size > 60) positions.current.delete(positions.current.keys().next().value);
    }
    previous.current = { key, pathname };
    last.current = position();
    // A first-document article belongs to the address it came with: leaving that address before the page adopted it removes it (and its hold
    // on the app root), so another page never opens under it (OLD_POST_ARTICLE_FIRST).
    const documentArticle = from.pathname !== pathname ? document.getElementById("sod29-ssr-article") : null;
    if (documentArticle) { const same = value => { try { return decodeURIComponent(value).toLowerCase(); } catch { return value; } }; if (same(documentArticle.dataset.ssrPath || "") !== same(pathname)) documentArticle.remove(); }
    if (from.pathname === pathname) return;
    if (hash && navigationType !== "POP") return;
    // The frame supplies only the original location key, never a scroll offset.
    // Preserve native POP and dedicated hash, number and lab restoration.
    const exact = returnKey && positions.current.get(returnKey);
    if (navigationType !== "POP" && !exact) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      last.current = position();
      return;
    }
    const target = navigationType === "POP" ? positions.current.get(key) : exact;
    if (!target) return; // Initial entry/reload and unknown history use the browser.

    // Native POP can clamp to a short loading placeholder after a forward reset.
    // Wait for enough document height, bounded and cancelled by any user intent.
    let frame = 0, done = false, aligned = 0;
    const deadline = performance.now() + 4000;
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    const stop = () => {
      done = true;
      cancelAnimationFrame(frame);
      for (const event of events) window.removeEventListener(event, stop);
    };
    const restore = () => {
      if (document.documentElement.dataset.worldReturnEntry === key) { stop(); return; }
      if (done || performance.now() >= deadline) { stop(); return; }
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maxY >= target.top) {
        window.scrollTo({ ...target, behavior: "instant" });
        last.current = position();
        aligned = Math.abs(window.scrollY - target.top) <= 1 ? aligned + 1 : 0;
        if (aligned >= 2) { stop(); return; }
      }
      frame = requestAnimationFrame(restore);
    };
    for (const event of events) window.addEventListener(event, stop, { passive: true });
    frame = requestAnimationFrame(restore);
    return stop;
  }, [key, pathname, hash, navigationType, returnKey]);

  return null;
}
