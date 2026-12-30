// Royal Journeys · the one model: journey → station → style (337, package 14a).
// EXTEND_EXISTING: a station IS the research-path step that research_paths already stores
// (normalizeResearchPathStep). Nothing here is a second store, a second tree or a second engine.
// Rules mirrored from supabase/proposed/journeys-14a-337/01-journeys.sql so the studio tells the member
// what the server would refuse, before asking it. The server stays the authority.
import { normalizeResearchPathStep } from "../research/researchContext.js";

// ---- tokens (the only shape the public step envelope keeps for a representation)
export const TOKEN_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/;
export const isToken = (value) => typeof value === "string" && TOKEN_RE.test(value);
export const isStationKey = (value) => isToken(value) && !/^\d+$/.test(value);
const MAX_REPRESENTATION_PAIRS = 8; // researchContext.stationFields keeps eight pairs

// ---- station types. The public list is closed (publishable_v1). Anything else stays private.
export const PUBLIC_STATION_TYPES = Object.freeze([
  "number", "phrase", "word", "letter", "method", "post", "topic", "node", "verse",
  "book", "source", "convergence", "crossing", "image", "video", "event", "world",
]);
export const STATION_TYPES = Object.freeze({
  number: { label: "מספר", art: "gate" },
  phrase: { label: "ביטוי", art: "letters" },
  word: { label: "מילה", art: "letters" },
  letter: { label: "אות", art: "letters" },
  method: { label: "שיטה", art: "prism" },
  post: { label: "פוסט", art: "page" },
  topic: { label: "ממצא", art: "page" },
  node: { label: "צומת בעץ", art: "stars" },
  verse: { label: "פסוק", art: "scroll" },
  book: { label: "ספר", art: "scroll" },
  source: { label: "מקור", art: "page" },
  convergence: { label: "התכנסות", art: "towers" },
  crossing: { label: "הצלבה", art: "stars" },
  image: { label: "תמונה", art: "frame" },
  video: { label: "סרטון", art: "frame" },
  event: { label: "אירוע בזמן", art: "river" },
  world: { label: "הקשר בעולם", art: "stars" },
});
export const isPublicStationType = (type) => PUBLIC_STATION_TYPES.includes(type);
// Cipher and person stations may stand in a public journey only through the source gate (journeyGate2029).
const GATED_TYPES = Object.freeze(["cipher", "person"]);

// ---- style: one house per journey, free art and tone per station (decision 4: no uniform frame)
export const HOUSES = Object.freeze([
  { id: "royal", label: "זהב מלכותי", note: "זהב על דיו עמוק" },
  { id: "sapphire", label: "לבנת הספיר", note: "כחול עמוק וזהב" },
  { id: "parchment", label: "קלף", note: "דיו חומה על קלף" },
  { id: "night", label: "לילה", note: "כסף וכוכבים" },
  { id: "stone", label: "אבן ירושלמית", note: "אבן בהירה ונחושת" },
]);
export const ARTS = Object.freeze([
  { id: "gate", label: "שער המספר", needs: "value" },
  { id: "letters", label: "האותיות נפתחות", needs: "phrase" },
  { id: "towers", label: "מגדלים שווים", needs: "equals" },
  { id: "prism", label: "מנסרת השיטות", needs: "profile" },
  { id: "scroll", label: "דף ספר", needs: "text" },
  { id: "river", label: "נהר הזמן", needs: "dated" },
  { id: "stars", label: "כוכבים מחוברים", needs: "links" },
  { id: "frame", label: "מסגרת תמונה", needs: "media" },
  { id: "page", label: "דף מקור", needs: "none" },
]);
export const TONES = Object.freeze([
  { id: "gold", label: "זהב" }, { id: "silver", label: "כסף" }, { id: "ember", label: "גחלת" },
  { id: "sapphire", label: "ספיר" }, { id: "teal", label: "טורקיז" }, { id: "violet", label: "סגול" },
]);
// The four markers of an automatic proposal (A v3.2): what the source says, what the engine verified,
// what research added, and what is interpretation. A marker is a token, so it survives publication.
export const MARKS = Object.freeze({
  source: { label: "תוכן המקור", short: "מקור" },
  verified: { label: "גימטריה מאומתת במנוע", short: "מאומת" },
  research: { label: "תוספת מחקרית", short: "מחקר" },
  interpretation: { label: "פרשנות", short: "פרשנות" },
});
export const JOURNEY_KINDS = Object.freeze({
  personal: { label: "מסע אישי", note: "נשאר פרטי. אין לו כפתור פרסום." },
  research: { label: "מסע מחקרי", note: "פרטי עד שתפרסם אותו במפורש." },
});

