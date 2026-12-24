// One reading of an expression for the journey's drawings. All values come from the site's own engine (lib/gematria.js);
// this file only splits a result into the parts a drawing shows. It never draws parts that do not add up to the engine's result.
import { GEM, METHODS, DEPTH_METHODS, MILUI_VAR_DEFAULT, methodLetters, miluiLettersV, normalizeForCalc, onlyHeb } from "../../../lib/gematria.js";
import { canonicalMethodPublicLabel } from "../../../lib/presentation/canonicalPresentation.js";

const FN = Object.fromEntries([...METHODS, ...DEPTH_METHODS].map((m) => [m.key, m.fn]));
const ABC = [..."אבגדהוזחטיכלמנסעפצקרשת"];
const BASE = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
const label = (k) => canonicalMethodPublicLabel?.(k) || k;

// k: the engine's method key. s: the stone that stands for it. how: what the method does, in plain words.
export const ALL = [
  { k: "רגיל", s: "ragil", how: "כל אות עומדת בערכה" },
  { k: "מילוי", s: "miluy", how: "כל אות נפתחת לשמה המלא" },
  { k: "מילוי דמילוי", s: "mdm", how: "גם אותיות השם נפתחות" },
  { k: "ריבוע", s: "ribua", how: "המילה נבנית אות אחר אות" },
  { k: "קדמי", s: "mesh", how: "כל אות אוספת את כל האותיות שלפניה" },
  { k: "מסתתר", s: "mist", how: "נספר רק ההפרש בין אות לשכנתה" },
  { k: "אתבש", s: "atbash", how: "כל אות מתחלפת באות שמולה, א׳ בת׳ וב׳ בש׳" },
  { k: "גדול", s: "gadol", how: "האותיות הסופיות גדלות" },
  { k: "אלבם", s: "albam", how: "כל אות מתחלפת בבת הזוג שלה, א׳ בל׳ וב׳ במ׳" },
  { k: "סידורי", s: "siduri", how: "נספר מקום האות בא״ב" },
].filter((m) => FN[m.k]).map((m) => ({ ...m, l: label(m.k) }));

const swaps = (k) => k === "אתבש" || k === "אלבם";
export const method = (k) => ALL.find((m) => m.k === k) || null;
export const by = (k) => (!k || k === "רגיל" ? "" : ` ב${method(k)?.l || k}`);
export const clean = (t) => [...normalizeForCalc(String(t || ""))].filter((c) => c === " " || GEM[c]).join("").replace(/\s+/g, " ").trim();
export const value = (k, p) => FN[k](p);

const names = (t) => (miluiLettersV(t, MILUI_VAR_DEFAULT)?.segs || []).map((s) => [...s.name]);
const cache = new Map();

export function shape(k, phrase) {
  const id = `${k}|${phrase}`;
  if (cache.has(id)) return cache.get(id);
  const m = method(k), words = phrase.split(" "), groups = [], gaps = [];
  words.forEach((word, w) => {
    const L = onlyHeb(word);
    const named = k === "מילוי" || k === "מילוי דמילוי" ? names(word) : null;
    const sub = swaps(k) ? methodLetters(k, word).segs : null;
    const big = k === "גדול" ? methodLetters(k, word).segs : null;
    L.forEach((c, i) => {
      const own = { c, v: GEM[c], g: 0 };
      const place = ABC.indexOf(BASE[c] || c);
      let parts = [own], from = null;
      if (k === "מילוי") parts = named[i].map((x, j) => ({ c: x, v: GEM[x], g: j ? 1 : 0 }));
      if (k === "מילוי דמילוי") parts = named[i].flatMap((x, j) => names(x)[0].map((y, q) => ({ c: y, v: GEM[y], g: q ? 2 : j ? 1 : 0 })));
      if (k === "קדמי") parts = ABC.slice(0, place + 1).map((x, j) => ({ c: x, v: GEM[x], g: j < place ? 1 : 0 }));
      if (k === "ריבוע") parts = L.slice(0, i + 1).map((x, j) => ({ c: x, v: GEM[x], g: j < i ? 1 : 0 }));
      if (k === "סידורי") parts = [{ c, v: place + 1, g: 0 }];
      if (sub) { parts = [{ c: sub[i].to, v: sub[i].val, g: 1 }]; from = c; }
      if (big && big[i].val > GEM[c]) parts = [own, { c: "", v: big[i].val - GEM[c], g: 1 }];
      groups.push({
        c: sub ? sub[i].to : c, from, w, i, parts, base: GEM[c],
        v: parts.reduce((s, p) => s + p.v, 0),
        text: k === "ריבוע" ? L.slice(0, i + 1).join("") : sub ? sub[i].to : named ? named[i].join("") : c,
      });
      if (i && k === "מסתתר") gaps.push({ a: groups.length - 2, b: groups.length - 1, v: Math.abs(GEM[L[i - 1]] - GEM[c]), w });
    });
  });
  const counted = k === "מסתתר" ? gaps : groups;
  const total = value(k, phrase);
  const out = {
    k, m, phrase, words, groups, gaps, total,
    ok: groups.length > 0 && counted.reduce((s, x) => s + x.v, 0) === total,
    sums: words.map((_, w) => counted.filter((x) => x.w === w).reduce((s, x) => s + x.v, 0)),
  };
  if (cache.size > 900) cache.clear();
  cache.set(id, out);
  return out;
}

