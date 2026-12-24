// A free subject, and what each of the sixteen methods can ask about it. No language model reads the subject: it is a number, a passage, a phrase or words,
// and what was taken from it is shown. A method that has nothing to ask says what it lacks, and is not made to fit.
import { numeral } from "./model.js";
import { BOOKS, LIGHTS, chapterOf, chaptersOf, lightsOf, meeting, placeOf, research } from "./palace.js";
import { METHODS } from "./study.js";
import { TORAH, runTool } from "./tools.js";
export const TANAKH = "התנ״ך", MOST = 3;
const SMALL = new Set("של את על אל מן עם כי לא מה מי איך למה האם בין או גם כל הוא היא הם זה זאת אשר יש אין איפה היכן כמה מתי כתוב כתובה הקשר קשר בתורה בתנך התנך התורה פעמים מילה המילה אות פסוק פרק ספר בספר מופיע מופיעה מופיעים".split(" "));
const plain = s => String(s || "").normalize("NFC").replace(/[\u0591-\u05c7]/g, "").replace(/[״׳"']/g, ""), onlyLetters = s => plain(s).replace(/־/g, " ").replace(/[^א-ת]+/g, " ").trim();
/** "בראשית א", "במדבר לג, א–מט", "מלכים א ח": a book of the Tanakh and a chapter that it has. A name of a book alone is a word like any other. */
export function passageIn(part) {
  const line = plain(part).replace(/\s+/g, " ").trim(), book = [...BOOKS].sort((a, b) => b.title.length - a.title.length).find(b => line.startsWith(`${b.title} `)); if (!book) return null;
  const rest = line.slice(book.title.length).replace(/^ (?:פרק )?/, ""), chapter = rest.split(/[\s,:–-]+/)[0], n = Array.from({ length: book.chapters }, (_, i) => i + 1).find(i => plain(numeral(i)) === chapter); if (!n || !/^[א-ת\s,:–-]+$/.test(rest) || rest.split(/[\s,:–-]+/).some(x => x.length > 3)) return null;
  return `${book.title} ${rest.replace(/-/g, "–")}`;
}
/** What the subject is. `words` are the ones asked about, `dropped` the small words of a question that were left aside, in sight. */
export function readTopic(raw) {
  const passages = [], numbers = [], phrases = [], words = [], dropped = [];
  // A comma also stands inside a passage ("במדבר לג, א–מט"), so a passage is looked for with what follows it first.
  const parts = String(raw || "").split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
  for (let i = 0; i < parts.length; i++) {
    const both = parts[i + 1] && /^[א-ת]{1,3}(\s*[–-]\s*[א-ת]{1,3})?$/.test(plain(parts[i + 1])) && passageIn(`${parts[i]}, ${parts[i + 1]}`), one = both || passageIn(parts[i]); if (one) { passages.push(one); if (both) i++; continue; }
    for (const n of parts[i].match(/\d[\d,.]*/g) || []) { const v = Number(n.replace(/\D/g, "")); if (v > 1 && v < 1e7) numbers.push(v); }
    const list = onlyLetters(parts[i]).split(" ").filter(Boolean); if (!list.length) continue; const kept = list.filter(w => w.length > 1 && !SMALL.has(w)); dropped.push(...list.filter(w => !kept.includes(w)));
    if (list.length > 1 && kept.length > 1) phrases.push(list.join(" ")); words.push(...kept);
  }
  // A small word that stands alone is what was asked.
  if (!words.length && !passages.length && !numbers.length) words.push(...dropped.splice(0).filter(w => w.length > 1));
  const own = [...new Set(words)], kind = passages.length ? (own.length ? "words-in-passage" : passages.length > 1 ? "passages" : "passage") : own.length ? (phrases.length ? "phrase" : own.length > 1 ? "words" : "word") : numbers.length ? "number" : "none";
  return { raw: String(raw || ""), kind, words: own.slice(0, MOST), over: own.slice(MOST), dropped: [...new Set(dropped)], phrase: phrases[0] || "", passages: passages.slice(0, 2), number: numbers[0] || 0 };
}
export const KIND = { none: "אין כאן נושא שאפשר לחפש", word: "מילה", words: "כמה מילים", phrase: "ביטוי", passage: "קטע", passages: "שני קטעים", "words-in-passage": "מילים בתוך קטע", number: "מספר" };
const LACKS = { word: "צריך מילה.", passage: "צריך קטע, למשל תהלים קיט. אפשר גם לשרשר: שיטה אחרת תמצא את הפרק.", two: "צריך שני קטעים, למשל: תהלים יד, תהלים נג.", number: "צריך מספר.", both: "צריך גם מילה וגם מספר, למשל: משה, 8.", phrase: "צריך ביטוי של שתי מילים או יותר, או קטע.", voices: "צריך את שמות הדוברים. פתחו את השיטה עצמה." };
/** Every method with its runs for this subject, or with what it lacks. `text` is where to ask when the subject names no passage. */
export function offers(topic, { text = TANAKH, rule = "prefixed" } = {}) {
  const [p, other] = topic.passages, at = p ? { text: TANAKH, passage: p } : { text }, words = topic.words, each = (tool, more = {}) => words.map(word => ({ tool, args: { ...at, word, rule, ...more } })), place = (tool, more = {}) => (p ? topic.passages.map(passage => ({ tool, args: { text: TANAKH, passage, ...more } })) : LACKS.passage), n = topic.number;
  const ask = {
    sieve: words.length ? each("count_word") : LACKS.word, column: words.length ? words.map(word => ({ tool: "where_dense", args: { text: p ? TANAKH : text, word, rule } })) : LACKS.word, silence: words.length ? each("longest_silence") : LACKS.word, steps: words.length ? each("equal_steps") : LACKS.word,
    formula: topic.phrase ? [{ tool: "odd_one_out", args: { ...at, opener: topic.phrase, next_word: true } }] : p ? place("odd_one_out") : LACKS.phrase,
    absence: p ? [...place("missing_letters"), ...place("alphabet_order")] : LACKS.passage, vocabulary: place("distinct_words"), span: place("size_of_passage"), centre: place("middle", { unit: "words" }), edges: place("ring", { unit: "verses" }), census: place("sum_of_parts"),
    compare: p && other ? [{ tool: "compare_passages", args: { ...at, other_text: TANAKH, other_passage: other } }] : LACKS.two,
    nth: n ? ["words", "verses"].map(unit => ({ tool: "at_position", args: { text: "התורה", unit, n } })) : LACKS.number, building: n ? [{ tool: "ways_to_target", args: { text: "התורה", unit: "verses", target: n } }] : LACKS.number,
    layers: n && words.length ? each("divide_count", { by: n }).map(r => ({ ...r, args: { text, word: r.args.word, rule, by: n } })) : LACKS.both, voices: LACKS.voices,
  };
  return METHODS.map(({ id, title, ask: question }) => ({ id, title, question, fits: Array.isArray(ask[id]), runs: Array.isArray(ask[id]) ? ask[id] : [], lacks: Array.isArray(ask[id]) ? "" : ask[id] }));
}
/** What is chosen before the reader chooses: at most four, those whose answer is a fact or can be held against chance. */
export const first = topic => ({ word: ["sieve", "column", "silence", "steps"], words: ["sieve", "column", "steps"], phrase: ["formula", "sieve"], passage: ["absence", "vocabulary", "edges", "span"], passages: ["compare", "vocabulary", "absence"], "words-in-passage": ["sieve", "steps", "absence"], number: ["nth", "building"] })[topic.kind] || [];

/** The place a run points at, as a chapter: what the next method in a chain is asked about. */
export const LEADS = { column: "הפרק שבו המילה מרוכזת", silence: "הפרק שבו השתיקה מתחילה", sieve: "הפרק הראשון שבו המילה כתובה", nth: "הפרק שבו המספר נופל", formula: "הפרק שבו הנוסח נשבר" };
const chapterIn = place => { const line = String(place || "").split(",")[0]; return placeOf(line) >= 0 ? line : ""; };
export function leadOf(run) {
  const a = run?.answer; if (!a) return ""; if (run.tool === "where_dense") return a.total ? chapterIn(TORAH.concat(BOOKS.map(b => b.title)).some(t => a.densest[0].unit.startsWith(`${t} `)) ? a.densest[0].unit : `${run.args.text} ${a.densest[0].unit.replace(/^פרק /, "")}`) : "";
  return chapterIn(run.tool === "count_word" ? a.places?.list[0] : run.tool === "longest_silence" ? a.from : run.tool === "at_position" ? a.place : run.tool === "odd_one_out" ? a.words_in_most[0]?.lacking.list[0]?.place : "");
}
/** One after another: the first method finds a chapter, and the others are asked about that chapter. */
export async function chained({ topic, lead, then, text, rule, open, tell = () => {} }) {
  const start = offers(topic, { text, rule }).find(o => o.id === lead); if (!start?.fits) return { runs: [], chapter: "", lacks: start?.lacks };
  tell(start.runs[0]); const opening = { ...(await runTool(start.runs[0].tool, start.runs[0].args, open)), step: "lead" }, chapter = leadOf(opening); if (!chapter) return { runs: [opening], chapter: "" };
  const runs = [opening]; for (const o of offers({ ...topic, passages: [chapter] }, { text, rule })) { if (!then.includes(o.id) || !o.fits || o.id === "column") continue; for (const r of o.runs) { tell(r); runs.push({ ...(await runTool(r.tool, r.args, open)), step: "then" }); } }
  return { runs, chapter };
}
export async function together({ topic, chosen, text, rule, open, tell = () => {} }) {
  const runs = []; for (const o of offers(topic, { text, rule })) if (chosen.includes(o.id) && o.fits) for (const r of o.runs) { tell(r); runs.push(await runTool(r.tool, r.args, open)); }
  return { runs, chapter: "" };
}
/** Where several words, or words and methods, light the same chapter of the 929; against the same sets turned round the Tanakh, and corrected for the choice. */
let board = null; const chaptersFrom = tanakh => (board?.from === tanakh ? board : (board = { from: tanakh, chapters: chaptersOf([tanakh]) })).chapters;
/** One set lights the chapters; two or more meet, and only then is there something to hold against chance. `words` counts the words that were tried. */
export function met({ topic, lights = [], tanakh, rule = "prefixed", tried = 1 }) {
  const chapters = chaptersFrom(tanakh), written = w => research(chapters, w, rule)?.found.find(f => f.id === "sieve")?.places || [], sets = [...topic.words.map(w => ({ id: w, title: `״${w}״`, chapters: written(w) })), ...lights.map(id => ({ id, title: LIGHTS.find(l => l[0] === id)[1], chapters: [...lightsOf(id).keys()] }))], lit = new Set(sets.flatMap(s => s.chapters));
  if (sets.length < 2 || sets.some(s => !s.chapters.length)) return { sets, lit, where: [], both: new Set(), alone: true };
  const { where, usual, p } = meeting(sets.map(s => s.chapters)), choose = (n, k) => { let x = 1; for (let i = 0; i < k; i++) x = x * (n - i) / (i + 1); return x; }, ways = Math.max(1, tried) * choose(LIGHTS.length, lights.length);
  return { sets, lit, where, both: new Set(where), usual, p, ways, sure: Math.min(1, p * ways), more: where.length > usual };
}
/** The address of a run inside the laboratory of its own method, so that it can be opened, changed and repeated there. */
export function addressOf({ tool, method, args: a }) {
  const id = String(method || "").split(":")[1]; if (!id) return ""; const text = t => (/^ה?תנ/.test(t) ? "tanakh" : t === "התורה" ? "torah" : TORAH.includes(t) ? "torah" : t), q = { m: id, t: text(a.text), s: a.passage ? `v:${a.passage}` : TORAH.includes(a.text) ? `b${TORAH.indexOf(a.text)}` : "torah" };
  if (a.word) Object.assign(q, { w: a.word, r: a.rule || "prefixed" }); if (a.opener) Object.assign(q, { o: a.opener, i: a.next_word ? "2" : "1" }); if (a.unit) q.u = a.unit; if (tool === "at_position") q.n = a.n; if (tool === "divide_count") q.n = a.by; if (tool === "ways_to_target") q.n = a.target; if (a.other_passage) Object.assign(q, { t2: text(a.other_text), s2: `v:${a.other_passage}` }); return new URLSearchParams(q).toString();
}