const ids = (list) => new Set(list.map((item) => item.id));
const HOUSE_IDS = ids(HOUSES), ART_IDS = ids(ARTS), TONE_IDS = ids(TONES);
// Which arts a station can carry: an art only draws what the station really has (a number, an expression, media, a date line).
const VALUE_TYPES = ["number", "convergence", "phrase", "word", "letter", "verse"];
export function artFits(art, station) {
  const t = station?.entity_type, sel = station?.selection || {};
  const hasValue = VALUE_TYPES.includes(t) || Number.isInteger(Number(sel.resultValue)) && sel.resultValue != null;
  const hasPhrase = Boolean(sel.expression) || ["phrase", "word", "letter"].includes(t);
  switch (ARTS.find((a) => a.id === art)?.needs) {
    case "value": case "equals": case "links": return hasValue;
    case "phrase": case "profile": return hasPhrase;
    case "text": return Boolean(sel.expression || station?.reason || station?.label_key);
    case "dated": return ["event", "topic", "number", "convergence"].includes(t) && hasValue || /^topic:\d+$/.test(String(station?.entity_ref || ""));
    case "media": return ["image", "video"].includes(t);
    default: return true;
  }
}
export const defaultArt = (type) => STATION_TYPES[type]?.art || "page";

// A station keeps its key from its creation in the draft to its publication (ZURIEL, f485c663).
// Browser-minted keys never look like a number and always match the server's key rule.
export function mintStationKey(random = Math.random, now = Date.now) {
  let tail = "";
  for (let i = 0; i < 8; i += 1) tail += "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(random() * 36)];
  return `st-${now().toString(36)}-${tail}`;
}

// Only neutral tokens, at most eight pairs. Unknown values are dropped, never guessed.
export function stationRepresentation({ art, house, tone, size, mark, motion, verification, method_version: version } = {}) {
  const out = {};
  if (ART_IDS.has(art)) out.art = art;
  if (HOUSE_IDS.has(house)) out.house = house;
  if (TONE_IDS.has(tone)) out.tone = tone;
  if (size === "wide" || size === "normal") out.size = size;
  if (MARKS[mark]) out.mark = mark;
  if (motion === "calm") out.motion = "calm";
  // Not a look: an experimental result stays marked, and the version of its method stays known, when the station is dressed anew.
  if (isToken(verification)) out.verification = verification;
  if (/^[1-9]\d{0,3}$/.test(version)) out.method_version = version;
  return Object.fromEntries(Object.entries(out).slice(0, MAX_REPRESENTATION_PAIRS));
}

// A new station in the existing step envelope. Values are never stored as a result: a number station
// names its number, a phrase station names its expression and method; the engine computes on view.
export function makeStation({ type, ref, label, href = null, selection = null, lens = null, reason = null,
  art, tone, size, mark, motion, house, stationKey, treeEdge = null, transition = null, publicNote = null, pickedFrom = null } = {}) {
  const step = normalizeResearchPathStep({
    entity_type: type,
    entity_ref: ref == null ? null : String(ref),
    label_key: label || (ref == null ? null : String(ref)),
    href,
    lens,
    selection,
    reason,
    station_key: isStationKey(stationKey) ? stationKey : mintStationKey(),
    tree_edge: isToken(treeEdge) ? treeEdge : undefined,
    transition: isToken(transition) ? transition : undefined,
    representation: stationRepresentation({ art: art || defaultArt(type), tone, size, mark, motion, house }),
  });
  // The site's step envelope drops fields it does not know; the public note and the place it was picked join after it.
  const note = cleanNote(publicNote);
  const from = cleanPickedFrom(pickedFrom);
  return { ...step, ...(note && { public_note: note }), ...(from && { picked_from: from }) };
}

