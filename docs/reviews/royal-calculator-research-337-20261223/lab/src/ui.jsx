import { useLayoutEffect, useRef, useState } from "react";
import { fmt, relationsOf, isAnagram, SNAPSHOT } from "./engine.js";

export const SITE = "https://sod1820.co.il";
export const numberHref = (n, expression, method) =>
  `${SITE}/number/${n}${expression ? `?focus=${encodeURIComponent(expression)}&method=${encodeURIComponent(method || "רגיל")}` : ""}`;

export const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

/** A number is always its own control: it opens the number page. */
export function NumberLink({ n, expression, method, className = "", children }) {
  return (
    <a className={`num ${className}`} href={numberHref(n, expression, method)} target="_blank" rel="noopener"
      aria-label={`דף המספר ${fmt(n)}`} title={`דף המספר ${fmt(n)}`}>{children ?? fmt(n)}</a>
  );
}
/** An expression is always its own control: it is calculated here. */
export function ExpressionButton({ text, onPick, className = "", title }) {
  return <button type="button" className={`expr ${className}`} onClick={() => onPick(text)} title={title || `לחשב את ${text}`}>{text}</button>;
}

export function Status({ status }) {
  if (status === "verified") return <span className="status ok">מאומת במנוע</span>;
  if (status === "waiting") return <span className="status">ממתין לאימות המנוע</span>;
  return <span className="status">חישוב מיידי</span>;
}

/** Expressions of the verified, published corpus that carry the same number in the regular method. */
export function kinOf(n, expression, limit, budget = Infinity) {
  const rel = relationsOf(n);
  if (!rel) return { known: false, words: [], total: 0 };
  const usable = rel.words.filter((w) => w !== expression && !isAnagram(w, expression));
  // A short sentence reads better than a complete one; the number page holds the full list.
  let room = budget;
  const words = usable.filter((w) => { if (w.length > room) return false; room -= w.length; return true; }).slice(0, limit);
  return { known: true, words, total: rel.total, rel };
}

export function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    if (!ref.current) return undefined;
    setWidth(ref.current.clientWidth);
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, width];
}

/** Arrow keys inside a row of controls; right to left. */
export function rovingKeys(event, selector) {
  const items = [...event.currentTarget.querySelectorAll(selector)];
  const at = items.indexOf(document.activeElement);
  if (at < 0) return -1;
  const step = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[event.key];
  const next = step ? at + step : event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : null;
  if (next == null) return -1;
  event.preventDefault();
  const to = Math.max(0, Math.min(items.length - 1, next));
  items[to].focus();
  return to;
}
export const takenAt = new Date(SNAPSHOT.takenAt).toLocaleDateString("he-IL");
