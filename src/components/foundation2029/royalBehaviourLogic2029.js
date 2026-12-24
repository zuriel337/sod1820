// OWNER PREVIEW ONLY · the logic of the ten shared behaviours, one hook for each. The forms in RoyalBehaviours2029.jsx only draw what a hook gives them:
// that is the proof that a room may choose its own form and still behave like every other room. Values come from the site's engine (royalLanguageKit2029.js).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { valueOf } from "./royalLanguageKit2029.js";

export const SUBJECT = "משיח";
export const NUMBER = valueOf(SUBJECT);
export const FAMILY = [SUBJECT, "נחש", "חשן"];
export const METHODS = ["רגיל", "מילוי", "אתבש", "קדמי"];

// Right to left: the left arrow goes on, the right arrow goes back. Home and End reach the ends.
export const stepOf = key => ({ ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[key] || 0);

// One choice out of a few, as a radio group: one stop for Tab, arrows change the choice and move the focus with it.
export function useOne(list, first) {
  const [value, set] = useState(first ?? list[0]), box = useRef(null);
  const item = entry => ({
    role: "radio", type: "button", "aria-checked": entry === value, tabIndex: entry === value ? 0 : -1, onClick: () => set(entry),
    onKeyDown: event => {
      const by = stepOf(event.key), at = list.indexOf(entry);
      const next = event.key === "Home" ? list[0] : event.key === "End" ? list.at(-1) : by ? list[(at + by + list.length) % list.length] : null;
      if (next == null) return;
      event.preventDefault(); set(next);
      const buttons = [...box.current.querySelectorAll('[role="radio"]')]; buttons[list.indexOf(next)]?.focus();
    },
  });
  return { list, value, set, box, item };
}

// Focus never falls to the page: when the pressed control goes away (or can no longer be pressed), the nearest living control of the same place takes it.
export function useKeepFocus() {
  const place = useRef(null), last = useRef(null);
  useLayoutEffect(() => {
    const el = last.current, here = document.activeElement;
    if (!el || (el.isConnected && !el.disabled && el.offsetParent) || (here && here !== el && here !== document.body)) return;
    last.current = null; (place.current?.querySelector("button:not(:disabled):not([hidden])") || place.current)?.focus({ preventScroll: true });
  });
  return { ref: place, tabIndex: -1, onFocus: event => { last.current = event.target; }, onBlur: event => { if (event.relatedTarget) last.current = null; } };
}

export function useFocusDemo() {
  const [word, set] = useState(null);
  const press = next => set(old => old === next ? null : next);
  return { word, press, clear: () => set(null), keys: { onKeyDown: event => { if (event.key === "Escape" && word) { event.stopPropagation(); set(null); } } } };
}

export const useSelectDemo = () => { const one = useOne(METHODS); return { ...one, result: valueOf(SUBJECT, one.value) }; };

const STATIONS = ["אחד", "אהבה", "לב", "חיים", "שלום"].map(word => ({ word, value: valueOf(word) }));
export function useStepDemo() {
  const [at, set] = useState(1), last = STATIONS.length - 1;
  const go = to => set(Math.max(0, Math.min(last, to)));
  return {
    list: STATIONS, at, go, back: () => go(at - 1), next: () => go(at + 1), first: at === 0, last: at === last,
    says: `${at + 1} מתוך ${last + 1}`, edge: at === 0 ? "זו התחנה הראשונה" : at === last ? "זו התחנה האחרונה" : "",
    keys: { onKeyDown: event => { const by = stepOf(event.key); if (by && !event.target.closest('[role="radio"]')) { event.preventDefault(); go(at + by); } } },
  };
}

const FINDS = ["אחד", "אהבה", "לב", "חיים", "שלום", "אמת", "תורה", "חכמה", "בינה", "גאולה"].map(word => ({ word, value: valueOf(word) }));
export function useReturnDemo() {
  const box = useRef(null), place = useRef(0), came = useRef(null), [open, setOpen] = useState(null), [mark, setMark] = useState(null);
  const enter = at => { place.current = box.current?.scrollTop || 0; came.current = at; setMark(null); setOpen(at); };
  const back = () => { setOpen(null); setMark(came.current); };
  useLayoutEffect(() => {
    if (open !== null || came.current === null || !box.current) return;
    box.current.scrollTop = place.current;
    box.current.querySelector(`[data-row="${came.current}"]`)?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => { if (mark === null) return undefined; const timer = setTimeout(() => setMark(null), 2600); return () => clearTimeout(timer); }, [mark]);
  return { list: FINDS, open, enter, back, box, mark, keys: { onKeyDown: event => { if (event.key === "Escape" && open !== null) { event.stopPropagation(); back(); } } } };
}

export function useLearnDemo() {
  const [open, set] = useState(false), button = useRef(null);
  const close = () => { set(false); button.current?.focus(); };
  return { open, button, toggle: () => set(value => !value), close, keys: { onKeyDown: event => { if (event.key === "Escape" && open) { event.stopPropagation(); close(); } } } };
}

export const TOUR = [["number", "המספר", "כאן רואים את הערך של הביטוי."], ["methods", "השיטות", "מחליפים שיטה, והערך משתנה."], ["family", "אותו ערך", "ביטויים אחרים שעולים לאותו מספר."], ["save", "שמירה", "מה שמצאת מחכה לך באזור האישי."]];
export function useGuideDemo() {
  const [at, set] = useState(null), [place, setPlace] = useState(0), last = TOUR.length - 1;
  const go = to => { if (to < 0) return; if (to > last) { set(null); setPlace(0); return; } set(to); setPlace(to); };
  return {
    at, place, on: at !== null, start: () => go(place), stop: () => set(null), next: () => go(at + 1), back: () => go(at - 1), first: at === 0, last: at === last,
    says: at === null ? "" : `תחנה ${at + 1} מתוך ${last + 1}`, words: at === null ? null : TOUR[at], begin: place ? `להמשיך מתחנה ${place + 1}` : "להתחיל הדרכה",
    keys: { onKeyDown: event => { if (event.key === "Escape" && at !== null) { event.stopPropagation(); set(null); } } },
  };
}

export const SHARE_WHAT = ["הביטוי", "המספר", "השיטה"];
export function useShareDemo() {
  const what = useOne(SHARE_WHAT), [said, say] = useState("");
  const text = { "הביטוי": `${SUBJECT} = ${NUMBER}`, "המספר": `${NUMBER}: ${FAMILY.join(", ")}`, "השיטה": `${SUBJECT} במילוי = ${valueOf(SUBJECT, "מילוי")}` }[what.value];
  useEffect(() => say(""), [what.value]);
  const copy = async () => { try { await navigator.clipboard.writeText(text); say("הועתק"); } catch { say("ההעתקה נחסמה בדפדפן הזה"); } };
  return { what, text, said, copy, send: name => say(`כאן ייפתח ${name}. בספרייה לא נשלח דבר.`) };
}

// The five things a save must be able to say. Nothing is written: the answer of the server is played here.
export function useSaveDemo() {
  const [phase, set] = useState("idle"), [bad, setBad] = useState(false), timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const press = () => { if (phase === "busy" || phase === "saved") return; set("busy"); timer.current = setTimeout(() => set(bad ? "failed" : "saved"), 1300); };
  const reset = () => { clearTimeout(timer.current); set("idle"); };
  return {
    phase, press, reset, bad, setBad: value => { setBad(value); reset(); }, name: { idle: "לשמור", busy: "שומר…", saved: "נשמר", failed: "לנסות שוב" }[phase],
    says: { idle: "", busy: "השרת עוד לא ענה", saved: "נשמר באזור האישי", failed: "לא נשמר. אין חיבור לשרת" }[phase],
  };
}

export function useResearchDemo() {
  const [state, set] = useState({ path: 0, pin: false, deep: false, said: "", before: null });
  const act = useCallback(kind => set(old => kind === "undo" ? { ...(old.before || old), said: "בוטל", before: null }
    : kind === "path" ? { ...old, path: old.path + 1, said: `נוסף למסע שלך, תחנה ${old.path + 1}`, before: old }
      : kind === "pin" ? { ...old, pin: !old.pin, said: old.pin ? "הוסר מההצמדות" : "הוצמד. יישאר מול העיניים בכל חדר", before: old }
        : { ...old, deep: !old.deep, said: old.deep ? "חלון המחקר נסגר" : "כאן ייפתח חלון המחקר", before: old }), []);
  return { ...state, act };
}
export const DESTINATIONS = [["path", "journey", "למסע"], ["pin", "focus", "להצמיד"], ["deep", "layers", "להעמיק"]];

export const DIMENSIONS = ["מספר", "אותיות", "שיטות", "משפחה"];
export function useDimensionDemo() { const dim = useOne(DIMENSIONS), [word, setWord] = useState(SUBJECT); return { dim, word, setWord }; }
