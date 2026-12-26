// Royal Journeys · the living World as material for a journey (337).
// Pure functions only. The readers live with their owners (World, community, 14a); this file turns what they return,
// at the moment it is read, into material a person can pick and into stations. Nothing here is a list or a copy:
// a topic, finding, picture or researcher that the World adds tomorrow arrives through the same reader tomorrow.
import { makeStation, stationHref, isPublicStationType, cleanPickedFrom, journeyHref } from "./journeyModel2029.js";
import { isGatedStationType } from "./journeyGate2029.js";
import { publicCreditName } from "../publicIdentity.js";

// The groups a person sees when a topic opens, in this order. `source` names who feeds the group; `waits` names
// the package it still depends on, so the studio can say plainly what is not connected yet instead of hiding it.
export const MATERIAL_GROUPS = Object.freeze([
  { id: "findings", label: "ממצאים", source: "world-findings" },
  { id: "media", label: "תמונות", source: "world-media" },
  { id: "videos", label: "סרטונים", source: "videos", waits: "קורא סרטונים ציבוריים לפי מספר (בעל הווידאו)" },
  { id: "gematria", label: "גימטריות", source: "number-lookup" },
  { id: "ciphers", label: "צפנים", source: "public-ciphers" },
  { id: "posts", label: "פוסטים", source: "world-findings" },
  { id: "books", label: "ספרים", source: "books", waits: "קורא קטעי ספר ציבוריים לפי מספר (סשן הספרים)" },
  { id: "researchers", label: "חוקרים ותרומות", source: "world-people" },
  { id: "events", label: "אירועים", source: "world-topic-live", waits: "topicLive2029 (סשן העולם)" },
  { id: "tree", label: "העץ האחד", source: "world-topic-live", waits: "topicLive2029 (סשן העולם)" },
  { id: "journeys", label: "מסעות קיימים", source: "journeys-library", waits: "14א (library_v1)" },
  { id: "topics", label: "טופיקים קשורים", source: "world-topics" },
]);
const GROUP_ORDER = new Map(MATERIAL_GROUPS.map((g, i) => [g.id, i]));
const NEW_DAYS = 30;

const text = (v) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim());
const day = (v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);
const uuidOf = (v) => (/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(text(v)) || [])[1] || null;
// A continued journey is carried as a source station that points at it; everything else keeps its own type.
const stationTypeOf = (type) => (type === "journey" ? "source" : type);
const isNewDate = (date, now) => Boolean(date) && (now - Date.parse(date)) / 864e5 <= NEW_DAYS;

// One item of material. `key` is the station identity (type + ref), so the same thing never enters a journey twice.
// `gated`: a cipher or a researcher. It enters a personal journey now, and a public one only through the source gate
// (journeyGate2029), once the owner approves that gate. `privateOnly`: a type that never enters a public journey.
function item(group, { type, ref, title, href = null, date = null, mark, chosen = false, credit = null, extra = null, privateOnly = false }, now) {
  const r = text(ref);
  if (!r) return null;
  const t = stationTypeOf(type), gated = isGatedStationType(t);
  return { group, key: `${type}:${r}`, type, ref: r, title: text(title) || r, href, date: day(date), mark, chosen: Boolean(chosen),
    isNew: isNewDate(day(date), now), credit: text(credit) || null, extra, gated, privateOnly: privateOnly || (!gated && !isPublicStationType(t)) };
}

// The shared time of a gematria (World's gematriaTime2029, injected): timeless, "now" (this year) or another year. It is a
// mark, never a filter: a journey about the past keeps its old gematrias, marked with their year.
function timeMark(timeOf, phrase) {
  if (typeof timeOf !== "function") return null;
  try {
    const t = timeOf(phrase);
    return t && t.kind ? { kind: t.kind, label: t.label || null, ahead: Boolean(t.ahead) } : null;
  } catch { return null; }
}

/**
 * The material of one topic (or of a number), from whatever the live readers returned this time.
 * `world` is readNumberWorldMaterial's result, `phrases` the canonical lookup, `live` the World's topic reader when it is on main.
 * Every group carries its coverage: "live" (read now from its owner), "waiting" (its owner's package is not on main) or "empty".
 */
