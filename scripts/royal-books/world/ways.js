// The ways out of a book. A finding has one identity: its book, its page, its number and its place in the Torah.
// Everything here is read from relations that already exist; no way is written by hand, and a direction with no relation does not appear.
// Pure: no database, no clock, no storage. The addresses are the ones the site already answers.
import { AHAVAT_FINDINGS_2029, FINDING_STATES } from "../../../src/data/ahavatTorahMuseum2029.js";
import { LIBRARY_RELATIONS, LIBRARY_SEEN } from "../../../src/data/royalLibrary2029.js";
import { calcGem } from "../../../src/lib/gematriaCore.js";
import { publicPostHref } from "../../../src/lib/publicPostUrls.js";
import { numberPageHref } from "../../../src/lib/research/numberPageAddress.js";
import { numberExpressionFocusHref } from "../../../src/lib/research/numberExpressionFocus.js";
import { verseIdentity } from "../../../src/lib/research/tanakhVerseIdentity.js";
import { worldNodeLocation, worldVerseLocation } from "../../../src/lib/research/worldLandingNavigation.js";
import { FACTS } from "./facts.js";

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
});
export const PLACES = Object.freeze([
  { id: "tree", name: "העץ האחד", short: "העץ", ask: "מה מתחבר?" }, { id: "number", name: "דף המספר", short: "המספר", ask: "מהו המספר הזה?" },
  { id: "books", name: "ספרים נוספים", short: "ספרים", ask: "איפה עוד זה כתוב?" }, { id: "cipher", name: "הצופן", short: "הצופן", ask: "מה נמצא בדילוג?" },
  { id: "people", name: "החוקרים", short: "חוקרים", ask: "מי עוד חקר?" }, { id: "time", name: "ציר הזמן", short: "הזמן", ask: "מתי זה עלה?" },
  { id: "verse", name: "הפסוק", short: "הפסוק", ask: "איפה זה בתורה?" },
]);
// The number a finding is about. A count of checks (27 misprints, 14 of 14, 37 of 54) measures the work, so it is not one.
const ABOUT = { print: [287], yissachar: [18], asah: [248], moshe: [647], silence: [17120], eight: [1820], sotah: [1820], seventy: [1820, 26, 70], place: [], voices: [] };
const COUNTED = ["print", "yissachar", "asah", "moshe", "silence"], kindOf = (finding, n, facts) => (facts.book.records.includes(n) ? "registered" : COUNTED.includes(finding.id) && numbersOf(finding).includes(n) ? "count" : "calc");
const SUBJECT_NUMBER = { limbs: 248, mitzvot: 613, names72: 72, letters: 22, paths: 32, gates: 231 }, BOOK = "ahavat-torah", BOOKS = ["בראשית", "שמות", "ויקרא", "במדבר", "דברים"];
const compact = text => String(text).replace(/[^א-ת]/g, "");
export const findingOf = id => AHAVAT_FINDINGS_2029.find(f => f.id === id) || null;
export const numbersOf = finding => ABOUT[finding.id] || [];
export const identityOf = finding => `book:hebrewbooks:5635#p${finding.page}:${finding.id}`;
export const stateOf = finding => FINDING_STATES[finding.state];
// The exact place inside the museum, so that every way out is also a way back.
export const homeOf = (finding, at) => { const q = new URLSearchParams({ lens: finding.go.lens }); if (finding.go.subject !== "השם") q.set("s", finding.go.subject); if (finding.go.detail) q.set("d", finding.go.detail); if (at != null) q.set("at", at); return q.toString(); };
// Topics that list the number: first the ones that open with it, then the rest in the order the site gives.
export const topicsOf = (n, facts = FACTS) => Object.entries(facts.topics).filter(([, t]) => t.numbers.includes(n)).map(([slug, t]) => ({ slug, ...t, own: t.numbers[0] === n })).sort((a, b) => b.own - a.own);
export const ciphersOf = (n, facts = FACTS) => Object.entries(facts.ciphers).filter(([, c]) => Math.abs(c.skip) === n).map(([slug, c]) => ({ slug, ...c, value: calcGem(compact(c.term)) }));
// The subject a finding shares with other books: its number, the Name, or a single letter.
export function subjectOf(finding) {
  const n = numbersOf(finding).find(v => Object.values(SUBJECT_NUMBER).includes(v)); if (n) return { id: Object.keys(SUBJECT_NUMBER).find(k => SUBJECT_NUMBER[k] === n), by: "number", n };
  if (finding.go.subject === "השם") return finding.go.lens === "voices" ? null : { id: "name", by: "name" };
  return compact(finding.go.subject).length === 1 ? { id: "letters", by: "letter" } : null;
}
const postsOf = (n, facts) => { const f = facts.numbers[n] || {}; return [...(f.documents || []).map(id => ({ id, relation: "registered", ...facts.posts[id] })), ...(f.mentions || []).map(id => ({ id, relation: "mentions", ...facts.posts[id] }))]; };
const verseAddress = ([bookIdx, chapter, verse]) => { try { return worldVerseLocation(verseIdentity({ bookIdx, chapter, verse })); } catch { return null; } };
const treeAddress = node => { try { return worldNodeLocation(node); } catch { return null; } };

