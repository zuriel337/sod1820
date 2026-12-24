// The ways out of a book. A finding has one identity: its book, its page, its number and its place in the Torah.
// Everything here is read from relations that already exist; no way is written by hand, and a direction with no relation does not appear.
// Pure: no database, no clock, no storage. The addresses are the ones the site already answers.
import { BOOKS } from "../../../src/components/books2029/royal/torahRoom2029.js";
import { LIBRARY_RELATIONS, LIBRARY_SEEN } from "../../../src/data/royalLibrary2029.js";
import { calcGem } from "../../../src/lib/gematriaCore.js";
import { publicPostHref } from "../../../src/lib/publicPostUrls.js";
import { numberPageHref } from "../../../src/lib/research/numberPageAddress.js";
import { numberExpressionFocusHref } from "../../../src/lib/research/numberExpressionFocus.js";
import { verseIdentity } from "../../../src/lib/research/tanakhVerseIdentity.js";
import { worldNodeLocation, worldVerseLocation } from "../../../src/lib/research/worldLandingNavigation.js";
import { FACTS } from "./facts.js";
import { START_STATES } from "./starts.js";

export const he = n => Number(n).toLocaleString("he-IL");
// What a relation is, and what it is not.
export const RELATIONS = Object.freeze({
  registered: { name: "קשר רשום", means: "מישהו כבר רשם את הקשר הזה באתר." },
  mentions: { name: "נזכר בפוסט", means: "נרשם אוטומטית: המספר מופיע בטקסט של הפוסט." },
  verse: { name: "אותו פסוק", means: "המקום בתורה שהממצא עומד עליו." },
  count: { name: "נספר בתורה", means: "המספר נספר מחדש מתוך הטקסט, כמו בעמוד הספר." },
  calc: { name: "חישוב", means: "החשבון נכון, והוא לבדו לא מוכיח קשר." },
  same: { name: "אותו מספר", means: "דרך לחפש. מספר משותף לבדו לא מוכיח קשר." },
  subject: { name: "אותו נושא", means: "השורה נראתה בצילום של הספר השני." },
  skip: { name: "אותו מספר, כאן כדילוג", means: "הטקסט והדילוג נבדקו. משמעות הצופן היא פרשנות." },
  tens: { name: "אותן ספרות, פי עשרה", means: "קרבה של ספרות, לא שוויון של מספר." },
  wrote: { name: "מי שרשם את זה", means: "השם שחתום על הפריט באתר." },
  part: { name: "חלק מן הבניין", means: "אחד המספרים שמהם המחבר בונה 1,820." },
  chapter: { name: "אותו פרק", means: "שני הממצאים עומדים על אותו פרק. זה לא אומר שהם קשורים." },
});
export const PLACES = Object.freeze([
  { id: "tree", name: "העץ האחד", short: "העץ", ask: "מה מתחבר?" }, { id: "number", name: "דף המספר", short: "המספר", ask: "מהו המספר הזה?" },
  { id: "books", name: "ספרים נוספים", short: "ספרים", ask: "איפה עוד זה כתוב?" }, { id: "cipher", name: "הצופן", short: "הצופן", ask: "מה נמצא בדילוג?" },
  { id: "people", name: "החוקרים", short: "חוקרים", ask: "מי עוד חקר?" }, { id: "time", name: "ציר הזמן", short: "הזמן", ask: "מתי זה עלה?" },
  { id: "verse", name: "הפסוק", short: "הפסוק", ask: "איפה זה בתורה?" },
]);
const kindOf = (finding, n, facts) => (facts.book.records.includes(n) ? "registered" : finding.kinds[n] || (finding.parts.includes(n) ? "part" : "calc"));
const SUBJECT_NUMBER = { limbs: 248, mitzvot: 613, names72: 72, letters: 22, paths: 32, gates: 231 }, BOOK = "ahavat-torah";
const compact = text => String(text).replace(/[^א-ת]/g, "");
// The turns a reader took, as they stand in the address: the step, and the tie chosen for it.
export const readTurns = text => Object.fromEntries(String(text || "").split("|").map(t => /^(\d{1,2}):(.{1,120})$/.exec(t)).filter(Boolean).map(m => [m[1], m[2]]));
export const writeTurns = turns => Object.entries(turns).map(([i, key]) => `${i}:${key}`).join("|");
export const identityOf = finding => `book:hebrewbooks:5635#p${finding.page}:${finding.id}`;
export const stateOf = finding => START_STATES[finding.state];
// The exact place inside the museum, so that every way out is also a way back.
export const homeOf = (finding, at) => { const q = new URLSearchParams({ lens: finding.go.lens }); if (finding.go.subject !== "השם") q.set("s", finding.go.subject); if (finding.go.detail) q.set("d", finding.go.detail); if (at != null) q.set("at", at); return q.toString(); };
// Topics that list the number: first the ones that open with it, then the rest in the order the site gives.
export const topicsOf = (n, facts = FACTS) => Object.entries(facts.topics).filter(([, t]) => t.numbers.includes(n)).map(([slug, t]) => ({ slug, ...t, own: t.numbers[0] === n })).sort((a, b) => b.own - a.own || b.rank - a.rank);
export const ciphersOf = (n, facts = FACTS) => Object.entries(facts.ciphers).filter(([, c]) => Math.abs(c.skip) === n).map(([slug, c]) => ({ slug, ...c, value: calcGem(compact(c.term)) }));
// The subject a finding shares with other books: its number, the Name, or a single letter.
export function subjectOf(finding) {
  const n = finding.numbers.find(v => Object.values(SUBJECT_NUMBER).includes(v)); if (n) return { id: Object.keys(SUBJECT_NUMBER).find(k => SUBJECT_NUMBER[k] === n), by: "number", n };
  // The Name is the subject of a finding that counts it. A finding that only stands on a verse with the Name in it is not about the Name.
  if (finding.go.subject === "השם") return finding.numbers.includes(1820) || ["seventy", "silence", "place", "four-names"].includes(finding.id) ? { id: "name", by: "name" } : null;
  return compact(finding.go.subject).length === 1 ? { id: "letters", by: "letter" } : null;
}
const postsOf = (n, facts) => { const f = facts.numbers[n] || {}; return [...(f.documents || []).map(id => ({ id, relation: "registered", ...facts.posts[id] })), ...(f.mentions || []).map(id => ({ id, relation: "mentions", ...facts.posts[id] }))]; };
const verseAddress = ([bookIdx, chapter, verse]) => { try { return worldVerseLocation(verseIdentity({ bookIdx, chapter, verse })); } catch { return null; } };
const treeAddress = node => { try { return worldNodeLocation(node); } catch { return null; } };

