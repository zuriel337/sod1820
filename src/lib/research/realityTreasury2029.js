// 337 · אוצר התיעודים לפי זמן — עדשת קריאה על אותם מקורות ציבוריים של הגלריות.
// אין מאגר, אין שכפול מדיה ואין כתיבה: קוראים את gallery_images/galleries שכבר מוצגים לציבור,
// משפחת מספרים נגזרת מקשתות ×10 הקיימות בעץ האחד, ונושאים מהתגיות הקיימות.
// חיבור לעץ אינו תנאי להצגה — תיעוד ציבורי מוצג גם בלי צומת.
import { galleryEditorialUpdate2029, isPublicSourceImage } from "./topicSourceContext.js";
import { gallerySourceHref2029 } from "./gallerySourceHref2029.js";

export const TREASURY_FAMILY_BASES_2029 = Object.freeze([14, 16]);

// נושאים שנשענים על תגיות קיימות. "core" = תגית או מילה מפורשת; "maybe" = הצעה לאישור בלבד.
export const TREASURY_TOPICS_2029 = Object.freeze([
  Object.freeze({ key: "lotto", title: "לוטו", tags: ["לוטו", "מספרי לוטו"],
    core: /לוטו|מפעל הפיס/u, maybe: /הגרלה|הגרלת|חיש.?גד|בפיס/u }),
  Object.freeze({ key: "aviation", title: "תעופה", tags: ["מטוס", "FZ1073", "Flydubai"],
    core: /מטוס|תעופה|טיסה|FZ1073/u, maybe: /נתב.ג|אל.על/u }),
]);

// קטגוריה = סוג התיעוד שכבר שמור בגלריות. לא מומצאות קטגוריות חדשות.
export const TREASURY_KINDS_2029 = Object.freeze([
  Object.freeze({ key: "gematria", title: "גימטריות" }),
  Object.freeze({ key: "hint", title: "רמזים" }),
]);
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
export function treasuryDate2029(row) {
  const authored = galleryEditorialUpdate2029(row?.name);
  if (authored) return { iso: authored.dateTime, year: authored.dateTime.slice(0, 4), label: dayLabel(authored.dateTime), basis: "תאריך העדכון שנכתב במקור" };
  const day = typeof row?.occurred_at === "string" ? row.occurred_at.slice(0, 10) : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return { iso: "", year: null, label: "", basis: null };
  const year = day.slice(0, 4);
  // source=update: occurred_at הוא תאריך האירוע לפי חוק זרם המציאות. בחומר ההיסטורי זה תאריך ארכיון בלבד.
  if (row.source === "update") return { iso: day, year, label: dayLabel(day), basis: "תאריך האירוע" };
  // בחומר ההיסטורי, תאריך שנגזר מתיקיית ההעלאה (תמיד ה־1 בחודש) אינו תאריך התיעוד ואף אינו מדויק כארכיון
  // (נמצאה הגרלה מ־2018 בתיקיית 2017/07). הוא לא מוצג ולא משמש לשנה.
  if (row.date_derived === "path" || day.endsWith("-01")) return { iso: "", year: null, label: "", basis: null };
  return { iso: day, year, label: dayLabel(day), basis: row.date_derived === "name" ? "תאריך משם הקובץ" : "תאריך בארכיון" };
}

export function buildTreasuryDocs2029({ gals = [], imgs = [], extras = [], galleryExtras = [] } = {}) {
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
      id: row.id, url: row.image_url, thumbUrl: row.thumb_url || null, href,
      name, description, source: row.source || null, kind: row.image_type || null,
      primaries: ints(row.primary_value), values: uniq([...ints(row.all_values), ...ints(row.related_values)]),
      tags: Array.isArray(extra.tags) ? extra.tags.filter((t) => typeof t === "string") : [],
      importance: Number.isFinite(extra.importance) ? extra.importance : 0,
      galleries: [{ wp: gallery.wp_gallery_id, name: gallery.name, type: meta.gallery_type || null }],
      anchors: uniq([...ints(meta.anchor_number), ...ints(meta.anchor_numbers)]),
      date: treasuryDate2029(row),
    };
    const seen = byUrl.get(next.url);
    if (!seen) { byUrl.set(next.url, next); continue; }
    // אותו קובץ בכמה גלריות = תיעוד אחד, עם כל ההופעות שלו.
    for (const key of ["primaries", "values", "tags", "anchors"]) seen[key] = uniq([...seen[key], ...next[key]]);
    if (!seen.galleries.some((g) => g.wp === gallery.wp_gallery_id)) seen.galleries.push(next.galleries[0]);
    seen.importance = Math.max(seen.importance, next.importance);
    if (next.date.basis === "תאריך העדכון שנכתב במקור" && seen.date.basis !== next.date.basis) seen.date = next.date;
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
  };
}

export const treasuryHasFilter2029 = (f) => !!(f.family || f.topic || f.number || f.year || f.gallery || f.kind || f.from || f.to || f.important || f.q);

// תאריך חדש קודם; תיעוד בלי תאריך בסוף.
const newestFirst = (a, b) => (a.date.iso && b.date.iso ? b.date.iso.localeCompare(a.date.iso) : a.date.iso ? -1 : b.date.iso ? 1 : 0)
  || a.id.localeCompare(b.id);

export function filterTreasury2029(docs, filters, { families = {} } = {}) {
  const family = filters.family ? families[filters.family] || [filters.family] : null;
  const topic = TREASURY_TOPICS_2029.find((t) => t.key === filters.topic) || null;
  const needle = filters.q.normalize("NFC").toLocaleLowerCase("he");
  const items = [], suggested = [];
  for (const doc of docs) {
    const byFamily = familyMatch2029(doc, family);
    if (!byFamily || (byFamily === "mentioned" && !filters.wide)) continue;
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

// שער: ספירות אמיתיות בלבד מהתיעודים שעברו את הסינון.
export function treasuryGate2029(items, cards = [], numbers = []) {
  const galleries = new Map();
  for (const doc of items) for (const g of doc.galleries) galleries.set(g.wp, { ...g, count: (galleries.get(g.wp)?.count || 0) + 1 });
  const years = items.map((d) => d.date.year).filter(Boolean).sort();
  const ids = new Set(items.map((d) => d.id));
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

async function loadFamilies(client, bases) {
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
  const [overview, extras, galleryExtras, families, cards] = await Promise.all([
    readOverview({ publicSourceOnly: true, client }),
    client.from("gallery_images").select(PUBLIC_EXTRA_FIELDS).eq("published", 1).eq("min_tier", 0)
      .not("curator_hidden", "is", true).or("importance.gte.4,tags.neq.{}").limit(1000),
    client.from("galleries").select("id,anchor_number,anchor_numbers,gallery_type").limit(1000),
    loadFamilies(client, bases),
    client.from("topic_cards_public").select("slug,title,numbers,image_ids").limit(500),
  ]);
  if (extras.error) throw extras.error;
  if (galleryExtras.error) throw galleryExtras.error;
  return {
    docs: buildTreasuryDocs2029({ gals: overview.gals, imgs: overview.imgs, extras: extras.data || [], galleryExtras: galleryExtras.data || [] }),
    families,
    cards: cards.error ? [] : cards.data || [],
    partial: overview.coverage?.partial === true,
  };
}
