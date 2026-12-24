// The one place that opens the texts of the laboratory. The Torah is the reading room's own file; the other books of the Tanakh come from the packs that
// scripts/royal-books/methods/build-texts.mjs writes for the private review, letter for letter the canonical text. The product serves no such pack yet, so
// outside the private build a book that is not the Torah simply does not open.
import { useEffect, useMemo, useState } from "react";
import { loadTorahRoom } from "../../books2029/royal/torahRoom2029.js";
import { ownText, torahText } from "../../../lib/research/textMethods2029/model.js";
import { openPack } from "../../../lib/research/textMethods2029/tanakh.js";
import { joined } from "../../../lib/research/textMethods2029/tools.js";
export const SHELVES = [["נביאים", ["יהושע", "שופטים", "שמואל א", "שמואל ב", "מלכים א", "מלכים ב", "ישעיהו", "ירמיהו", "יחזקאל", "הושע", "יואל", "עמוס", "עובדיה", "יונה", "מיכה", "נחום", "חבקוק", "צפניה", "חגי", "זכריה", "מלאכי"]], ["כתובים", ["תהלים", "משלי", "איוב", "שיר השירים", "רות", "איכה", "קהלת", "אסתר", "דניאל", "עזרא", "נחמיה", "דברי הימים א", "דברי הימים ב"]], ["מן הספרייה, נוסח שאינו קנוני", ["דעת תבונות", "ספר הבהיר"]], ["משנה, נוסח שאינו קנוני", ["עדיות", "יבמות", "ברכות"]]];
export const NAKH = [...SHELVES[0][1], ...SHELVES[1][1]], CANONICAL = new Set(["torah", "tanakh", ...NAKH]);
const packOf = title => { const i = SHELVES[0][1].indexOf(title); return i >= 6 ? 2 : i >= 0 ? 1 : SHELVES[1][1].includes(title) ? 3 : SHELVES[2][1].includes(title) ? 4 : SHELVES[3][1].includes(title) ? 5 : 0; };
const packs = new Map(), texts = new Map();
const pack = n => { if (!packs.has(n)) packs.set(n, fetch(`/book-data/methods/texts-${n}.json`).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch(e => { packs.delete(n); throw e; })); return packs.get(n); };
export async function open(id) {
  if (!texts.has(id)) { if (id === "torah") texts.set(id, torahText(await loadTorahRoom())); else if (id === "tanakh") { const list = []; for (const t of ["torah", ...NAKH]) list.push(await open(t)); texts.set(id, joined(list)); } else { const n = packOf(id); if (!n) return undefined; for (const p of await pack(n)) if (!texts.has(p.title)) texts.set(p.title, openPack(p)); } }
  return texts.get(id);
}
/** The three packs of the Tanakh together, so that opening them all waits for the slowest and not for the sum. */
export const warm = () => Promise.allSettled([loadTorahRoom(), pack(1), pack(2), pack(3)]);
export function useText(id, own) {
  const [got, set] = useState(null), [failed, fail] = useState(null), mine = useMemo(() => (id === "own" ? ownText(own) : null), [id, own]);
  useEffect(() => { let on = true; fail(null); if (id && id !== "own") open(id).then(t => on && set([id, t]), () => on && fail(id)); return () => { on = false; }; }, [id]);
  return { text: id === "own" ? mine : got?.[0] === id ? got[1] : texts.get(id) || null, failed: failed === id };
}
