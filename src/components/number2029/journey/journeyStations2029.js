// The stations of a number's journey, built from what the number page has already loaded. A station exists only when there is material
// for it. This is a projection: it computes with the site's engine, stores nothing and is not a journeys engine.
// Station fields follow the approved journey stations (station_key, entity_type, entity_ref, label_key, selection), so a station can later
// be handed to the shared journeys layer as it is.
import { ALL, by, clean, method, shape, value } from "./journeyReading2029.js";
import { numberPageHref } from "../../../lib/research/numberPageAddress.js";

export const KINDS = Object.freeze({ mahut: "מהות", shita: "שיטות", gilui: "גילוי", makor: "מקור", sefer: "ספר", tzofen: "צופן", mimtza: "ממצא", nahar: "תיעוד", kesher: "קשרים" });
export const kindOf = (station) => station?.station_key?.split("-").at(-1);

const list = (x) => (Array.isArray(x) ? x : []);
const text = (x) => String(x ?? "").trim();
const NAMED = { "&quot;": "״", "&amp;": "&", "&#39;": "'", "&apos;": "'", "&nbsp;": " ", "&lt;": "<", "&gt;": ">" };
const plain = (x) => text(x).replace(/&(?:quot|amp|#39|apos|nbsp|lt|gt);/g, (m) => NAMED[m]).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff))).replace(/\s+/g, " ").trim();
const short = (x, n = 26) => (x.length <= n ? x : `${x.slice(0, n).replace(/\s+\S*$/, "")}…`);
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);

// Expressions that reach the number: the page's own order first, then the other methods. Every value is computed again here.
export function wordsOf({ value: v, expression, method: k, regularExpressions, families }) {
  const out = [], seen = new Set();
  const add = (phrase, key) => {
    const p = clean(phrase);
    if (!p || p.length > 33 || seen.has(p) || !method(key) || (p.includes(" ") && new Set(p.split(" ")).size === 1)) return;
    const s = shape(key, p);
    if (!s.ok || s.total !== v || s.groups.length < 2) return;
    seen.add(p); out.push({ phrase: p, k: key });
  };
  if (expression) { add(expression, method(k) ? k : "רגיל"); add(expression, "רגיל"); }
  for (const row of list(regularExpressions)) if (row?.verified !== false) add(row?.phrase, "רגיל");
  for (const family of list(families)) if (family?.method !== "רגיל") for (const row of list(family?.phrases)) add(row?.phrase ?? row, family.method);
  return out;
}

const sorted = (p) => [...p.replace(/ /g, "")].map((c) => ({ ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" })[c] || c).sort().join("");
const CROSS = ALL.map((m) => m.k).filter((k) => !["סידורי", "גדול", "מילוי דמילוי"].includes(k));

// Two expressions and every number both of them reach. Rearranged letters and shared words are left out: they agree by definition.
export function crossingOf(v, words) {
  const L = words.filter((x) => x.phrase.length < 17).slice(0, 24);
  const reach = L.map((x) => {
    const m = new Map();
    for (const k of CROSS) { const s = shape(k, x.phrase); if (s.ok && s.total > 20 && !m.has(s.total)) m.set(s.total, k); }
    return m.set(v, x.k);
  });
  let best = null;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i].phrase, b = L[j].phrase;
    if (sorted(a) === sorted(b) || a.split(" ").some((w) => b.split(" ").includes(w))) continue;
    const at = [...reach[i]].filter(([n]) => reach[j].has(n)).map(([n, k]) => [n, k, reach[j].get(n)]);
    // Expressions the page puts first are worth more than one more shared number far down the list.
    const score = Math.min(at.length, 5) * 40 + (i === 0 ? 90 : 0) - (i + j) * 12;
    if (at.length > 1 && (!best || score > best.score)) best = { a, b, score, at: at.sort((p, q) => (q[0] === v) - (p[0] === v) || p[0] - q[0]).slice(0, 5) };
  }
  return best;
}

// The topic that is really about this number comes first.
const topicOf = (v, topics) => list(topics).filter((t) => t?.slug && t?.title).map((t) => ({ t, z: (t.slug.split("-").includes(String(v)) ? 1e4 : 0) + (Number(list(t.numbers)[0]) === v ? 5e3 : 0) + (Number(t.meter_score) || 0) }))
  .sort((a, b) => b.z - a.z)[0]?.t || null;
const numbersOf = (v, t) => [...new Set([...list(t.highlight_numbers), ...list(t.numbers)].map(Number))].filter((n) => Number.isSafeInteger(n) && n > 0 && n !== v);

const DOCS = 8;
const docsOf = (media) => list(media).filter((m) => /^\d{4}-\d{2}-\d{2}/.test(m?.occurredAt || "") && (m.thumbUrl || m.imageUrl))
  .map((m) => ({ id: m.galleryImageId || m.mediaId, src: m.thumbUrl || m.imageUrl, on: m.occurredAt, t: short(plain(m.label), 60) })).sort((a, b) => (a.on < b.on ? -1 : 1)).slice(-DOCS);

// Links that are stored in the site's tree. Images, scales and system rows are not places to continue to.
export function linksOf(v, relations, topics) {
  const byNode = new Map(list(topics).map((t) => [t.node_id, t])), seen = new Set([String(v)]);
  const bins = { topic: [], number: [], phrase: [], post: [] };
  for (const row of list(relations)) {
    const q = row?.projection?.relations?.[0] || row, from = q?.from, to = q?.to;
    if (!from || !to || /scale|demand/.test(q.relationType || "")) continue;
    const far = from.type === "number" && text(from.label) === String(v) ? to : from;
    const name = plain(far.label);
    if (!name || seen.has(name)) continue;
    if (far.type === "number" && /^\d+$/.test(name)) bins.number.push({ type: "number", label: name, href: numberPageHref(name), say: "מספר ששמור בקשר" });
    else if (far.type === "convergence" || far.type === "topic") {
      const slug = byNode.get(far.id)?.slug;
      if (!slug) continue;
      bins.topic.push({ type: "topic", label: short(name), href: `/topic/${encodeURIComponent(slug)}`, size: 7, say: "ממצא שמור" });
    } else if (far.type === "entity" && clean(name) === name) {
      const s = shape("רגיל", name);
      if (!s.ok || (q.relationType === "equals" && s.total !== v)) continue;
      bins.phrase.push({ type: "phrase", label: name, stone: "ragil", href: numberPageHref(name), size: s.groups.length, say: `${s.total}, שמור בעץ` });
    } else if (far.type === "post" && /^\/post\//.test(far.href || "")) bins.post.push({ type: "topic", label: short(name), href: far.href, size: 5, say: "פוסט באתר" });
    else continue;
    seen.add(name);
  }
  // One of each in turn, so the first branches show every kind there is.
  const out = [];
  for (let i = 0; out.length < 24 && Object.values(bins).some((b) => b[i]); i++) for (const b of Object.values(bins)) if (b[i]) out.push(b[i]);
  return out;
}

const turnOf = (p, k, v) => ["מילוי", "רגיל", "ריבוע", "אתבש"].find((m) => m !== k && shape(m, p).ok && shape(m, p).total !== v) || null;
const FIGURES = {
  רגיל: (s) => { const g = s.groups.reduce((a, b) => (b.v > a.v ? b : a)); return `כל אות גדולה לפי הערך שלה.${s.groups.length > 1 ? ` הגדולה כאן היא ${g.c}, ${g.v} מתוך ${s.total.toLocaleString("en")}.` : ""}`; },
  מסתתר: (s) => `כל אות עומדת בגובה הערך שלה, והאבן היא ההפרש בינה לבין שכנתה. ההפרשים יחד הם ${s.total.toLocaleString("en")}.`,
  מילוי: (s) => { const g = s.groups.find((q) => q.text.length > 2) || s.groups[0]; return `כל אות נפתחת לשמה המלא. למשל, האות ${g.c} נכתבת ${g.text}, ולכן היא ${g.v.toLocaleString("en")}.`; },
  קדמי: () => "כל אות עומדת על כל האותיות שלפניה בא״ב, וסופרת את כולן. לחיצה על מגדל פותחת אותו.",
  גדול: (s) => { const g = s.groups.find((q) => q.v > q.base); return g ? `רק אות סופית גדלה. האות ${g.c} היא כאן ${g.v} במקום ${g.base}.` : "אין כאן אות סופית, ולכן המספר לא משתנה."; },
  אתבש: () => "הא״ב מתקפל לשניים, וכל אות מתחלפת באות שמולה.",
  אלבם: () => "הא״ב מסודר בגלגל, וכל אות מתחלפת באות שעומדת בדיוק ממולה.",
};
export const methodsOf = (p) => ALL.filter((m) => m.k !== "סידורי" && (m.k !== "גדול" || /[ךםןףץ]/.test(p)) && shape(m.k, p).ok);

const HEB = [["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"], ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"], ["", "ק", "ר", "ש", "ת"]];
const heb = (n) => {
  const tens = n % 100, s = HEB[2][Math.floor(n / 100)] + (tens === 15 ? "טו" : tens === 16 ? "טז" : HEB[1][Math.floor(tens / 10)] + HEB[0][tens % 10]);
  return s.length > 1 ? `${s.slice(0, -1)}״${s.slice(-1)}` : `${s}׳`;
};
export const cite = (ref) => { const m = /^(.*) (\d+):(\d+)$/.exec(text(ref)); return m && +m[2] < 500 && +m[3] < 500 ? `${m[1]} ${heb(+m[2])}, ${heb(+m[3])}` : text(ref); };

// input: { value, expression, method, regularExpressions, families, verses, topics, relations, mediaItems, ciphers, book }
export function numberJourneyStations(input) {
  const v = Number(input?.value), out = [];
  if (!Number.isSafeInteger(v) || v < 1) return out;
  const topic = topicOf(v, input.topics), numbers = topic ? numbersOf(v, topic) : [];
  // The reader's own expression opens the journey. Without one, the expression that names the number's topic, then the page's order.
  const words = wordsOf({ ...input, value: v }), title = topic ? ` ${clean(topic.title)} ` : "";
  const named = clean(input.expression) ? -1 : words.slice(0, 5).findIndex((x) => x.k === "רגיל" && title.includes(` ${x.phrase} `));
  if (named > 0) words.unshift(...words.splice(named, 1));
  const me = words[0];
  const add = (kind, entity_type, entity_ref, label_key, href, selection, data) => out.push({
    station_key: `st-${v}-${kind}`, entity_type, entity_ref: String(entity_ref), label_key, href, selection: { resultValue: v, ...selection }, data,
  });
  if (me) {
    add("mahut", "number", v, String(v), numberPageHref(v), { expression: me.phrase, method: me.k, focusKind: "expression" }, { others: words.slice(1) });
    const m = me.phrase.length < 31 && turnOf(me.phrase, me.k, v);
    if (m) add("shita", "phrase", me.phrase, me.phrase, numberPageHref(me.phrase), { expression: me.phrase, method: m, resultValue: value(m, me.phrase), focusKind: "expression" }, {});
    const x = crossingOf(v, words);
    if (x) add("gilui", "convergence", v, `${x.a} עם ${x.b}`, numberPageHref(v), { expression: x.a, crossingPartner: x.b, focusKind: "crossing" }, x);
  }
  // A lone ס or פ at the end marks a paragraph break. It is not a word of the verse, so a total that counts it is not the verse's.
  const verse = list(input.verses).filter((r) => !/ [ספ]$/.test(clean(r?.text))).find((r) => { const s = shape("רגיל", clean(r?.text)); return r?.ref && s.ok && s.total === v; });
  if (verse) add("makor", "verse", verse.ref, cite(verse.ref), numberPageHref(v), { expression: clean(verse.text), method: "רגיל", focusKind: "verse" }, { text: text(verse.text) });
  if (input.book) add("sefer", "book", "ahavat-torah", "אהבת תורה", input.book.href, { focusKind: "book" }, input.book);
  const cipher = list(input.ciphers).map((c) => ({ ...c, ragil: value("רגיל", clean(c.term)) })).sort((a, b) => (b.ragil === v) * 2 + (b.skip === v) - (a.ragil === v) * 2 - (a.skip === v))[0];
  if (cipher) add("tzofen", "cipher", cipher.slug, cipher.term, cipher.href, { expression: cipher.term, focusKind: "cipher" }, cipher);
  if (topic && numbers.length) add("mimtza", "topic", topic.slug, plain(topic.title), `/topic/${encodeURIComponent(topic.slug)}`, { focusKind: "topic" }, { subtitle: plain(topic.subtitle), numbers });
  const docs = docsOf(input.mediaItems);
  if (docs.length > 1) add("nahar", "media", v, `התיעודים של ${v}`, numberPageHref(v), { focusKind: "media" }, { docs });
  const links = linksOf(v, input.relations, input.topics);
  if (links.length > 1) add("kesher", "node", v, `הקשרים של ${v}`, numberPageHref(v), { focusKind: "tree" }, { links });
  return out;
}

const TIMES = ["", "", "פעמיים", "שלוש פעמים", "ארבע פעמים", "חמש פעמים"];
const DRAWN = 6;
// How a station looks and what it says: { art, picture, title, text, facts, more, read, turn }.
export function stationFace(station, chosen, form = "triangle") {
  const { selection: q, data: d } = station, v = q.resultValue, p = q.expression;
  const kind = kindOf(station);
  if (kind === "mahut") {
    const s = shape(q.method, p), n = d.others.length;
    // Readings of the same method first; a drawing holds six.
    const same = [...d.others.filter((x) => x.k === "רגיל"), ...d.others.filter((x) => x.k !== "רגיל")];
    // Short expressions stay readable on a phone. Long ones enter only when there are too few.
    const brief = same.filter((x) => x.phrase.length < 14).slice(0, DRAWN), items = brief.length > 2 ? brief : same.slice(0, 3);
    return {
      art: "weave", read: s, picture: { v, read: n ? null : s, from: n ? s : null, items }, title: `${v}, ${p}${by(q.method)}`, gem: { phrase: p, value: v, method: q.method },
      text: n ? `האותיות של ״${p}״ עוברות דרך ${v}, ויוצאות אל ${n === 1 ? "ביטוי אחד נוסף" : "ביטויים אחרים"} שמגיעים לאותו מספר.` : `${v} נפתח לאותיות של ״${p}״. עדיין אין באתר ביטוי נוסף שמגיע אליו.`,
    };
  }
  if (kind === "shita") {
    const k = chosen || q.method, s = shape(k, p);
    if (k === "ריבוע") {
      const square = form === "square", one = s.words.length === 1;
      const whole = one ? s.groups.length * value("רגיל", p) : 0;
      return {
        art: "steps", read: s, turn: { phrase: p, k }, picture: { read: s, square }, title: `${p}${by(k)} הוא ${s.total}`, gem: { phrase: p, value: s.total, method: k },
        forms: { now: form, list: [["triangle", "כמשולש"], ["square", "כריבוע שלם"]] },
        text: square
          ? `האותיות העמומות משלימות את הריבוע ואינן נספרות.${one ? ` יחד איתן המילה כתובה ${s.groups.length} פעמים, ${whole.toLocaleString("en")}.` : ""}`
          : `כל שורה מוסיפה אות אחת${one ? "" : ", וכל מילה מתחילה מחדש"}. סכום כל השורות הוא ${s.total.toLocaleString("en")}.`,
        more: { label: `לדף של ${s.total}`, href: numberPageHref(s.total) },
      };
    }
    // Seven methods have a shape of their own. An expression too long for it is read in the prism.
    if (FIGURES[k] && s.ok && s.groups.length <= 16) return { art: "figures", read: s, turn: { phrase: p, k }, picture: { read: s }, title: `${p}${by(k) || " ברגיל"} הוא ${s.total}`, gem: { phrase: p, value: s.total, method: k }, text: FIGURES[k](s), more: { label: `לדף של ${s.total}`, href: numberPageHref(s.total) } };
    return { art: "prism", read: s, turn: { phrase: p, k }, picture: { v: s.total, read: s }, title: `${p}${by(k) || " ברגיל"} הוא ${s.total}`, gem: { phrase: p, value: s.total, method: k }, text: `${method(k).how}. אותו ביטוי, מספר אחר.`, more: { label: `לדף של ${s.total}`, href: numberPageHref(s.total) } };
  }
  if (kind === "gilui") return {
    art: "strands", picture: d, title: `״${d.a}״ ו״${d.b}״ נפגשים ${TIMES[d.at.length]}`, text: "כל חוט הוא מספר ששניהם מגיעים אליו. זה שוויון מחושב, לא הוכחה לקשר.",
    facts: d.at.map(([n, a, b]) => `${n}: ${method(a).l}${a === b ? " בשניהם" : ` מול ${method(b).l}`}`),
  };
  if (kind === "makor") { const s = shape("רגיל", p); return { art: "codex", read: s, picture: { v, read: s }, title: station.label_key, text: `${d.text}. הפסוק כולו שווה ${v} ברגיל, והקריאה בו נשארת בידך.` }; }
  if (kind === "sefer") return {
    art: "leaf", picture: { ...d, v }, more: { label: "לפתוח בספר", href: d.href },
    title: d.form ? `האות ${d.form} ב${d.place}: ${v}` : `״אהבת תורה״ מונה ${v.toLocaleString("en")} שמות`,
    text: d.form ? `המחבר של ״אהבת תורה״ ספר כל אות${d.printed ? `, והדפיס כאן ${d.printed}` : ""}. עמוד ${d.page} בקובץ הסרוק. החיבור למספר הוא פירוש.` : `המחבר ספר כמה פעמים השם כתוב בכל חומש. חמש השורות יחד הן המספר. עמוד ${d.page} בקובץ הסרוק.`,
  };
  if (kind === "tzofen") return {
    art: "skip", picture: d, more: { label: "לדף הצופן", href: d.href }, title: `הצופן ״${d.term}״`,
    text: `${d.ragil === v ? `${d.term} הוא ${v}. ` : d.skip === v ? "המספר הוא הדילוג עצמו. " : `${v} נמצא בין המספרים ששמורים לצופן הזה. `}${d.skip === v ? "" : `בין אות לאות עוברים ${d.skip.toLocaleString("en")} אותיות${d.scope === "torah" ? " בתורה" : ""}. `}החיבור למספר הוא פירוש.`,
  };
  if (kind === "mimtza") return {
    art: "tree", title: station.label_key, more: { label: "לדף הממצא", href: station.href },
    picture: { root: String(v), links: d.numbers.slice(0, 16).map((n) => ({ type: "number", label: String(n), href: numberPageHref(n), say: "מספר ששמור באותו ממצא" })) },
    text: `${d.subtitle ? `${d.subtitle}. ` : ""}${count(d.numbers.length, "מספר אחד נוסף שמור", "מספרים נוספים שמורים")} באותו ממצא.`,
  };
  if (kind === "nahar") return { art: "river", endless: true, picture: { docs: d.docs }, title: station.label_key, text: "התמונות שבהן המספר נשמר, לפי התאריך הרשום להן." };
  if (kind === "kesher") return { art: "tree", picture: { root: String(v), links: d.links }, title: station.label_key, text: "כל ענף הוא קשר ששמור בעץ של האתר: ממצא, מספר, ביטוי או פוסט." };
  return null;
}
