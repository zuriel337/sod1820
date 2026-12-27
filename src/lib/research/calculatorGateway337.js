// ZURIEL 26.12.2026: the foot of the calculator as a smart gate to the research hall. This file only chooses: which tools fit
// what stands in the calculator now (nothing, a number, a word, a phrase, a verse) and where each one opens. No engine, no
// calculation, no new room: every address belongs to the hall, the code search or the number page that already exist.
import { hebrewWords } from "../../../supabase/functions/_shared/wordTriangle.js";

export const gateKind337 = expression => {
  const text = String(expression || "").trim();
  if (!text) return "empty";
  if (/^\d[\d,]*$/.test(text)) return "number";
  const words = hebrewWords(text);
  if (!words?.length) return "phrase";
  return words.length === 1 ? "word" : words.length < 4 ? "phrase" : "verse";
};

const lab = (params) => "/heichal?" + new URLSearchParams(params);
const space = (id) => ({ q }) => lab({ lab: "methods", ...(q && { q }), ...(id && { in: id }) });

// room = the hall's own lock id; name = its own name in the hall; ask = the reader's question; href("") is the hand-off itself.
export const GATE_TOOLS_337 = Object.freeze({
  chapters: { room: "tanakh", name: "התנ״ך", icon: "books", ask: "איפה זה בתנ״ך?", href: space("chapters") },
  space: { room: "gatam", name: "מבנים וגת״ם", icon: "shapes", ask: "איזה מבנה עומד כאן?", href: space("space") },
  cross: { room: "cross", name: "מעבדת ההצלבות", icon: "combinations", ask: "מה מצטלב עם זה?", href: space("cross") },
  letters: { room: "gematria", name: "אותיות וחתכים", icon: "letters", ask: "מה נמצא באותיות?", href: () => "" },
  math: { room: "math", name: "מתמטיקה", icon: "hash", ask: "מה מיוחד במספר?", href: space("math") },
  methods: { room: "methods", name: "16 שיטות", icon: "spark", ask: "ומה בשיטות נוספות?", tag: "ניסיוני", href: space("") },
  walk: { room: "methods", name: "מסע במילה", icon: "journey", ask: "לאן הדרך מובילה?", href: ({ q }) => lab({ lab: "methods", v: "walk", walk: "2", q }) },
  palace: { room: "methods", name: "ארמון 929", icon: "kingdom", ask: "איפה המילה בכל הפרקים?", href: ({ q }) => lab({ lab: "methods", v: "palace", w: q, on: "word" }) },
  code: { name: "צופן בתורה", icon: "cipher", ask: "האם היא מסתתרת בדילוגים?", tag: "בבנייה", href: ({ q }) => "/code?" + new URLSearchParams({ q }) },
  number: { name: "דף המספר", icon: "number", ask: "מה כבר ידוע על המספר?", page: true },
  peek: { name: "חלונית המספר", icon: "search", ask: "מבט מהיר, בלי לצאת", window: true },
});

const BY_KIND = Object.freeze({
  empty: [["chapters", "methods", "math"], ["space", "cross", "letters"]],
  number: [["number", "math", "chapters"], ["methods", "peek"]],
  word: [["letters", "chapters", "cross"], ["space", "palace", "walk", "methods", "code", "number", "peek"]],
  phrase: [["space", "cross", "chapters"], ["letters", "walk", "methods", "math", "number", "peek"]],
  verse: [["chapters", "space", "letters"], ["cross", "methods", "number", "peek"]],
});

/** The tools for what stands in the calculator now: `main` first, `more` behind it; only rooms the hall itself opens. */
export function gateTools337(expression, open = () => true) {
  const kind = gateKind337(expression);
  const q = kind === "number" ? String(expression).replace(/\D/g, "") : String(expression || "").trim().slice(0, 90);
  const pick = list => list.map(id => ({ id, ...GATE_TOOLS_337[id] }))
    .filter(tool => !tool.room || open(tool.room))
    .map(tool => ({ ...tool, to: tool.href ? tool.href({ q }) : "" }));
  const [main, more] = BY_KIND[kind];
  return { kind, q, main: pick(main), more: pick(more) };
}