// Where a registered cipher stands in the text: the recorded letter when the term is really read from it. Some records hold no place (letter 0),
// and then the term is looked for at the recorded skip and direction. It is shown only if it stands there exactly once.
const FINAL = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" }, sameLetter = letter => FINAL[letter] || letter;
export function cipherAt(room, { term, skip, start }) {
  const want = [...compact(term)].map(sameLetter), reads = at => want.every((letter, i) => { const c = room.letters[at + skip * i]; return c !== undefined && sameLetter(c) === letter; });
  if (reads(start)) return { start, sought: false }; const found = []; for (let at = 0; at < room.letters.length && found.length < 2; at++) if (reads(at)) found.push(at);
  return found.length === 1 ? { start: found[0], sought: true } : null;
}
// What the site holds on a number, beyond its digits. Without any of it a number is a page with nothing on it yet.
export const holds = (n, facts = FACTS) => { const f = facts.numbers[n]; return Boolean(f && (f.equals.length || f.related.length || f.documents.length || f.mentions.length || Object.keys(f.years).length || topicsOf(n, facts).length || ciphersOf(n, facts).length)); };
const partsOf = (finding, facts) => finding.parts.filter(n => holds(n, facts));
// `numbers` lets a journey ask the same question about the number it has reached; `starts` are the other findings of the book.
export function waysOut(finding, facts = FACTS, numbers = [...finding.numbers, ...partsOf(finding, facts)], starts = []) {
  const known = numbers.filter(n => facts.numbers[n]), ways = [], add = (id, items, more = {}) => { const list = items.filter(Boolean); if (list.length) ways.push({ ...PLACES.find(p => p.id === id), items: list, ...more }); };
  const ref = finding.go.ref; if (ref) add("verse", [{ id: ref.join("-"), relation: "verse", title: BOOKS[ref[0]], why: "הממצא נשען על הפסוק הזה", ref, href: verseAddress(ref) }, ...starts.filter(s => s.id !== finding.id && s.go.ref && s.go.ref[0] === ref[0] && s.go.ref[1] === ref[1]).map(s => ({ id: `s-${s.id}`, relation: "chapter", title: s.title, line: `עמוד ${s.page} בספר`, why: "גם הוא עומד על הפרק הזה", finding: s.id, ref: s.go.ref }))]);
  add("number", numbers.map(n => ({ id: `n${n}`, relation: kindOf(finding, n, facts), n, title: he(n), why: facts.book.records.includes(n) ? `הספר עצמו רשום בעץ על ${he(n)}` : finding.parts.includes(n) ? "אחד החלקים שהמחבר מחבר" : "זה המספר שהממצא עומד עליו", href: numberPageHref(n), node: treeAddress(facts.numbers[n]?.node),
    equals: (facts.numbers[n]?.equals || []).filter(p => calcGem(compact(p)) === n).map(p => ({ text: p, href: numberExpressionFocusHref(n, { expression: p, method: "ragil" }) })), tens: (facts.numbers[n]?.tens || []).map(m => ({ n: m, href: numberPageHref(m) })) })));
  const seen = new Set(), topics = known.flatMap(n => topicsOf(n, facts).filter(t => !seen.has(t.slug) && seen.add(t.slug)).map(t => ({ id: t.slug, relation: "same", n, own: t.own, title: t.title, line: t.sub, why: t.own ? `הנושא הזה פותח במספר ${he(n)}` : `${he(n)} הוא אחד המספרים של הנושא`, href: `/topic/${encodeURIComponent(t.slug)}`, numbers: t.numbers, node: treeAddress(t.node), by: t.by })));
  const kin = known.flatMap(n => facts.numbers[n].related.filter(m => !numbers.includes(m)).map(m => ({ id: `r${m}`, relation: "registered", n: m, title: he(m), why: `${he(n)} ו־${he(m)} קשורים בעץ`, href: numberPageHref(m) })));
  add("tree", [...topics, ...kin], { node: treeAddress(facts.numbers[known[0]]?.node) });
  const ciphers = numbers.flatMap(n => ciphersOf(n, facts).map(c => ({ id: c.slug, relation: "skip", n, title: c.term, term: compact(c.term), value: c.value, skip: c.skip, start: c.start, why: `מופיע בתורה בדילוג של ${he(n)} אותיות`, href: `/codes/${encodeURIComponent(c.slug)}`, by: c.by })));
  add("cipher", ciphers);
  const subject = subjectOf(finding), pages = subject && LIBRARY_SEEN[subject.id];
  if (pages) add("books", Object.entries(pages).filter(([slug]) => slug !== BOOK).map(([slug, at]) => ({ id: slug, relation: "subject", title: slug, slug, pages: at, subject: subject.id, why: subject.by === "number" ? `גם שם כתוב רמ״ח, ${he(subject.n)}` : subject.by === "name" ? "גם שם נזכר שם המפורש" : "גם שם מדובר בכ״ב האותיות", said: LIBRARY_RELATIONS.find(r => r.subject === subject.id && r.pages.some(([name]) => name === slug)) || null })), { subject: subject.id });
  const signed = new Map(); for (const item of [...ciphers, ...topics]) if (item.by) signed.set(item.by, [...(signed.get(item.by) || []), item]);
  add("people", [...signed].map(([slug, list]) => ({ id: slug, relation: "wrote", title: facts.people[slug].name, why: list.map(i => i.title).join(", "), line: list.some(i => i.skip) ? "חתום על הצופן" : "חתום על הנושא", href: `/community/researcher/${slug}?section=findings` })));
  const told = new Set(), posts = known.flatMap(n => postsOf(n, facts).filter(p => !told.has(p.id) && told.add(p.id)).map(p => ({ id: `p${p.id}`, relation: p.relation, n, title: p.title, date: p.date, why: p.relation === "registered" ? `הפוסט רשום בעץ על ${he(n)}` : `${he(n)} נזכר בפוסט`, href: publicPostHref(p) })));
  const years = known.flatMap(n => (Object.keys(facts.numbers[n].years).length ? [{ id: `y${n}`, relation: "same", n, title: `מסמכים על ${he(n)}`, years: facts.numbers[n].years, count: Object.values(facts.numbers[n].years).reduce((a, b) => a + b, 0), why: `${he(n)} הוא המספר הראשי שלהם`, href: "/reality" }] : []));
  add("time", [...posts, ...years]);
  return PLACES.map(p => ways.find(w => w.id === p.id)).filter(Boolean);
}