export function buildTopicMaterial({ topic = null, root = null, world = null, phrases = [], live = null, journeys = null, ciphers = null,
  videos = null, books = null, timeOf = null, now = Date.now() } = {}) {
  const chosenFindings = new Set((Array.isArray(topic?.findings) ? topic.findings : []).map((f) => text(f?.id ?? f)));
  const people = new Map((world?.people || []).map((p) => [p.slug, p]));
  const groups = Object.fromEntries(MATERIAL_GROUPS.map((g) => [g.id, []]));
  const add = (group, value) => { const one = value && item(group, value, now); if (one && !groups[group].some((x) => x.key === one.key)) groups[group].push(one); };

  for (const f of world?.findings || []) add("findings", { type: "source", ref: f.sourceRef || f.id, title: f.title, href: f.sourceHref || null,
    date: f.sourceCreatedAt || f.createdAt, mark: "research", chosen: chosenFindings.has(text(f.id)), credit: people.get(f.researcher)?.name });
  for (const m of world?.media || []) add("media", { type: "image", ref: uuidOf(m.id) || m.id, title: m.title, href: m.href, date: m.createdAt, mark: "source" });
  for (const v of videos?.items || []) add("videos", { type: "video", ref: v.public_id || v.id, title: v.title, href: v.href || null, date: v.first_seen_at || v.date, mark: "source", credit: v.credit });
  for (const p of phrases || []) add("gematria", { type: "phrase", ref: p.phrase, title: p.phrase, mark: "verified", credit: p.credit,
    extra: { expression: p.phrase, method: p.method || "רגיל", value: Number(p.value ?? root) || null, time: timeMark(timeOf, p.phrase) } });
  // Public ciphers by number (fetchPublicLibrary2029 codes, anchor), and the World's living topic when it is on main.
  // The guest address of a cipher is /codes/<slug>; the credit is the public one the library already computed.
  for (const c of [...(ciphers?.items || []), ...(live?.ciphers || [])]) add("ciphers", { type: "cipher", ref: c.slug || c.id, title: c.title || c.term || c.search_term,
    href: c.href || (c.slug ? `/codes/${encodeURIComponent(c.slug)}` : null), date: c.publishedAt || c.created_at, mark: "source", credit: publicCreditName(c.author ?? c.author_name) || null });
  for (const b of books?.items || []) add("books", { type: "book", ref: b.ref || b.id, title: b.title, href: b.href || null, date: b.date, mark: "source", credit: b.credit });
  for (const p of [...(live?.posts || []), ...(world?.imprecisePosts || [])]) add("posts", { type: "post", ref: p.slug || p.id, title: p.title, href: p.href || null, date: p.date, mark: "source" });
  for (const p of world?.people || []) add("researchers", { type: "person", ref: p.slug, title: p.name || p.displayName || p.slug, href: p.href || null, mark: "source" });
  for (const n of live?.tree || []) add(n.type === "event" ? "events" : "tree", { type: n.type === "event" ? "event" : "node", ref: n.id, title: n.label,
    date: n.date || null, mark: "source", extra: { relation: n.relation, nodeType: n.type, hebrewDate: n.hebrew_date || null } });
  for (const j of journeys?.items || []) add("journeys", { type: "journey", ref: j.slug, title: j.title, href: `/journeys/${encodeURIComponent(j.slug)}${j.station_key ? `#station-${j.station_key}` : ""}`,
    date: j.published_at, mark: "research", extra: { stationKey: j.station_key || null, stations: j.station_count } });
  for (const t of [...(world?.topics || []), ...(world?.ordinaryTopics || []), ...(live?.topics || [])]) {
    const slug = t.slug || (/^\/topic\/([^/?#]+)/.exec(t.href || "") || [])[1];
    if (slug && slug !== topic?.slug) add("topics", { type: "topic", ref: decodeURIComponent(slug), title: t.title, href: `/topic/${slug}`, date: t.createdAt, mark: "research" });
  }
  // Newest first inside a group, the topic's own chosen ones before them.
  for (const list of Object.values(groups)) list.sort((a, b) => (b.chosen - a.chosen) || String(b.date || "").localeCompare(String(a.date || "")));

  const coverage = Object.fromEntries(MATERIAL_GROUPS.map((g) => {
    const fed = g.source === "world-topic-live" ? Boolean(live) : g.source === "journeys-library" ? Boolean(journeys) : g.source === "world-media" ? Boolean(world) || Boolean(live)
      : g.source === "public-ciphers" ? Boolean(ciphers) || Boolean(live) : g.source === "videos" ? Boolean(videos) : g.source === "books" ? Boolean(books)
      : g.source === "number-lookup" ? Array.isArray(phrases) : g.source ? Boolean(world) : false;
    return [g.id, !fed ? "waiting" : groups[g.id].length ? "live" : "empty"];
  }));
  return { topic: topic ? { slug: topic.slug, title: text(topic.title), numbers: topic.numbers || [] } : null, root, groups, coverage,
    pendingReview: world?.needingReview === true };
}

/** A picked item becomes a station. Material that the public journey cannot carry (a person, a cipher) stays for a personal journey. */
export function materialToStation(m, { house } = {}) {
  if (!m) return null;
  const base = { house, mark: m.mark };
  if (m.type === "phrase") return makeStation({ ...base, type: "phrase", ref: m.ref, label: m.title,
    selection: { expression: m.extra?.expression || m.ref, method: m.extra?.method || "רגיל", ...(m.extra?.value && { resultValue: m.extra.value }), focusKind: "expression" },
    href: stationHref({ type: "phrase", ref: m.ref, value: m.extra?.value }), art: "letters" });
  const art = { image: "frame", video: "frame", source: "stars", post: "page", topic: "page", node: "stars", journey: "gate", number: "gate",
    cipher: "stars", person: "page", book: "page", event: "page" }[m.type];
  return makeStation({ ...base, type: stationTypeOf(m.type), ref: m.ref, label: m.title, href: m.href || stationHref({ type: m.type, ref: m.ref }), art });
}

// ---- Picking one station into a journey of the reader's own (one station model, ZURIEL 25.12.2026).
// The station keeps what it is, gets a new key (makeStation is given none) and says where it was picked (picked_from).
// A cipher or person station is marked gated: before any public journey it passes journeyGate2029.stationGate.
const picked = (station, from, extra = {}) => (station && from ? { ok: true, station, ...extra } : { ok: false, error: "source_not_allowed" });
const AUTO_ART = { number: "gate", phrase: "letters", convergence: "stars", verse: "page", book: "page", cipher: "stars", topic: "page", node: "stars" };

/**
 * A station of an automatic journey (a number page, a cipher, a book, a topic, the World...) picked alone.
 * The documentation station gathers several gallery records: the reader picks one, and the station is that record, with the
 * gallery's own id and its exact address.
 */
export function pickFromAutoStation(auto, { source, ref, href = null, doc = null, house } = {}) {
  if (!auto?.entity_type) return { ok: false, error: "station_missing" };
  const from = cleanPickedFrom({ source, ref, station_key: auto.station_key, href });
  if (auto.entity_type === "media") {
    if (!doc?.id) return { ok: false, error: "pick_one_document" };
    const type = doc.kind === "video" ? "video" : "image";
    return picked(makeStation({ type, ref: doc.id, label: doc.label || doc.t || "תיעוד", href: doc.href || null, art: "frame", mark: "source", house, pickedFrom: from }), from);
  }
  const s = makeStation({ type: auto.entity_type, ref: auto.entity_ref, label: auto.label_key, href: auto.href, selection: auto.selection,
    art: AUTO_ART[auto.entity_type], house, pickedFrom: from });
  return picked(s, from, { gated: isGatedStationType(auto.entity_type) });
}

/** A station of a published or official journey, picked alone: a new key, and the journey's own station key as the reference. */
export function pickFromJourneyStation(station, { slug, house } = {}) {
  if (!station?.entity_type || !slug) return { ok: false, error: "station_missing" };
  const from = cleanPickedFrom({ source: "journey", ref: slug, station_key: station.station_key,
    href: station.station_key ? `${journeyHref(slug)}#station-${encodeURIComponent(station.station_key)}` : journeyHref(slug) });
  const s = makeStation({ type: station.entity_type, ref: station.entity_ref, label: station.label_key, href: station.href, selection: station.selection,
    art: station.representation?.art, mark: station.representation?.mark, house, pickedFrom: from });
  return picked(s, from, { gated: isGatedStationType(station.entity_type) });
}

/** Material from any other place, through materialToStation, with the place it was picked. */
export function pickMaterial(m, { source, house } = {}) {
  if (!m) return { ok: false, error: "material_missing" };
  const from = cleanPickedFrom({ source, ref: m.ref, href: m.href });
  const s = from && materialToStation(m, { house });
  return picked(s && { ...s, picked_from: from }, from, { gated: isGatedStationType(s?.entity_type) });
}

/** The person picked things by hand: the journey keeps the World's order of kinds, and time inside a kind runs forward. */
export function composeFromPicks(picks = [], { numbers = [], house } = {}) {
  const ordered = [...picks].filter(Boolean).sort((a, b) => (GROUP_ORDER.get(a.group) - GROUP_ORDER.get(b.group))
    || String(a.date || "9").localeCompare(String(b.date || "9")));
  const gates = numbers.filter((n) => Number.isSafeInteger(n) && n > 0).map((n) => makeStation({ type: "number", ref: String(n), label: String(n),
    href: stationHref({ type: "number", ref: n }), mark: "verified", art: "gate", house }));
  return [...gates, ...ordered.map((m) => materialToStation(m, { house }))].filter(Boolean);
}

/** A whole journey proposed from the material: a few of each kind, chosen and new first. The person keeps or drops each one. */
export function proposeFromMaterial(materials = [], { numbers = [], house, perGroup = { findings: 2, media: 2, videos: 1, gematria: 2, ciphers: 1, posts: 1, books: 1, events: 1, tree: 1, topics: 1 },
  publicOnly = true, gatedOpen = false } = {}) {
  const picks = [], seen = new Set();
  const fits = (x) => !(publicOnly && (x.privateOnly || (x.gated && !gatedOpen)));
  // A timeless gematria or one of this year comes before one tied to another year; nothing is dropped for its year.
  const byTime = (a, b) => (a.extra?.time?.kind === "other") - (b.extra?.time?.kind === "other");
  for (const mat of materials) for (const [group, n] of Object.entries(perGroup)) {
    for (const m of [...(mat?.groups?.[group] || [])].filter(fits).sort(byTime).slice(0, n)) if (!seen.has(m.key)) { seen.add(m.key); picks.push(m); }
  }
  return composeFromPicks(picks, { numbers, house });
}

/**
 * What the World added since this journey was last saved. Only suggestions: nothing enters the journey until its owner
 * accepts, and a published journey keeps its public revision until its owner publishes again.
 */
export function suggestExtensions({ stations = [], material, since = null, limit = 8 } = {}) {
  const have = new Set(stations.map((s) => `${s.entity_type}:${s.entity_ref}`));
  const after = day(since);
  return Object.values(material?.groups || {}).flat()
    .filter((m) => !have.has(`${stationTypeOf(m.type)}:${m.ref}`) && !m.privateOnly)
    // A cipher or researcher is suggested too: it carries `gated`, and the studio says where it can go.
    .map((m) => ({ ...m, sinceSaved: Boolean(after && m.date && m.date > after) }))
    .sort((a, b) => (b.sinceSaved - a.sinceSaved) || (b.chosen - a.chosen) || String(b.date || "").localeCompare(String(a.date || "")))
    .slice(0, limit);
}

/**
 * A royal journey is the owner's own work, made in its own form; the studio never edits it. It only exposes its stations
 * (the same station envelope and keys) so a reader can continue from any one of them into a journey of their own.
 */
export function continueFromRoyal(manifest, stationKey, { house } = {}) {
  const stations = Array.isArray(manifest?.stations) ? manifest.stations : [];
  const last = stationKey == null ? stations.length - 1 : stations.findIndex((s) => s.station_key === stationKey);
  if (last < 0) return { ok: false, error: "station_not_found" };
  return { ok: true, house: house || manifest.house || "royal", title: `${text(manifest.title) || "מסע"} · ההמשך שלי`,
    from: { royal: manifest.slug, station_key: stations[last].station_key },
    stations: stations.slice(0, last + 1).map(({ public_note: _n, reason: _r, ...s }) => ({ ...s })) };
}
