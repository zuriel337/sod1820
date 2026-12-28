// What a place of the Hall holds that is worth keeping, or nothing. One rule for all of them: an opened subject, chapter, verse, word or result of a method can
// be kept, added to the research and pinned; a door, a room without a subject and a text the reader pasted can only be shared. The identity is the thing itself,
// so the same verse met in two rooms is one line in the personal area, and its link comes back to the exact place.
import { makeEntity } from "../../../lib/research/entity.js";
import { calcGem } from "../../../lib/gematriaCore.js";
import { composedFindingId } from "../../../lib/research/gematriaFindingIdentity.js";
import { verseIdentity } from "../../../lib/research/tanakhVerseIdentity.js";
import { BOOKS, chapterOf, placeOf } from "../../../lib/research/textMethods2029/palace.js";
import { VERSION, numeral } from "../../../lib/research/textMethods2029/model.js";
import { KEY } from "../../../lib/research/textMethods2029/source.js";
import { readTopic } from "../../../lib/research/textMethods2029/topic.js";
import { name } from "../../../lib/research/textMethods2029/words.js";
import { expressionOf } from "./spaces.js";

const clean = more => Object.entries(more).filter(([k, v]) => k !== "lab" && v !== undefined && v !== "" && v !== null).map(([k, v]) => [k, String(v)]);
export const hallLink = more => `/heichal?${new URLSearchParams([["lab", "methods"], ...clean(more)])}`;
const short = (text, most = 190) => { const t = name(text).replace(/\s+/g, " ").trim(); return t.length > most ? `${t.slice(0, most).replace(/\s\S*$/, "")}…` : t; };

/** A chapter, or several that were asked about together. */
export const chapterThing = (places, link) => { const list = [places].flat(); return makeEntity({ type: "source", title: list.join(" · "), ref: `tanakh:${list.join("|")}`, link, metadata: { corpus: "תנ״ך" } }); };
// The site's one name of a verse (tanakhVerseIdentity.js), beside the way it is written. A run of verses has none.
const verseId = place => { const [, name, mark] = /^(.+), ([^–]+)$/.exec(place) || [], at = name ? placeOf(name) : -1; if (at < 0) return {}; const { book, chapter } = chapterOf(at), verse = Array.from({ length: 176 }, (_, i) => i + 1).find(n => numeral(n) === mark); const id = verse && verseIdentity({ book: book.title, chapter, verse }); return id ? { findingId: id.verseIdentity } : {}; };
/** One verse with its words and what its letters come to. The Name is written the way the page writes it. */
export const verseThing = ({ place, words, total, link }) => makeEntity({ type: "verse", title: place, ref: place, link, metadata: { text: short(words.join(" "), 600), value: total, ...verseId(place) } });
/** The verses that stand open in the laboratory of the Tanakh. Only a place is taken from its document, never a name, a text or an address. */
export function placeThing(at) {
  const book = BOOKS.find(b => b.title === String(at?.book || "").replace(/׳/g, "")), { chapter, verse, to } = at || {}; if (!book || ![chapter, verse, to].every(Number.isSafeInteger) || chapter < 1 || chapter > book.chapters || verse < 1 || verse > 176 || to < verse || to > 176) return null;
  const name = `${book.title} ${numeral(chapter)}`, title = `${name}, ${numeral(verse)}${to > verse ? `–${numeral(to)}` : ""}`;
  return makeEntity({ type: "verse", title, ref: title, link: hallLink({ v: "palace", at: name, p: verse }), metadata: verseId(title) });
}
// A run over a text the reader pasted has no name that another reader could share, so it gets none.
const runId = address => { const { m, v, lab, ...inputs } = address || {}, id = m && ![inputs.t, inputs.t2].includes("own") && composedFindingId({ methodKey: KEY(m), methodVersion: VERSION, inputs }); return id ? { findingId: id, methodVersion: Number(VERSION) } : {}; };
/** What a method gave for one input. The address of the run is its identity, whatever the order of its fields. */
export const resultThing = ({ title, say, address, link, ...more }) => makeEntity({ type: "finding", title: short(say ? `${title}: ${say}` : title), link: link || hallLink(address),
  ref: `methods:${new URLSearchParams(clean(address).filter(([k]) => k !== "v").sort(([a], [b]) => (a < b ? -1 : 1)))}`, metadata: { source: "book:ahavat-torah", status: null, ...runId(address), ...more } });
/** The subject of the one research. A passage that was asked about without a word is kept as the passage, and a number as the number: the opening words and
 *  the first word that stand in the rooms of the letters are only a way in, and nobody asked for them. A calculation that was made there is kept as it is. */
export function subjectThing({ said, calc, link }) {
  if (calc) return { value: calc };
  if (!said) return null;
  const { topic, expression, opening } = said;
  if (topic.passages.length && (opening || !expression)) return { thing: chapterThing(topic.passages, link) };
  if (!said.value) return null;
  return { value: { expression: opening ? "" : expression, method: opening || !expression ? null : "רגיל", resultValue: opening ? topic.number : said.value.total } };
}
const sum = text => [...text.replace(/[^א-ת]/g, "")].reduce((n, c) => n + calcGem(c), 0);
/** What stands open in the other views of the laboratory, read from the address. A chapter of the palace answers for itself (Chamber.jsx). */
export function viewThing({ view, here, ran }) {
  if (view === "palace" && here.w && placeOf(here.at) < 0) return { value: { expression: here.w, method: "רגיל", resultValue: sum(here.w) }, link: hallLink(here), own: true };
  if (view === "topic" && here.q) { const topic = readTopic(here.q), expression = expressionOf(topic), total = sum(expression) || topic.number, link = hallLink(here); return topic.kind === "none" ? {} : { ...subjectThing({ said: { topic, expression, value: total ? { total } : null }, link }), link, own: true }; }
  return view === "cards" && here.m && ran ? { thing: resultThing({ ...ran, address: here }) } : {};
}
