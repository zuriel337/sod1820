// The canonical text of the Tanakh in words, and the proof that it is that text. The words of the Torah are the reading room's; the words of the Prophets and
// Writings are the site's own verse text. Read as one stream, finals as their plain letters, they are the letters of tools/els/data/tk-letters.txt: the same
// text the cipher and the calculator stand on. Nothing here corrects, cleans or replaces a letter.
import { fold, openText, packText } from "./model.js";
export const CANON = Object.freeze({
  letters: 1204583, sha256: "0b022e8eef6f9c16a20c3836c11e652e5cac45469016766f7f4fc670c9f84e1b",
  torahLetters: 304805, torahSha256: "9692eb34eca2f7a10f6e828d04b3dac50d5b0b688bf1d74d6936a6bd2fb92be4", chapters: 929, verses: 23204,
});
const hex = buffer => [...new Uint8Array(buffer)].map(b => b.toString(16).padStart(2, "0")).join("");
/** The fingerprint of an open text, computed from its letters now, and whether it is the canonical one. */
export async function fingerprint(text) {
  const letters = fold(text.letters), sha256 = hex(await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(letters)));
  return { letters: letters.length, sha256, same: sha256 === CANON.sha256 || sha256 === CANON.torahSha256, whole: sha256 === CANON.sha256 };
}
/** Three kinds of places that stand in the canonical letters of the Prophets and Writings and are not the running sentence. */
export const ASIDE = Object.freeze({ marks: "סימני פרשה, פ ו־ס", pieces: "״ירושל ם״ שכתובה בשתי מילים", halves: "כפלי קרי וכתיב" });
const read = line => new Map(String(line || "").split(" ").filter(Boolean).map(p => p.split(":")).map(([v, list]) => [Number(v), list.split(",").map(Number)]));
export const asideOf = pack => (pack.aside ? Object.fromEntries(Object.keys(ASIDE).map(kind => [kind, read(pack.aside[kind])])) : null);
/** The same verses without those places: a second reading for comparison, always named as such. An open piece joins the word before it. */
export function withoutAside({ verses, aside }) {
  return verses.map((words, v) => {
    const out = new Set([...(aside.marks.get(v) || []), ...(aside.halves.get(v) || [])]), joins = new Set(aside.pieces.get(v) || []); if (!out.size && !joins.size) return words;
    const list = []; words.forEach((w, i) => { if (joins.has(i)) list.push(`${list.pop() || ""}${w}`); else if (!out.has(i)) list.push(w); }); return list;
  });
}
/** A book of the laboratory, opened from its pack with the places that stand beside the sentence. */
export const openPack = pack => Object.assign(packText(pack), { aside: asideOf(pack) });
const second = new WeakMap();
/** The same open text in the second reading. A text that has no such places (the Torah of the reading room, a pasted text) is its own second reading. */
export function secondReading(text) {
  if (!text.aside || !Object.values(text.aside).some(m => m.size)) return text;
  if (!second.has(text)) second.set(text, Object.assign(openText({ id: text.id, title: text.title, unit: text.unit, units: text.parashot.map(({ name, from }) => ({ name, from })), verses: withoutAside(text), label: text.at, note: "בלי סימני פרשה וכפלי קרי וכתיב" }), { refs: text.refs, books: text.books }));
  return second.get(text);
}