// ---- One station model for the whole palace (ZURIEL 25.12.2026). A station can be picked from any of these places and added to
// a journey of the reader's own. It keeps what it is, gets a key of its own, and says where it was picked: picked_from.
// Nothing private: the place, its public reference and, when it came from a journey, that journey's station key. The private life
// journey is never a place to pick from. picked_from stays in the reader's own revision; whether it enters the public step list is
// decided with the 14a activation (stage 2), so publicStation does not carry it.
export const PICK_SOURCES = Object.freeze({
  number: "דף מספר", cipher: "צופן", book: "ספר", topic: "טופיק", researcher: "חוקר", world: "העולם", stream: "זרם המציאות", journey: "מסע",
  hall: "ההיכל", calculator: "המחשבון",
});
const PICK_REF = /^[^\u0000-\u001f]{1,160}$/;
const pickHref = (h) => (typeof h === "string" && h.length <= 300 && /^\/(?!\/)[^\s\\]*$/.test(h) ? h : null);
export function cleanPickedFrom(value) {
  if (!value || typeof value !== "object") return null;
  const { source, ref } = value;
  const stationKey = value.station_key ?? value.stationKey ?? null;
  if (!Object.hasOwn(PICK_SOURCES, source) || ref == null || !PICK_REF.test(String(ref))) return null;
  const href = pickHref(value.href);
  if (hasLifeTrace({ ref: String(ref), href })) return null;
  return { source, ref: String(ref), ...(isStationKey(stationKey) && { station_key: stationKey }), ...(href && { href }) };
}

// The one station text meant for readers (fn_research_path_public_steps_v1: public_note, text only, up to 600).
// The private reason never takes its place. Shown as text, never as markup.
export const PUBLIC_NOTE_MAX = 600;
export function cleanNote(value) {
  if (typeof value !== "string") return null;
  return value.slice(0, PUBLIC_NOTE_MAX).replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "").replace(/[\s\u0000-\u001f]+/g, " ").trim() || null;
}

export const stationArt = (station) => station?.representation?.art || defaultArt(station?.entity_type);
export const stationTone = (station) => station?.representation?.tone || "gold";
export const stationMark = (station) => station?.representation?.mark || null;

// Re-index and keep every key. A station that lost its key (an older step) gets one here, in the draft,
// exactly like fn_research_path_write_v1 does on the server for a step that never had one.
export function reindex(stations) {
  return stations.map((station, index) => ({
    ...station,
    step_index: index,
    station_key: isStationKey(station.station_key) ? station.station_key : mintStationKey(),
  }));
}

export function setHouse(stations, house) {
  if (!HOUSE_IDS.has(house)) return stations;
  return stations.map((station) => ({ ...station, representation: stationRepresentation({ ...station.representation, house }) }));
}
export function setStationStyle(stations, index, patch) {
  return stations.map((station, i) => i !== index ? station
    : { ...station, representation: stationRepresentation({ ...station.representation, ...patch }) });
}
export function moveStation(stations, from, to) {
  if (from === to || from < 0 || to < 0 || from >= stations.length || to >= stations.length) return stations;
  const next = stations.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return reindex(next);
}
export const removeStation = (stations, index) => reindex(stations.filter((_, i) => i !== index));
export function editStation(stations, index, { label, reason, publicNote } = {}) {
  return stations.map((station, i) => {
    if (i !== index) return station;
    const next = {
      ...station,
      ...(label != null && { label_key: String(label).trim().slice(0, 240) || station.entity_ref }),
      ...(reason != null && { reason: String(reason).trim().slice(0, 240) || null }),
    };
    if (publicNote != null) {
      // While typing the note keeps its spaces; the server trims on publication. The limit holds here already.
      const raw = String(publicNote).slice(0, PUBLIC_NOTE_MAX);
      if (raw.trim()) next.public_note = raw; else delete next.public_note;
    }
    return next;
  });
}

