// 337 · אוצר התיעודים לפי זמן — עדשת קריאה על אותם מקורות ציבוריים של הגלריות.
// אין מאגר, אין שכפול מדיה ואין כתיבה: קוראים את gallery_images/galleries שכבר מוצגים לציבור,
// משפחת מספרים נגזרת מקשתות ×10 הקיימות בעץ האחד, ונושאים מהתגיות הקיימות.
// חיבור לעץ אינו תנאי להצגה — תיעוד ציבורי מוצג גם בלי צומת.
import { isPublicSourceImage } from "./topicSourceContext.js";
import { gallerySourceHref2029 } from "./gallerySourceHref2029.js";

export const TREASURY_FAMILY_BASES_2029 = Object.freeze([14, 16]);

// נושאים שנשענים על תגיות קיימות. "core" = תגית או מילה מפורשת; "maybe" = הצעה לאישור בלבד.
export const TREASURY_TOPICS_2029 = Object.freeze([
  Object.freeze({ key: "lotto", title: "לוטו", tags: ["לוטו", "מספרי לוטו"],
    core: /לוטו|מפעל הפיס/u, maybe: /הגרלה|הגרלת|חיש.?גד|בפיס/u }),
  Object.freeze({ key: "aviation", title: "תעופה", tags: ["מטוס", "FZ1073", "Flydubai"],
    core: /מטוס|תעופה|טיסה|FZ1073/u, maybe: /נתב.ג|אל.על/u }),
]);

// נהר 16 מאושר. 14 ולוטו מועמדים לקבלה עד צפייה בפריוויו המשולב. כל נהר אחר הוא הצעה בלבד, עד אישור צוריאל.
export const TREASURY_RIVERS_2029 = Object.freeze({
  "family:16": Object.freeze({ approved: "/#river16" }), "family:14": Object.freeze({ candidate: true }), "topic:lotto": Object.freeze({ candidate: true }),
});
// true בפריוויו העולם, כדי שצוריאל יראה את המועמדים ויקבל אותם. false בחבילת השחרור: לציבור מוצע רק נהר שאושר.
export const TREASURY_SHOWS_CANDIDATES_2029 = true;
export const treasuryRiverOffered2029 = (key, candidates = TREASURY_SHOWS_CANDIDATES_2029) => candidates || Boolean(TREASURY_RIVERS_2029[key]?.approved);

// קטגוריה = סוג התיעוד שכבר שמור בגלריות. לא מומצאות קטגוריות חדשות.
export const TREASURY_KINDS_2029 = Object.freeze([
  Object.freeze({ key: "gematria", title: "גימטריות" }),
  Object.freeze({ key: "hint", title: "רמזים" }),
]);
// רק תמונות שאין תאריך בכותרת שלהן ויש תבנית תאריך בטקסט הקיים שלהן. קריאה בלבד, בלי הפעלת OCR.
const DATE_LIKE = "[0-9] *[./-] *[0-9]{1,2} *[./-] *[0-9]{2}";
const PUBLIC_EXTRA_FIELDS = "id,tags,importance";
const ints = (value) => (Array.isArray(value) ? value : [value]).filter(Number.isSafeInteger);
const uniq = (list) => [...new Set(list)];

export function familyFromEdges2029(base, edges = []) {
  const family = new Set([base]);
  for (let grew = true; grew;) {
    grew = false;
    for (const { a, b } of edges) if (family.has(a) && !family.has(b) && b > a) { family.add(b); grew = true; }
  }
  return [...family].sort((x, y) => x - y);
}

const dayLabel = (iso) => iso.split("-").reverse().join(".");
const NO_DATE = Object.freeze({ iso: "", year: null, label: "", basis: null, rank: 9 });
const dated = (iso, basis, rank) => ({ iso, year: iso.slice(0, 4), label: dayLabel(iso), basis, rank });
const DAY = String.raw`(\d{1,2})\s*[./\\-]\s*(\d{1,2})`;
const FULL_DATE = new RegExp(String.raw`(?<![\d.,:/\\-])${DAY}\s*[./\\-]\s*(\d{4}|\d{2})(?!\d|[.:/-]\d)`, "gu");
const HEADING = /^\s*(?:עדכון|עודכן)/u;