// `numbers` lets a journey ask the same question about the number it has reached.
export function waysOut(finding, facts = FACTS, numbers = numbersOf(finding)) {
  const known = numbers.filter(n => facts.numbers[n]), ways = [], add = (id, items, more = {}) => { const list = items.filter(Boolean); if (list.length) ways.push({ ...PLACES.find(p => p.id === id), items: list, ...more }); };
  add("verse", [{ id: finding.go.ref.join("-"), relation: "verse", title: BOOKS[finding.go.ref[0]], why: "הממצא נשען על הפסוק הזה", ref: finding.go.ref, href: verseAddress(finding.go.ref) }]);
  add("number", numbers.map(n => ({ id: `n${n}`, relation: kindOf(finding, n, facts), n, title: he(n), why: facts.book.records.includes(n) ? `הספר עצמו רשום בעץ על ${he(n)}` : "זה המספר שהממצא עומד עליו", href: numberPageHref(n), node: treeAddress(facts.numbers[n]?.node),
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

// A journey that nobody wrote: from one relation to the next, never twice through the same place, and every step says why it was taken.
// `from` is the step it grew out of. The last step is always the page it started from.
export function journeyFrom(finding, facts = FACTS, most = 9) {
  const steps = [], went = new Set(), step = item => { steps.push(item); went.add(item.key); return steps.length - 1; };
  const page = step({ key: "page", place: "home", title: `עמוד ${finding.page}`, line: finding.title, why: "כאן הממצא כתוב." });
  step({ key: "verse", place: "verse", from: page, title: "הפסוק", ref: finding.go.ref, relation: "verse", why: "הממצא נשען על פסוק אחד, אז קודם קוראים אותו." });
  let at = numbersOf(finding).find(n => facts.numbers[n]), from = page; const first = numbersOf(finding)[0];
  if (first == null) { step({ key: "end", place: "home", from: 1, title: `חזרה לעמוד ${finding.page}`, why: "לממצא הזה אין מספר, ולכן המסע נגמר בפסוק." }); return steps; }
  if (at == null) { step({ key: `n${first}`, place: "number", n: first, item: `n${first}`, from: page, relation: kindOf(finding, first, facts), title: he(first), why: "זה המספר שהממצא עומד עליו." }); step({ key: "end", place: "home", from: 2, title: `חזרה לעמוד ${finding.page}`, why: `באתר עוד אין חומר על ${he(first)}. מי שיוסיף אותו, המסע ימשיך מכאן מעצמו.` }); return steps; }
  let why = facts.book.records.includes(at) ? `הספר רשום בעץ על המספר ${he(at)}.` : "זה המספר שהממצא עומד עליו.", relation = kindOf(finding, at, facts);
  while (steps.length < most) {
    const n = at, here = step({ key: `n${n}`, place: "number", n, item: `n${n}`, from, relation, title: he(n), why }); let next = null, after = here;
    const cipher = ciphersOf(n, facts).find(c => !went.has(c.slug) && facts.numbers[c.value]);
    if (cipher && steps.length < most) { after = step({ key: cipher.slug, place: "cipher", from: here, relation: "skip", n, item: cipher.slug, title: cipher.term, why: `${he(n)} הוא גם דילוג: כך נמצא בתורה ״${cipher.term}״.` }); if (!went.has(`n${cipher.value}`)) next = [cipher.value, `״${cipher.term}״ הוא ${he(cipher.value)} בגימטריה רגילה.`, "calc"]; }
    const subject = Object.keys(SUBJECT_NUMBER).find(k => SUBJECT_NUMBER[k] === n), other = subject && Object.entries(LIBRARY_SEEN[subject]).find(([slug]) => slug !== BOOK);
    if (other && steps.length < most) step({ key: `b${n}`, place: "books", from: here, relation: "subject", n, item: other[0], title: other[0], why: `${he(n)} הוא גם נושא בספר אחר, והשורה נראתה בצילום.` });
    if (!next) {
      const topics = topicsOf(n, facts).filter(t => !went.has(t.slug)), onward = t => t.numbers.find(m => m !== n && !went.has(`n${m}`) && facts.numbers[m] && topicsOf(m, facts).some(x => x.slug !== t.slug && !went.has(x.slug))), topic = topics.find(onward) || topics[0];
      if (topic && steps.length < most) { after = step({ key: topic.slug, place: "tree", from: here, relation: "same", n, item: topic.slug, title: topic.title, why: `${he(n)} רשום בין המספרים של הנושא הזה.` }); const m = onward(topic); if (m != null) next = [m, `גם ${he(m)} רשום באותו נושא.`, "same"]; }
      const post = !next && postsOf(n, facts).find(p => !went.has(`p${p.id}`)); if (post && steps.length < most) after = step({ key: `p${post.id}`, place: "time", from: here, relation: post.relation, n, item: `p${post.id}`, title: post.title, why: post.relation === "registered" ? `הפוסט רשום בעץ על ${he(n)}.` : `${he(n)} נזכר גם בפוסט הזה.` });
    }
    if (!next) { from = after; break; } [at, why, relation] = next; from = after;
  }
  step({ key: "end", place: "home", from: steps.length - 1, title: `חזרה לעמוד ${finding.page}`, why: "כאן נגמרים הקשרים הרשומים, וחוזרים בדיוק למקום שממנו יצאנו." });
  return steps;
}