// ---- the life journey is private and separate. Same pattern as fn_research_path_life_trace_v1.
const LIFE_TRACE = /life[-_ ]?journey|person_?life|\/journey(?![a-z0-9_-])|\/journey-beta|"(\/[a-z]{2})?(\/2029)?\/(מסע|%d7%9e%d7%a1%d7%a2)["/?#]/i;
export function hasLifeTrace(value) {
  if (value == null) return false;
  try { return LIFE_TRACE.test(typeof value === "string" ? value : JSON.stringify(value)); } catch { return true; }
}

// ---- publication check: the same reasons, in the same order, as fn_research_path_publishable_v1.
export const PUBLISH_REASONS = Object.freeze({
  too_few_stations: "מסע ציבורי צריך לפחות שתי תחנות.",
  too_many_stations: "מסע ציבורי מוגבל ל־300 תחנות.",
  life_journey_private: "יש במסע סימן של מסע החיים, ולכן הוא נשאר פרטי כולו. להמשך פותחים מסע חדש.",
  station_type_not_public: "סוג התחנה הזה נשאר פרטי (שם או סוג לא מוכר).",
  station_type_gated: "תחנת צופן או חוקר ממתינה לשער האישור לפרסום ציבורי. במסע אישי אפשר כבר עכשיו.",
  station_ref_invalid: "לתחנה חסר מזהה תקין.",
  station_key_missing: "לתחנה חסר מפתח.",
  station_key_invalid: "מפתח התחנה אינו תקין.",
  station_key_duplicate: "שתי תחנות נושאות אותו מפתח.",
  station_key_reused: "מפתח של תחנה שימש קודם לתחנה אחרת במסע הזה.",
  station_note_invalid: "ההערה הציבורית של התחנה צריכה להיות טקסט של עד 600 תווים.",
  station_from_invalid: "המקום שממנו נבחרה התחנה אינו תקין.",
  personal_journey: "זה מסע אישי. כדי לפרסם, הופכים אותו קודם למסע מחקרי.",
  title_invalid: "הכותרת צריכה 2 עד 120 תווים.",
  summary_too_long: "התקציר מוגבל ל־600 תווים.",
  publishing_locked: "הפרסום עדיין סגור באתר.",
  account_suspended: "החשבון מושעה כרגע ואינו יכול לפרסם.",
  withheld: "מנהל הוריד את המסע מהאתר. הוא נשאר אצלך.",
  not_found: "המסע לא נמצא.",
  revision_conflict: "המסע נשמר בינתיים ממכשיר אחר. טוענים את הגרסה האחרונה וממשיכים ממנה.",
});
// `gatedTypesOpen` is true only when the server says its station gate is in force (proposal 14a-station-gate, not applied).
// Then a cipher or person station passes this structural check, and journeyGate2029.stationGate checks its source.
export function publishCheck(stations, representation = null, { gatedTypesOpen = false } = {}) {
  const steps = Array.isArray(stations) ? stations : [];
  if (steps.length < 2) return { ok: false, reason: "too_few_stations" };
  if (steps.length > 300) return { ok: false, reason: "too_many_stations" };
  const keys = new Set();
  for (let i = 0; i < steps.length; i += 1) {
    const s = steps[i];
    if (hasLifeTrace(s)) return { ok: false, reason: "life_journey_private", index: i };
    if (GATED_TYPES.includes(s?.entity_type)) {
      if (!gatedTypesOpen) return { ok: false, reason: "station_type_gated", index: i };
    } else if (!isPublicStationType(s?.entity_type)) return { ok: false, reason: "station_type_not_public", index: i };
    const ref = typeof s.entity_ref === "string" ? s.entity_ref.trim() : "";
    if (!ref || ref.length > 240) return { ok: false, reason: "station_ref_invalid", index: i };
    if (s.station_key == null) return { ok: false, reason: "station_key_missing", index: i };
    if (!isStationKey(s.station_key)) return { ok: false, reason: "station_key_invalid", index: i };
    if (keys.has(s.station_key)) return { ok: false, reason: "station_key_duplicate", index: i };
    keys.add(s.station_key);
    if (s.public_note != null && (typeof s.public_note !== "string" || s.public_note.length > PUBLIC_NOTE_MAX)) return { ok: false, reason: "station_note_invalid", index: i };
    if (s.picked_from != null && JSON.stringify(cleanPickedFrom(s.picked_from)) !== JSON.stringify(s.picked_from)) return { ok: false, reason: "station_from_invalid", index: i };
  }
  if (hasLifeTrace(representation)) return { ok: false, reason: "life_journey_private" };
  return { ok: true };
}
export function cleanTitle(value) {
  return String(value || "").replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "").replace(/[\s\u0000-\u001f]+/g, " ").trim();
}
export function publicationCheck({ title, summary }) {
  const t = cleanTitle(title), s = cleanTitle(summary);
  if (t.length < 2 || t.length > 120) return { ok: false, reason: "title_invalid" };
  if (s.length > 600) return { ok: false, reason: "summary_too_long" };
  return { ok: true, title: t, summary: s || null };
}

