// OWNER PREVIEW ONLY · one language, five rooms (ZURIEL 337, 23.12.2026). Small shared ground of the pieces in RoyalPieces2029.jsx.
// The drawings come from two sessions: the statistics rooms (number rings, pulse, letters, ladders, mirror, bridge, river) and the journeys studio (wheel, sky, station, passage).
// Values are never written here: they come from the site's own engine, or from the frozen public extract language-data.json.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { METHODS, methodLetters, normalizeForCalc, onlyHeb } from "../../lib/gematria.js";
import DATA from "../../../docs/reviews/royal-foundation-library-337-20261223/language-data.json";

export { DATA };
export const TAU = Math.PI * 2;
export const he = n => Number(n).toLocaleString("he-IL");
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = t => 1 - (1 - clamp(t, 0, 1)) ** 3;

// One plain colour for each method, as in the journeys studio. Points of light and metal, no stones (ZURIEL 23.12.2026, journal 36d875b0).
// The site's owner of method colour stays RoyalMethods2029.jsx; the two sets still have to be reconciled there.
export const CODE = { "רגיל": "ragil", "מילוי": "miluy", "מסתתר": "mist", "אתבש": "atbash", "ריבוע": "ribua", "גדול": "gadol", "קדמי": "mesh", "משולש": "mesh", "אטבח": "atbash" };
const NIGHT = { ragil: "#5f86ff", miluy: "#1fb37c", mist: "#b27bff", atbash: "#dfe8ff", ribua: "#ff5286", gadol: "#d97f1e", mesh: "#22a7cf", lamp: "#ffcf6b" };
const DAY = { ragil: "#2458c8", miluy: "#007f66", mist: "#8a4fd6", atbash: "#46516d", ribua: "#c21f55", gadol: "#a86200", mesh: "#007aa8", lamp: "#b06f0a" };
export const hues = theme => (theme === "dark" ? NIGHT : DAY);
export const LABEL = { "קדמי": "משולש" };
export const IN = { "רגיל": "ברגיל", "מילוי": "במילוי", "מסתתר": "במסתתר", "אתבש": "באתב״ש", "ריבוע": "בריבוע", "גדול": "בגדול", "קדמי": "במשולש", "משולש": "במשולש", "אטבח": "באטב״ח" };

const FN = Object.fromEntries(METHODS.map(item => [item.key, item.fn]));
export const valueOf = (phrase, method = "רגיל") => FN[method === "משולש" ? "קדמי" : method](phrase);
const NAMES = { "א": "אלף", "ב": "בית", "ג": "גימל", "ד": "דלת", "ה": "הי", "ו": "ויו", "ז": "זין", "ח": "חית", "ט": "טית", "י": "יוד", "כ": "כף", "ך": "כף", "ל": "למד", "מ": "מם", "ם": "מם", "נ": "נון", "ן": "נון", "ס": "סמך", "ע": "עין", "פ": "פי", "ף": "פי", "צ": "צדי", "ץ": "צדי", "ק": "קוף", "ר": "ריש", "ש": "שין", "ת": "תיו" };
// The letters of a phrase in one method, each with what stays when it is closed. An opened letter shows its name only when the engine's own value is that name.
export function lettersOf(phrase, method = "רגיל") {
  const clean = normalizeForCalc(phrase), segs = methodLetters(method, clean)?.segs || [], base = methodLetters("רגיל", clean)?.segs || [];
  let i = 0;
  return clean.split(" ").filter(Boolean).flatMap((word, w) => onlyHeb(word).map(c => { const at = i++, v = segs[at]?.val || 0, name = method === "מילוי" && valueOf(NAMES[c] || "") === v ? NAMES[c] : ""; return { at, w, c, v, base: method === "מילוי" ? base[at].val : 0, name }; }));
}

export function useWide(fallback = 0) {
  const ref = useRef(null), [wide, setWide] = useState(fallback);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const read = () => setWide(el.clientWidth < 160 ? 0 : Math.floor(el.clientWidth)), watch = new ResizeObserver(read); watch.observe(el); read(); // nothing is drawn into a box that has no size yet
    return () => watch.disconnect();
  }, []);
  return [ref, wide];
}
const still = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
export const useStill = () => useSyncExternalStore(fn => { still?.addEventListener("change", fn); return () => still?.removeEventListener("change", fn); }, () => Boolean(still?.matches), () => true);
// The number counts up or down to its new value, as in the source (520 ms).
export function useRoll(to, calm, ms = 520) {
  const [now, setNow] = useState(to), from = useRef(to);
  useEffect(() => {
    if (calm || from.current === to) { from.current = to; setNow(to); return undefined; }
    const a = from.current, t0 = performance.now(); let raf = 0;
    const step = t => { const k = Math.min(1, (t - t0) / ms), v = Math.round(a + (to - a) * ease(k)); from.current = v; setNow(v); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, calm, ms]);
  return calm ? to : now;
}
export const pressable = (label, run, pressed) => ({ role: "button", tabIndex: 0, "aria-label": label, ...(pressed == null ? {} : { "aria-pressed": pressed }), onClick: run, onKeyDown: event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); run(event); } } });
