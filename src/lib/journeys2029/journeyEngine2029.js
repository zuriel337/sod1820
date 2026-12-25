// Royal Journeys · what a station's art may draw (337).
// Values come only from `sources` (the canonical engine and the existing readers). The letter-by-letter split is drawn
// from the site's own letter tables, and only when it adds up to the engine's value exactly: otherwise the art shows the
// engine's total alone. A split that does not add up is never drawn (fail closed, like the studio prototype).
import { GEM, METHODS, onlyHeb, normalizeForCalc, hebrewNumeral } from "../gematria.js";

const LETTER_MAPS = Object.fromEntries(METHODS.filter((m) => m.map).map((m) => [m.key, m.map]));

export function letterParts(phrase, method = "רגיל") {
  const map = LETTER_MAPS[method];
  if (!map) return null;
  const words = normalizeForCalc(phrase).split(/\s+/).filter(Boolean);
  const out = words.map((word) => onlyHeb(word).map((c) => ({ c, v: map[c] ?? null })));
  if (out.some((w) => w.some((l) => !Number.isInteger(l.v)))) return null;
  return out;
}
export const partsTotal = (parts) => (parts || []).flat().reduce((s, l) => s + l.v, 0);
export { hebrewNumeral, GEM };

export function createJourneyEngine(sources) {
  const memo = new Map();
  const once = (key, run) => { if (!memo.has(key)) memo.set(key, Promise.resolve().then(run).catch(() => null)); return memo.get(key); };
  return {
    profile: (phrase) => once(`p|${phrase}`, () => sources.profile(phrase)),
    async value(phrase, method = "רגיל") {
      const rows = await this.profile(phrase);
      const row = (rows || []).find((r) => r.methodKey === method);
      return Number.isInteger(row?.value) ? row.value : null;
    },
    equals: (value) => once(`e|${value}`, () => sources.lookup(value)),
    material: (value) => once(`m|${value}`, () => sources.material(value)),
    media: (id) => (sources.media ? once(`i|${id}`, () => sources.media(id)) : Promise.resolve(null)),
  };
}
