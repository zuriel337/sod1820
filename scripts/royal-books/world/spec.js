// From relations to bodies: what each place of the valley has to show. Letters and verses are read from the Torah text itself.
import { reference } from "../../../src/components/books2029/royal/torahRoom2029.js";
import { data, printed } from "../gates/kit.jsx";
import { cipherAt } from "./ways.js";
const COATS = [[126, 34, 48], [30, 92, 74], [92, 48, 132], [150, 88, 26], null, [32, 98, 124], [116, 44, 92], [66, 76, 92]], SIDE = 4;
export const bookOf = slug => { const i = data.books.findIndex(b => b.slug === slug); return { ...data.books[i], coat: COATS[i] }; };
// The Torah in rows as long as the skip. The word is accepted only if its letters are really there.
export function rowsOf(room, item) {
  const found = cipherAt(room, item); return found && { rows: [...item.term].map((_, i) => { const at = found.start + item.skip * i; return Array.from({ length: SIDE * 2 + 1 }, (_, k) => room.letters[at - SIDE + k] || " ").join(""); }), column: SIDE };
}
export const verseOf = (room, ref) => { const v = room.refs.findIndex(r => r.every((n, i) => n === ref[i])); return { text: room.verses[v].map(printed).join(" "), name: reference(room, v), at: room.starts[v] }; };
// `first` brings one item of a place to the front, so that the place shows the very thing a journey came for.
export function specOf(ways, room, first) {
  const out = {}, by = id => { const items = ways.find(w => w.id === id)?.items; return items && first ? [...items].sort((a, b) => (b.id === first) - (a.id === first)) : items; }; let list;
  if ((list = by("tree"))) out.tree = { items: list.map(({ id, relation }) => ({ id, relation })) };
  if ((list = by("number"))) out.number = { value: list[0].n, sides: list[0].equals.slice(0, 2).map(e => e.text) };
  if ((list = by("books"))) out.books = { items: list.map(i => { const b = bookOf(i.slug); return { id: i.id, title: b.title, leaves: b.pages, coat: b.coat }; }) };
  if ((list = by("cipher")) && room) { const found = rowsOf(room, list[0]); if (found) out.cipher = found; }
  if ((list = by("people"))) out.people = { items: list.map(({ id, title }) => ({ id, title })) };
  if ((list = by("time"))) { const years = {}; for (const i of list) for (const [y, n] of Object.entries(i.years || {})) years[y] = (years[y] || 0) + n; out.time = { years, marks: list.filter(i => i.date).map(i => Number(i.date.slice(0, 4))) }; }
  if ((list = by("verse")) && room) out.verse = verseOf(room, list[0].ref);
  return out;
}
