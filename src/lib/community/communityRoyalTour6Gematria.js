// Royal Community stream — gematria that a member of the community added to the library, as entries of the Remez community (337, 24.12.2026).
// Pure, except `readGematria`, which asks the ONE public reader that already serves the site (the library's published, verified, readable words: the table's own public read
// policy; the same filter as the home page). It publishes nothing and decides nothing: a word that is not already published and verified is never seen here.
// A word enters the stream only when its source is a PERSON of the community (never the owner, never a system or a post), and words of the same person with the same
// value, added within half a day, are ONE entry: one numeral, every phrase that equals it.
import { publicSpeakerName, isOwnerName } from "../publicIdentity.js";

export const GEMATRIA_COLUMNS = "id,phrase,ragil,gadol,siduri,kadmi,source,created_at";
export const GEMATRIA_ROWS = 100;          // newest published rows asked from the reader; the person filter keeps the community's own
export const GEMATRIA_GROUP_SPAN = 12 * 3600 * 1000;
export const GEMATRIA_PHRASES_SHOWN = 4;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PERSON = /^[\p{L}][\p{L} ׳״'’-]{1,38}$/u;
const NOT_PERSON = /sod1820|human gate|culture|cipher|פוסט|\bpost\b/i;
const clean = v => (v == null ? "" : String(v).replace(/\s+/g, " ").trim());
const whole = v => (Number.isSafeInteger(v) && v > 0 ? v : null);

// The public name of the person who added the word, or null where the source is not a person of the community.
export function communityPerson(source) {
  const s = clean(source);
  if (!PERSON.test(s) || NOT_PERSON.test(s) || isOwnerName(s)) return null;
  const name = publicSpeakerName(s);
  return name && name !== "מערכת כי לה׳ המלוכה" ? name : null;
}

// One reader row → one admitted word, or null.
export function admitWord(row) {
  if (!row || !UUID.test(clean(row.id))) return null;
  const phrase = clean(row.phrase), value = whole(row.ragil), at = Date.parse(row.created_at), who = communityPerson(row.source);
  if (!phrase || phrase.length > 90 || value == null || !Number.isFinite(at) || !who) return null;
  return Object.freeze({ id: clean(row.id), phrase, value, at, who, gadol: whole(row.gadol), siduri: whole(row.siduri), kadmi: whole(row.kadmi) });
}

// The entries of the stream: one message per person · value · half-day.
export function gematriaMessages(rows) {
  const words = (rows || []).map(admitWord).filter(Boolean).sort((a, b) => b.at - a.at || a.id.localeCompare(b.id));
  const groups = [];
  for (const w of words) {
    const g = groups.find(x => x.who === w.who && x.value === w.value && Math.abs(x.newest - w.at) <= GEMATRIA_GROUP_SPAN);
    if (g) { if (!g.words.some(x => x.phrase === w.phrase)) g.words.push(w); } else groups.push({ who: w.who, value: w.value, newest: w.at, words: [w] });
  }
  return groups.map(g => {
    const shown = g.words.slice(0, GEMATRIA_PHRASES_SHOWN), first = g.words[0];
    return Object.freeze({
      id: "gematria:" + first.id, source: "gematria", kind: "community", sourceRef: "gematria_words:" + first.id, parentRef: null, threadKey: null, at: new Date(g.newest).toISOString(),
      subject: "", writer: g.who, slug: null, voice: "גימטריה", basis: "", forwardedBy: null, body: g.words.map(w => w.phrase).join(" · "), numbers: [g.value],
      gem: Object.freeze({ value: g.value, more: g.words.length - shown.length,
        phrases: Object.freeze(shown.map(w => Object.freeze({ phrase: w.phrase, gadol: w.gadol, siduri: w.siduri, kadmi: w.kadmi }))) }),
    });
  });
}

// The one read. A failure is the caller's to swallow: gematria is an addition to the stream, never a reason for it to fail.
export async function readGematria(client) {
  const { data, error } = await client.from("gematria_words").select(GEMATRIA_COLUMNS)
    .eq("is_verified", true).eq("is_published", true).or("is_encrypted.is.null,is_encrypted.eq.false")
    .order("created_at", { ascending: false }).limit(GEMATRIA_ROWS);
  if (error || !Array.isArray(data)) throw new Error("gematria unavailable");
  return data;
}