// What a guest receives: the closed field list of fn_research_path_public_steps_v1.
const PUBLIC_HREF = /^\/((2029\/)?number|post|topic|world|verse|books?|beit-midrash|gematria|or-geula|findings|timeline|languages|reality|gallery|video|tag|category)(\/[^/\\\s\u0000-\u001f]+)*$/;
// One picture in the gallery keeps its exact address (gallerySourceHref2029); any other query is cut.
const GALLERY_HREF = /^\/world\?view=gallery&gallery=[1-9][0-9]{0,8}(&image=([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})(#gallery-source-\2)?)?$/;
// One passage of Ahavat Torah keeps its exact address: the part and the passage anchor (p<page> or p<page>-<passage>), as
// the books session defines it (main cc6b33b52). Both are needed: three passage ids repeat in two parts. The same rule is
// in the 14a public reading (supabase/proposed/journeys-14a-337/01-journeys.sql), and the two must stay identical.
const BOOK_PASSAGE_HREF = /^\/book\/ahavat-torah\/[a-z0-9][a-z0-9-]{0,39}#p[0-9]{1,3}(-[A-Za-z0-9_-]{1,40})?$/;
const SELECTION_KEYS = ["expression", "method", "methodVersion", "resultValue", "focusKind", "crossingPartner"];
export function publicStation(step, index) {
  const pathOnly = typeof step.href === "string" ? step.href.split("#")[0].split("?")[0] : null;
  const unit = typeof step.href === "string" ? (step.href.match(/\?unit=[A-Za-z0-9][A-Za-z0-9_-]{0,120}(?:#[A-Za-z0-9_-]{1,121})?$/) || [""])[0] : "";
  const href = typeof step.href === "string" && (GALLERY_HREF.test(step.href) || BOOK_PASSAGE_HREF.test(step.href)) ? step.href
    : pathOnly && PUBLIC_HREF.test(pathOnly) && step.href.length <= 1200 && !/\.\.|%2f|%5c/i.test(step.href) ? pathOnly + unit : undefined;
  const selection = step.selection && typeof step.selection === "object"
    ? Object.fromEntries(SELECTION_KEYS.filter((k) => typeof step.selection[k] === "string" || typeof step.selection[k] === "number")
      .map((k) => [k, typeof step.selection[k] === "string" ? step.selection[k].slice(0, 240) : step.selection[k]]))
    : null;
  const rep = step.representation && typeof step.representation === "object"
    ? Object.fromEntries(Object.entries(step.representation).filter(([k, v]) => isToken(k) && isToken(v))) : (isToken(step.representation) ? step.representation : undefined);
  const out = {
    step_index: index,
    station_key: step.station_key,
    entity_type: step.entity_type,
    entity_ref: step.entity_ref,
    label_key: String(step.label_key || step.entity_ref || "").trim().slice(0, 240) || step.entity_ref,
    href,
    lens: isToken(step.lens) ? step.lens : undefined,
    public_note: cleanNote(step.public_note) || undefined,
    locator: typeof step.locator === "string" ? step.locator.slice(0, 240) : undefined,
    selection: selection && Object.keys(selection).length ? selection : undefined,
    transition: isToken(step.transition) ? step.transition : undefined,
    tree_edge: isToken(step.tree_edge) ? step.tree_edge : undefined,
    representation: rep && (typeof rep === "string" || Object.keys(rep).length) ? rep : undefined,
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined && v !== null));
}
export const publicStations = (steps) => (steps || []).map(publicStation);

// The journey's house style: from the journey (14a returns `house` on the journey), else from its stations.
export function journeyHouse(journey, stations = []) {
  const h = journey?.house || journey?.representation?.journey?.house || stations.find((s) => s?.representation?.house)?.representation?.house;
  return HOUSE_IDS.has(h) ? h : "royal";
}

// ---- addresses
export const JOURNEYS_BASE = "/journeys";
export const journeyHref = (slug) => `${JOURNEYS_BASE}/${encodeURIComponent(slug)}`;
export const studioHref = (id) => `${JOURNEYS_BASE}/studio/${encodeURIComponent(id)}`;
export const myJourneysHref = () => `${JOURNEYS_BASE}/mine`;
// Continuing a royal journey from one of its stations. The studio opens a new private draft of the reader's own; the royal
// journey (the owner's work, made with the agents in its own form) is never opened for editing.
export const royalContinueId = (slug, stationKey) => `royal@${slug}@${stationKey}`;
export function parseRoyalContinueId(id) {
  const m = /^royal@(.+)@([^@]+)$/.exec(String(id || ""));
  return m ? { slug: m[1], stationKey: m[2] } : null;
}
export function parseJourneysPath(pathname) {
  const rest = String(pathname || "").replace(/^\/(?:he|en)(?=\/)/, "").replace(/^\/2029/, "");
  if (!rest.startsWith(JOURNEYS_BASE)) return { view: "none" };
  const parts = rest.slice(JOURNEYS_BASE.length).split("/").filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch { return p; } });
  if (!parts.length) return { view: "library" };
  if (parts[0] === "mine" && parts.length === 1) return { view: "mine" };
  if (parts[0] === "studio") return parts[1] ? { view: "studio", id: parts[1] } : { view: "studio", id: null };
  if (parts.length === 1) return { view: "journey", slug: parts[0] };
  return { view: "missing" };
}

// The step's own address, built from existing site addresses only.
// A phrase opens at its number (the exact expression and method travel in `selection`, which the public keeps).
export function stationHref({ type, ref, value }) {
  const enc = encodeURIComponent;
  if (type === "number") return `/number/${enc(ref)}`;
  if ((type === "phrase" || type === "word" || type === "verse") && Number.isInteger(value) && value > 0) return `/number/${value}`;
  if (type === "topic") return `/topic/${enc(ref)}`;
  if (type === "post") return `/post/${enc(ref)}`;
  if (type === "video") return `/video/${enc(ref)}`;
  if (type === "cipher") return `/codes/${enc(ref)}`;
  return null;
}