// A journey that nobody wrote. From every place it asks what the place is tied to, takes the strongest tie to a kind of place it has not seen yet,
// and says why. `turns` holds the steps where the reader chose another tie: { stepIndex: key }. Everything after a turn is built again.
// `from` is the step a step grew out of. The last step is always the page it started from.
const STRENGTH = { registered: 3, skip: 3, wrote: 2.5, subject: 2.5, count: 2.5, calc: 2, same: 1.5, part: 3.2, mentions: 1, tens: 0 }, REST = 6;
const numberStep = (n, relation, why) => ({ key: `n${n}`, place: "number", n, item: `n${n}`, relation, title: he(n), why });
function tiesOf(step, finding, facts) {
  const { place, n } = step, by = (slug, what) => (slug && facts.people[slug] ? [{ key: `by-${slug}`, place: "people", n, item: slug, relation: "wrote", title: facts.people[slug].name, why: `${facts.people[slug].name} חתום על ${what}.` }] : []);
  if (step.key === "page") return [...finding.numbers, ...partsOf(finding, facts)].filter(m => holds(m, facts)).map(m => numberStep(m, kindOf(finding, m, facts), facts.book.records.includes(m) ? `הספר רשום בעץ על המספר ${he(m)}.` : finding.parts.includes(m) ? `${he(m)} הוא אחד החלקים בבניין של המחבר.` : "זה המספר שהממצא עומד עליו."));
  if (place === "number") {
    const subject = Object.keys(SUBJECT_NUMBER).find(k => SUBJECT_NUMBER[k] === n), other = subject && Object.keys(LIBRARY_SEEN[subject]).find(slug => slug !== BOOK);
    return [...(finding.parts.includes(n) ? [numberStep(1820, "part", `${he(n)} הוא חלק מבניין שסכומו 1,820.`)] : []), ...ciphersOf(n, facts).map(c => ({ key: c.slug, place: "cipher", relation: "skip", n, item: c.slug, title: c.term, why: `${he(n)} הוא גם דילוג: כך נמצא בתורה ״${c.term}״.` })),
      ...facts.numbers[n].related.filter(m => facts.numbers[m]).map(m => numberStep(m, "registered", `${he(n)} ו־${he(m)} קשורים בעץ.`)),
      ...(other ? [{ key: `b${n}`, place: "books", relation: "subject", n, item: other, title: other, why: `${he(n)} הוא גם נושא בספר אחר, והשורה נראתה בצילום.` }] : []),
      ...topicsOf(n, facts).map(t => ({ key: t.slug, place: "tree", relation: "same", n, item: t.slug, title: t.title, own: t.own, why: `${he(n)} רשום בין המספרים של הנושא הזה.` })),
      ...postsOf(n, facts).map(p => ({ key: `p${p.id}`, place: "time", relation: p.relation, n, item: `p${p.id}`, title: p.title, why: p.relation === "registered" ? `הפוסט רשום בעץ על ${he(n)}.` : `${he(n)} נזכר גם בפוסט הזה.` })),
      ...facts.numbers[n].tens.filter(m => holds(m, facts)).map(m => numberStep(m, "tens", `${he(m)} הוא ${he(n)} ${m > n ? "כפול" : "חלקי"} עשר. קרבה של ספרות בלבד.`))];
  }
  if (place === "cipher") { const c = ciphersOf(n, facts).find(x => x.slug === step.item); return [...(facts.numbers[c.value] ? [numberStep(c.value, "calc", `״${c.term}״ הוא ${he(c.value)} בגימטריה רגילה.`)] : []), ...by(c.by, "הצופן הזה")]; }
  if (place === "tree") { const t = facts.topics[step.item]; return [...t.numbers.filter(m => m !== n && facts.numbers[m]).map(m => numberStep(m, "same", `גם ${he(m)} רשום באותו נושא.`)), ...by(t.by, "הנושא הזה")]; }
  if (place === "time") { const id = Number(step.item.slice(1)); return ["documents", "mentions"].flatMap(kind => Object.keys(facts.numbers).map(Number).filter(m => m !== n && facts.numbers[m][kind].includes(id)).map(m => numberStep(m, kind === "documents" ? "registered" : "mentions", kind === "documents" ? `אותו פוסט רשום בעץ גם על ${he(m)}.` : `גם ${he(m)} נזכר באותו פוסט.`))); }
  if (place === "people") return [...Object.entries(facts.ciphers).filter(([, c]) => c.by === step.item && facts.numbers[Math.abs(c.skip)]).map(([slug, c]) => ({ key: slug, place: "cipher", relation: "wrote", n: Math.abs(c.skip), item: slug, title: c.term, why: `גם הצופן הזה חתום בשם ${step.title}.` })),
    ...Object.entries(facts.topics).filter(([, t]) => t.by === step.item && t.numbers.some(m => facts.numbers[m])).map(([slug, t]) => ({ key: slug, place: "tree", relation: "wrote", n: t.numbers.find(m => facts.numbers[m]), item: slug, title: t.title, why: `גם הנושא הזה חתום בשם ${step.title}.` }))];
  return [];
}
export function journeyFrom(finding, facts = FACTS, { most = 9, turns = {} } = {}) {
  const steps = [], went = new Set(), places = new Set(), take = (tie, from) => { steps.push(from == null ? tie : { ...tie, from }); went.add(tie.key); if (tie.place !== "home" && tie.place !== "number") places.add(tie.place); };
  const open = step => { const seen = new Set(went); return tiesOf(step, finding, facts).filter(t => !seen.has(t.key) && seen.add(t.key)); }, asHome = (from, why, more) => { steps.push({ key: "end", place: "home", from, title: `חזרה לעמוד ${finding.page}`, why, ...more }); return steps; };
  const weigh = (tie, i) => STRENGTH[tie.relation] + (tie.place === "number" ? Math.min(2, open(tie).length * .4) - (steps.at(-1).place === "number" ? 2 : 0) : places.has(tie.place) ? 0 : 3) + (tie.own ? 1 : 0) - i * .01;
  take({ key: "page", place: "home", title: `עמוד ${finding.page}`, line: finding.title, why: "כאן הממצא כתוב." }); let at = 0, forked = false;
  if (finding.go.ref) take({ key: "verse", place: "verse", title: "הפסוק", ref: finding.go.ref, relation: "verse", why: "הממצא נשען על פסוק אחד, אז קודם קוראים אותו." }, 0);
  if (!finding.numbers.length) return asHome(at, "לממצא הזה אין מספר, ולכן המסע נגמר בפסוק.", { left: 0 });
  if (!open(steps[0]).length) { const n = finding.numbers[0]; take(numberStep(n, kindOf(finding, n, facts), "זה המספר שהממצא עומד עליו."), 0); return asHome(steps.length - 1, `באתר עוד אין חומר על ${finding.numbers.slice(0, 3).map(he).join(", ")}. מי שיוסיף אותו, המסע ימשיך מכאן מעצמו.`, { left: 0 }); }
  while (steps.length < most) {
    // Where nothing new is tied to the last place, the journey goes back to the nearest place that still has somewhere to go.
    let ties = open(steps[at]); if (!ties.length) { at = steps.findLastIndex(s => open(s).length); if (at < 0) break; ties = open(steps[at]); }
    const ranked = ties.map((tie, i) => [tie, weigh(tie, i)]).sort((a, b) => b[1] - a[1]).map(([tie]) => tie), fork = steps[at].n === finding.numbers[0] && !forked && steps[at].place === "number", chosen = ranked.find(t => t.key === turns[steps.length]) || ranked[fork ? finding.turn % ranked.length : 0], turned = chosen.key === turns[steps.length];
    if (fork) forked = true; steps[at].next = steps.length; take({ ...chosen, others: ranked.filter(t => t !== chosen).slice(0, REST), ...(turned && { turned }) }, at); at = steps.length - 1;
  }
  const left = steps.reduce((sum, s) => sum + open(s).length, 0);
  return asHome(steps.length - 1, left ? `כאן עוצרים, וחוזרים בדיוק למקום שממנו יצאנו. ${left === 1 ? "קשר אחד עוד מחכה" : `${he(left)} קשרים עוד מחכים`} בדרך הזאת.` : "כאן נגמרים הקשרים הרשומים, וחוזרים בדיוק למקום שממנו יצאנו.", { left });
}