// כל התאריכים המלאים והתקינים בטקסט (יום/חודש/שנה), לפי סדר הופעתם. תאריך שאינו קיים בלוח נפסל.
export function writtenDates2029(text) {
  if (typeof text !== "string") return [];
  return [...text.matchAll(FULL_DATE)].flatMap((m) => {
    const iso = `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    const day = new Date(`${iso}T00:00:00Z`);
    const real = Number.isFinite(+day) && day.toISOString().slice(0, 10) === iso && iso >= "2010" && iso < "2100";
    return real ? [{ iso, start: m.index, end: m.index + m[0].length }] : [];
  });
}

// תאריך שמופיע בתוך התמונה, רק כשהוא יחיד. "חבר מתאריך" הוא תאריך ההצטרפות של גולש בפורום, לא של התיעוד.
export function imageDate2029(ocrText) {
  if (typeof ocrText !== "string") return null;
  const text = ocrText.replace(/\\n/g, "\n");
  const days = new Set(writtenDates2029(text).filter((d) => !/חבר/u.test(text.slice(Math.max(0, d.start - 18), d.end + 18))
    && !/הודעות|מדרגים|נקודות/u.test(text.slice(d.end, d.end + 45))).map((d) => d.iso));
  return days.size === 1 ? [...days][0] : null;
}

// "עדכון 25/3/2020 התקבלו 4 מסרים": הכותרת נכתבה על התמונה הראשונה וחלה על N התמונות שלה.
// רק כשהכמות כתובה, רק באותה גלריה, ורק על תמונות בלי כותרת משלהן. תיקיית ההעלאה משמשת כאן רק לפסילה:
// תמונה שהועלתה בתקופה אחרת היא חומר ישן שצורף לעדכון, והכותרת אינה התאריך המקורי שלה.
const SAME_PERIOD = 62 * 864e5;
export function headingDates2029(imgs = []) {
  const found = new Map(), byGallery = new Map();
  for (const row of imgs) if (Number.isFinite(row?.ordering)) byGallery.set(row.gallery_id, [...(byGallery.get(row.gallery_id) || []), row]);
  for (const rows of byGallery.values()) {
    let iso = null, last = -1;
    for (const row of rows.sort((a, b) => a.ordering - b.ordering)) {
      const name = typeof row.name === "string" ? row.name.trim() : "";
      if (!name) { if (iso && row.ordering <= last && Math.abs(Date.parse(iso) - Date.parse(row.occurred_at)) <= SAME_PERIOD) found.set(row.id, iso); continue; }
      const own = writtenDates2029(name)[0];
      const count = Number(name.match(/(\d{1,2})\s*(?:תמונות|מסרים|רמזים)/u)?.[1] || 0);
      if (own) { iso = own.iso; last = row.ordering + count - 1; } else if (HEADING.test(name)) iso = null;
    }
  }
  return found;
}

// התאריך שצוריאל רשם קודם לכול: בכותרת, בראש התיאור או בראש התמונה. תאריך תיקיית ההעלאה, מועד הקליטה ומועד
// ההוספה לזרם אינם תאריך של תיעוד ולעולם לא מוצגים. לכל תאריך נשמר המקור שלו.
export function treasuryDate2029(row, { ocrText = null, heading = null } = {}) {
  const title = writtenDates2029(row?.name)[0];
  if (title) return dated(title.iso, "התאריך שנרשם בכותרת", 1);
  const described = writtenDates2029(typeof row?.description === "string" ? row.description.slice(0, 48) : "")[0];
  if (described) return dated(described.iso, "התאריך שנרשם בראש התיאור", 2);
  // source=update: occurred_at הוא תאריך האירוע לפי חוק זרם המציאות, אלא אם נגזר מתיקיית ההעלאה.
  const day = typeof row?.occurred_at === "string" ? row.occurred_at.slice(0, 10) : "";
  if (row?.source === "update" && row.date_derived !== "path" && /^\d{4}-\d{2}-\d{2}$/.test(day)) return dated(day, "תאריך האירוע", 3);
  const inside = imageDate2029(ocrText);
  if (inside) return { ...dated(inside, "תאריך שמופיע בתוך התמונה", 4), inImage: true };
  if (heading) return dated(heading, "התאריך שנרשם בכותרת העדכון של קבוצת התמונות", 5);
  // "עדכון 19.6": היום והחודש נרשמו, השנה לא. מציגים בדיוק מה שנרשם ולא משלימים שנה.
  const partial = HEADING.test(row?.name || "") && new RegExp(`${DAY}(?![\\d./-])`, "u").exec(row.name);
  if (partial && Number(partial[1]) <= 31 && Number(partial[2]) <= 12)
    return { ...NO_DATE, label: `${partial[1].padStart(2, "0")}.${partial[2].padStart(2, "0")}`, basis: "היום והחודש נרשמו בכותרת, השנה לא נרשמה", rank: 6 };
  return NO_DATE;
}

export function buildTreasuryDocs2029({ gals = [], imgs = [], extras = [], galleryExtras = [], ocr = [] } = {}) {
  const ocrText = new Map(ocr.map((row) => [row.id, row.ocr_text]));
  const headings = headingDates2029(imgs);
  const moreImage = new Map(extras.map((row) => [row.id, row]));
  const moreGallery = new Map(galleryExtras.map((row) => [row.id, row]));
  const galleries = new Map(gals.filter((g) => g?.id && gallerySourceHref2029(g.wp_gallery_id)).map((g) => [g.wp_gallery_id, g]));
  const byUrl = new Map();
  for (const row of imgs) {
    if (!isPublicSourceImage(row)) continue;
    const gallery = galleries.get(row.wp_gallery_id);
    if (!gallery || row.gallery_id !== gallery.id) continue;
    const href = gallerySourceHref2029(gallery.wp_gallery_id, row.id);
    if (!href) continue;
    const extra = moreImage.get(row.id) || {};
    const meta = moreGallery.get(gallery.id) || {};
    const name = typeof row.name === "string" ? row.name : "";
    const description = typeof row.description === "string" ? row.description : "";
    const next = {
      id: row.id, ids: [row.id], url: row.image_url, thumbUrl: row.thumb_url || null, href,
      name, description, source: row.source || null, kind: row.image_type || null,
      primaries: ints(row.primary_value), values: uniq([...ints(row.all_values), ...ints(row.related_values)]),
      tags: Array.isArray(extra.tags) ? extra.tags.filter((t) => typeof t === "string") : [],
      importance: Number.isFinite(extra.importance) ? extra.importance : 0,
      galleries: [{ wp: gallery.wp_gallery_id, name: gallery.name, type: meta.gallery_type || null }],
      anchors: uniq([...ints(meta.anchor_number), ...ints(meta.anchor_numbers)]),
      date: treasuryDate2029(row, { ocrText: ocrText.get(row.id), heading: headings.get(row.id) }),
    };
    const seen = byUrl.get(next.url);
    if (!seen) { byUrl.set(next.url, next); continue; }
    // אותו קובץ בכמה גלריות = תיעוד אחד, עם כל ההופעות שלו.
    for (const key of ["ids", "primaries", "values", "tags", "anchors"]) seen[key] = uniq([...seen[key], ...next[key]]);
    if (!seen.galleries.some((g) => g.wp === gallery.wp_gallery_id)) seen.galleries.push(next.galleries[0]);
    seen.importance = Math.max(seen.importance, next.importance);
    // המקור החזק יותר קובע; בין שני רישומים שווים נשמר המוקדם, כי הוא המקורי.
    if (next.date.rank < seen.date.rank || (next.date.rank === seen.date.rank && next.date.iso < seen.date.iso)) seen.date = next.date;
    seen.name = seen.name || next.name;
    seen.description = seen.description || next.description;
  }
  return [...byUrl.values()];
}

export function familyMatch2029(doc, family) {
  if (!family?.length) return "core";
  const set = new Set(family);
  const tagged = doc.tags.some((tag) => set.has(Number(tag)) || family.some((n) => tag === `משפחת ${n}`));
  if (tagged || doc.primaries.some((n) => set.has(n)) || doc.anchors.some((n) => set.has(n))) return "core";
  return doc.values.some((n) => set.has(n)) ? "mentioned" : null;
}

export function topicMatch2029(doc, topic) {
  if (!topic) return "core";
  const text = `${doc.name} ${doc.description}`;
  if (doc.tags.some((tag) => topic.tags.includes(tag)) || topic.core.test(text)) return "core";
  return topic.maybe.test(text) ? "suggested" : null;
}

export function treasuryFilters2029(search = "") {
  const p = new URLSearchParams(search);
  const int = (key) => (/^\d{1,9}$/.test(p.get(key) || "") ? Number(p.get(key)) : null);
  const day = (key) => (/^\d{4}-\d{2}-\d{2}$/.test(p.get(key) || "") ? p.get(key) : null);
  return {
    family: int("family"),
    topic: TREASURY_TOPICS_2029.some((t) => t.key === p.get("topic")) ? p.get("topic") : null,
    card: /^[\p{L}\p{N}_-]{1,120}$/u.test(p.get("card") || "") ? p.get("card") : null,
    number: int("number"),
    year: /^(\d{4}|none)$/.test(p.get("year") || "") ? p.get("year") : null,
    gallery: int("gallery"),
    kind: TREASURY_KINDS_2029.some((k) => k.key === p.get("kind")) ? p.get("kind") : null,
    from: day("from"),
    to: day("to"),
    important: p.get("important") === "1",
    wide: p.get("wide") === "1",
    q: (p.get("q") || "").slice(0, 120).trim(),
    view: p.get("view") === "river" ? "river" : "years",
    // התיעוד הפתוח והמספר שבמוקד: מקום בתוך האוצר, לא סינון.
    doc: /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(p.get("doc") || "") ? p.get("doc") : null,
    focus: int("focus"),
    // תחנה פתוחה בנהר המאושר (רישום קיים של נהר 16)
    hint: /^\d{1,2}$/.test(p.get("hint") || "") ? Number(p.get("hint")) : null,
  };
}

// הבחירות שבחלונית המתקדמת. השערים והתצוגה אינם נספרים: הם גלויים תמיד.
export const treasuryAdvancedCount2029 = (f) => [f.number, f.q, f.important, f.year, f.kind, f.gallery, f.from || f.to, f.family && f.wide].filter(Boolean).length;
export const treasuryHasFilter2029 = (f) => !!(f.family || f.topic || f.card || f.number || f.year || f.gallery || f.kind || f.from || f.to || f.important || f.q);

// תאריך חדש קודם; תיעוד בלי תאריך בסוף.
const newestFirst = (a, b) => (a.date.iso && b.date.iso ? b.date.iso.localeCompare(a.date.iso) : a.date.iso ? -1 : b.date.iso ? 1 : 0)
  || a.id.localeCompare(b.id);

export function filterTreasury2029(docs, filters, { families = {}, cards = [] } = {}) {
  const family = filters.family ? families[filters.family] || [filters.family] : null;
  const topic = TREASURY_TOPICS_2029.find((t) => t.key === filters.topic) || null;
  const card = filters.card ? new Set(cards.find((c) => c.slug === filters.card)?.image_ids || []) : null;
  const needle = filters.q.normalize("NFC").toLocaleLowerCase("he");
  const items = [], suggested = [];
  for (const doc of docs) {
    const byFamily = familyMatch2029(doc, family);
    if (!byFamily || (byFamily === "mentioned" && !filters.wide)) continue;
    if (card && !doc.ids.some((id) => card.has(id))) continue;
    if (filters.number != null && !familyMatch2029(doc, [filters.number])) continue;
    if (filters.year && (doc.date.year || "none") !== filters.year) continue;
    if (filters.gallery && !doc.galleries.some((g) => g.wp === filters.gallery)) continue;
    if (filters.important && doc.importance < 4) continue;
    if (filters.kind && doc.kind !== filters.kind) continue;
    // טווח תאריכים מחזיר רק תיעודים שיש להם תאריך מאומת.
    if ((filters.from || filters.to) && (!doc.date.iso || (filters.from && doc.date.iso < filters.from) || (filters.to && doc.date.iso > filters.to))) continue;
    if (needle && !`${doc.name} ${doc.description} ${doc.tags.join(" ")} ${doc.galleries.map((g) => g.name).join(" ")}`
      .normalize("NFC").toLocaleLowerCase("he").includes(needle)) continue;
    const byTopic = topicMatch2029(doc, topic);
    if (!byTopic) continue;
    (byTopic === "suggested" ? suggested : items).push(doc);
  }
  return { items: items.sort(newestFirst), suggested: suggested.sort(newestFirst), family };
}

export function treasuryYears2029(items) {
  const years = new Map();
  for (const doc of items) {
    const key = doc.date.year || "";
    if (!years.has(key)) years.set(key, []);
    years.get(key).push(doc);
  }
  return [...years].map(([year, docs]) => ({ year: year || null, docs }))
    .sort((a, b) => (a.year && b.year ? b.year.localeCompare(a.year) : a.year ? -1 : 1));
}

// הפנים של תיעוד: ערך אחד בלבד. בתוך משפחה — ערך מהמשפחה; אחרת הערך הראשי השמור.
export function treasuryFace2029(doc, family) {
  if (family?.length) {
    const hit = family.find((n) => doc.primaries.includes(n)) ?? family.find((n) => doc.values.includes(n)) ?? family.find((n) => doc.anchors.includes(n));
    if (hit != null) return hit;
  }
  return doc.primaries[0] ?? null;
}

// השם של טופיק בלי המספר שלו: המספר מוצג לבד, על המדליון.
export const topicShortName2029 = (title) => title.replace(/^\d+\s*[—–]\s*/u, "").replace(/\s*[—–·]\s*\d[\d\s·→]*$/u, "");

// הטופיקים הקיימים שיש להם תיעודים באוצר, לפי הקשרים השמורים בטופיק עצמו. הפנים: המספר של הטופיק והשם בלי המספר.
export function treasuryTopicGates2029(docs, cards = []) {
  const owner = new Map(docs.flatMap((doc) => doc.ids.map((id) => [id, doc.id])));
  return cards.map((card) => ({
    slug: card.slug, title: card.title, value: card.numbers?.[0] ?? null,
    short: topicShortName2029(card.title),
    count: new Set((card.image_ids || []).map((id) => owner.get(id)).filter(Boolean)).size,
  })).filter((gate) => gate.count > 0).sort((a, b) => b.count - a.count || a.short.localeCompare(b.short, "he"));
}

// שער: ספירות אמיתיות בלבד מהתיעודים שעברו את הסינון.
export function treasuryGate2029(items, cards = [], numbers = []) {
  const galleries = new Map();
  for (const doc of items) for (const g of doc.galleries) galleries.set(g.wp, { ...g, count: (galleries.get(g.wp)?.count || 0) + 1 });
  const years = items.map((d) => d.date.year).filter(Boolean).sort();
  const ids = new Set(items.flatMap((d) => d.ids));
  const topics = cards.map((card) => ({ slug: card.slug, title: card.title,
    shared: (card.image_ids || []).filter((id) => ids.has(id)).length,
    byNumber: numbers.length > 0 && (card.numbers || []).some((n) => numbers.includes(n)) }))
    .filter((card) => card.shared > 0 || card.byNumber)
    .sort((a, b) => b.shared - a.shared || a.title.localeCompare(b.title, "he")).slice(0, 6);
  return {
    documents: items.length,
    galleries: [...galleries.values()].sort((a, b) => b.count - a.count),
    from: years[0] || null, to: years.at(-1) || null,
    topics,
  };
}

export async function loadFamilies2029(client, bases) {
  const families = {};
  const numberIds = new Map();
  const { data: nodes, error } = await client.from("nodes").select("id,label").eq("type", "number")
    .in("label", bases.flatMap((b) => [b, b * 10, b * 100, b * 1000]).map(String));
  if (error) throw error;
  for (const node of nodes || []) numberIds.set(node.id, Number(node.label));
  const ids = [...numberIds.keys()];
  const { data: edges, error: edgeError } = ids.length ? await client.from("edges").select("from_node,to_node")
    .in("relation_type", ["scale_x10", "zero_scale"]).in("from_node", ids).in("to_node", ids) : { data: [] };
  if (edgeError) throw edgeError;
  const pairs = (edges || []).map((e) => ({ a: numberIds.get(e.from_node), b: numberIds.get(e.to_node) }));
  for (const base of bases) families[base] = familyFromEdges2029(base, pairs);
  return families;
}

export async function loadTreasury2029({ client, readOverview, bases = TREASURY_FAMILY_BASES_2029 }) {
  const [overview, extras, galleryExtras, families, cards, ocr] = await Promise.all([
    readOverview({ publicSourceOnly: true, client }),
    client.from("gallery_images").select(PUBLIC_EXTRA_FIELDS).eq("published", 1).eq("min_tier", 0)
      .not("curator_hidden", "is", true).or("importance.gte.4,tags.neq.{}").limit(1000),
    client.from("galleries").select("id,anchor_number,anchor_numbers,gallery_type").limit(1000),
    loadFamilies2029(client, bases),
    client.from("topic_cards_public").select("slug,title,numbers,image_ids").limit(500),
    client.from("gallery_images").select("id,ocr_text").eq("published", 1).eq("min_tier", 0).not("curator_hidden", "is", true)
      .filter("ocr_text", "match", DATE_LIKE).or(`name.is.null,name.not.match."${DATE_LIKE}"`).limit(1000),
  ]);
  if (extras.error) throw extras.error;
  if (galleryExtras.error) throw galleryExtras.error;
  return {
    docs: buildTreasuryDocs2029({ gals: overview.gals, imgs: overview.imgs, extras: extras.data || [], galleryExtras: galleryExtras.data || [],
      ocr: ocr.error ? [] : ocr.data || [] }),
    families,
    cards: cards.error ? [] : cards.data || [],
    partial: overview.coverage?.partial === true,
  };
}
