// Royal Journeys · automatic journey proposal from existing findings and posts (337, A v3.2 §auto).
// A proposal is a draft for the member to edit. It never publishes, never decides, and never writes a value of its own:
// every number comes from the canonical engine through `sources.profile` / `sources.lookup`, every link from an existing reader.
// Each station carries one of four markers: source (what the material says), verified (engine result),
// research (a connection found in stored research), interpretation (only the member writes those).
import { makeStation, stationHref } from "./journeyModel2029.js";

const cleanPhrase = (value) => String(value || "").replace(/[\u0591-\u05C7]/g, "").replace(/[^\u05D0-\u05EA\s]/g, " ").replace(/\s+/g, " ").trim();
export const isNumberSeed = (seed) => /^\d{1,7}$/.test(String(seed || "").trim());

// The engine's answer for one phrase in one method, or null. Fail closed: no engine row, no station.
function engineValue(profile, method) {
  const row = (profile || []).find((r) => r.methodKey === method);
  return Number.isInteger(row?.value) ? row.value : null;
}

/**
 * @param {string|number} seed  a number or a Hebrew expression
 * @param {object} sources      injected readers (the site binding, journeySources2029.js, arrives with the library page)
 *   profile(phrase) -> [{methodKey,label,value}]      canonical engine (fn_method_profile)
 *   lookup(value)   -> [{phrase,method}]               phrases reaching the value in any method (fn_number_lookup)
 *   material(value) -> {topics,findings,media,posts}    existing public readers, each row with href
 *   verses(value)   -> [{ref,text}]                     optional
 * @param {object} options      { house, limit, onPhase }
 */
export async function proposeJourney(seed, sources, { house = "royal", limit = 9, onPhase = () => {} } = {}) {
  const stations = [], notes = [];
  const push = (station) => { if (station && stations.length < limit) stations.push(station); };
  let value = null, phrase = null;

  onPhase("engine");
  if (isNumberSeed(seed)) {
    value = Number(seed);
  } else {
    phrase = cleanPhrase(seed);
    if (!phrase) return { ok: false, error: "seed_invalid", stations: [], notes: ["צריך מספר או ביטוי בעברית."] };
    const profile = await sources.profile(phrase).catch(() => null);
    value = engineValue(profile, "רגיל");
    if (value == null) return { ok: false, error: "engine_unavailable", stations: [], notes: ["מנוע החישוב לא ענה. לא מוצעת תחנה בלי ערך מאומת."] };
  }

  onPhase("material");
  const [material, lookup, verses] = await Promise.all([
    sources.material(value).catch(() => null),
    sources.lookup(value).catch(() => []),
    sources.verses ? sources.verses(value).catch(() => []) : Promise.resolve([]),
  ]);
  const media = (material?.media || []).filter((m) => m?.id);
  const topics = (material?.topics || []).filter((t) => t?.slug);
  const findings = (material?.findings || []).filter((f) => f?.id);
  const posts = (material?.posts || []).filter((p) => p?.slug);

  onPhase("compose");
  // 1. Open with the material itself, when there is a picture or a post (source).
  const opener = media.find((m) => m.kind === "image") || null;
  if (opener) push(makeStation({ type: "image", ref: opener.id, label: opener.title || "התמונה הראשונה", href: opener.href || null, mark: "source", art: "frame", house,
    reason: opener.date ? `מסמך מיום ${opener.date}` : "מסמך מקור" }));
  // 2. The expression, letter by letter (verified).
  if (phrase) push(makeStation({ type: "phrase", ref: phrase, label: phrase, href: stationHref({ type: "phrase", value }),
    selection: { expression: phrase, method: "רגיל", resultValue: value, focusKind: "expression" }, mark: "verified", art: "letters", house, reason: `ערך מנוע: ${value} ברגיל` }));
  // 3. The number as a gate (verified).
  push(makeStation({ type: "number", ref: String(value), label: String(value), href: stationHref({ type: "number", ref: value }), mark: "verified", art: "gate", house }));
  // 4. Who else reaches it (verified equality; the meaning stays open).
  const equal = (lookup || []).filter((x) => x?.phrase && cleanPhrase(x.phrase) !== phrase);
  if (equal.length > 1) push(makeStation({ type: "convergence", ref: String(value), label: `${equal.length} ביטויים מגיעים אל ${value}`, href: stationHref({ type: "number", ref: value }),
    selection: { resultValue: value, focusKind: "convergence" }, mark: "verified", art: "towers", house, reason: "השוויון מחושב. המשמעות פתוחה." }));
  // 5. Another method lands on the same value (verified).
  const turn = equal.find((x) => x.method && x.method !== "רגיל");
  if (turn) push(makeStation({ type: "phrase", ref: cleanPhrase(turn.phrase), label: cleanPhrase(turn.phrase), href: stationHref({ type: "phrase", value }),
    selection: { expression: cleanPhrase(turn.phrase), method: turn.method, resultValue: value, focusKind: "expression" }, mark: "verified", art: "prism", house,
    reason: `גם ״${cleanPhrase(turn.phrase)}״ מגיע אל ${value}, בשיטת ${turn.method}.` }));
  // 6. A whole verse with this value (verified equality).
  const verse = (verses || [])[0];
  if (verse?.ref) push(makeStation({ type: "verse", ref: verse.ref, label: verse.ref, href: stationHref({ type: "verse", value }),
    selection: { expression: cleanPhrase(verse.text), method: "רגיל", resultValue: value, focusKind: "verse" }, mark: "verified", art: "scroll", house, reason: verse.text }));
  // 7. Time: dated material in order (source).
  const dated = media.filter((m) => m.date).sort((a, b) => (a.date < b.date ? -1 : 1));
  if (dated.length > 1 && topics[0]) push(makeStation({ type: "event", ref: `topic:${topics[0].slug}`, label: "נהר הזמן", href: `/topic/${encodeURIComponent(topics[0].slug)}`,
    mark: "source", art: "river", house, reason: `${dated.length} מסמכים, מהמוקדם אל המאוחר.` }));
  // 8. Stored research: an approved topic or a published finding (research).
  for (const t of topics.slice(0, 2)) push(makeStation({ type: "topic", ref: t.slug, label: t.title || t.slug, href: `/topic/${encodeURIComponent(t.slug)}`, mark: "research", art: "page", house }));
  if (findings[0]) push(makeStation({ type: "topic", ref: findings[0].slug || findings[0].id, label: findings[0].title || "ממצא", href: findings[0].href || null, mark: "research", art: "stars", house }));
  // 9. A post that carries the number (source).
  if (posts[0]) push(makeStation({ type: "post", ref: posts[0].slug, label: posts[0].title || posts[0].slug, href: posts[0].href || `/post/${encodeURIComponent(posts[0].slug)}`, mark: "source", art: "page", house }));

  if (!material) notes.push("קוראי הממצאים לא ענו. ההצעה כוללת רק את מה שהמנוע אימת.");
  if (stations.length < 2) notes.push("נמצא מעט חומר. אפשר להוסיף תחנות ידנית.");
  notes.push("ההצעה היא טיוטה. אין בה פרשנות: את הפרשנות כותבים בעצמכם, והיא מסומנת כך.");
  onPhase("done");
  return { ok: true, value, phrase, stations, notes };
}