// The exact lines behind a result.
export function ledger(s) {
  if (s.k === "מסתתר") return s.gaps.map((g) => {
    const a = s.groups[g.a], b = s.groups[g.b];
    return [`${a.c} מול ${b.c}`, `${Math.max(a.base, b.base)} פחות ${Math.min(a.base, b.base)}`, g.v];
  });
  return s.groups.map((g) => {
    const n = g.parts.length;
    const name = g.from ? `${g.from} הופכת ל${g.c}` : s.k === "מילוי" || s.k === "מילוי דמילוי" ? `${g.c} נפתחת ל${g.text}` : s.k === "ריבוע" ? g.text : g.c;
    return [name, n > 7 ? `${n} אותיות מצטברות` : n > 1 ? g.parts.map((x) => x.v).join(" + ") : "", g.v];
  });
}

const stoneOf = (s, g) => (swaps(s.k) || s.k === "סידורי" ? s.m.s : g === 0 ? "ragil" : s.k === "מילוי דמילוי" ? (g === 1 ? "miluy" : "mdm") : s.m.s);

// What a drawing receives: the units of an expression. Long texts are read word by word.
export function units(s, cap = 24) {
  if (!s) return null;
  if (s.groups.length > cap && s.words.length > 1) return {
    s, word: true, gaps: [],
    list: s.words.map((c, w) => ({ c, v: s.sums[w], base: s.sums[w], w, i: 0, more: [], own: { c, v: s.sums[w] }, stone: s.k === "רגיל" ? "gold" : s.m.s })),
  };
  return {
    s, word: false, gaps: s.gaps,
    list: s.groups.map((g) => {
      const own = g.from ? null : g.parts.find((p) => p.g === 0);
      return {
        c: g.c, from: g.from, v: g.v, base: g.base, w: g.w, i: g.i, text: g.text, own: own || g.parts[0],
        more: g.from ? [] : g.parts.filter((p) => p !== own).map((p) => ({ ...p, s: stoneOf(s, p.g) })),
        stone: g.from ? s.m.s : s.k === "סידורי" ? "siduri" : "gold",
        tail: s.k === "גדול" && g.parts.length > 1,
      };
    }),
  };
}

// One picture: an expression read in a method (B), where it came from (A), or the expressions that meet at a number (a fan).
export function scene({ v, read = null, from = null, items = [], label: spoken = "" }) {
  let kind = "open", A = null;
  const fan = read ? null : {
    word: true, fan: true, gaps: [], s: { k: "רגיל", total: v, m: method("רגיל"), phrase: "" },
    list: items.slice(0, 6).map((x, i) => ({ c: x.phrase, v, base: v, w: i, i: 0, more: [], own: { c: x.phrase, v }, stone: x.k === "רגיל" ? "gold" : method(x.k).s, item: x })),
  };
  if (from) { kind = "meet"; A = from; }
  else if (read && read.k !== "רגיל") { kind = "turn"; A = shape("רגיל", read.phrase); }
  return {
    kind, v, fromV: A?.total ?? null, A: units(A), B: read ? units(read) : fan,
    time: kind === "turn" ? 3.8 : kind === "open" ? 2.2 : 3.6, label: spoken,
  };
}
