// One identity for one gematria finding, wherever it was found (package 12.1).
//
// EXTENDS universalFindingId (kind "gematria"); it is not a second identity system. It calculates
// nothing and stores nothing: the engine keeps owning values, ResearchProvider keeps owning saves.
//
// In the identity:     normalised expression, the registry's method_key, method version, the exact cut, the exact text source.
// Not in the identity: the value (a check, not a name), the display label (a label can move between
//                      methods), and the page the reader came from (two readers of one finding share one id).
//
// A cut is written as ordinals of the method's own cells in reading order, with the number of cells they were chosen
// from. Row and column are not used: the same letters sit in a different row and column when a line is shown as a
// square or a triangle. The number of cells is kept, so letters 1-2 of one layout are never taken for letters 1-2 of another.
import { DEPTH_METHODS, METHODS, normalizeForCalc } from "../gematria.js";
import { universalFindingId } from "./universalFinding.js";

const KIND = "gematria";
const text = value => String(value ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
const ordinal = value => Number.isSafeInteger(value) && value >= 0;
// Direction marks and joiners arrive with text copied from a chat; nobody sees them and no method counts them.
const INVISIBLE = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
// Every registered Latin method is case-insensitive, so the case of a letter does not make a second finding.
const subjectOf = value => normalizeForCalc(text(String(value ?? "").replace(INVISIBLE, ""))).toLowerCase();
// A text source is a reference ("verse:rut:4:22", tanakhVerseIdentity.js), never a caption: a caption can be written in many ways.
const SOURCE_REF = /^[a-z][a-z0-9_-]*:\S+$/;

// The number page names a cell "row-column"; the lab counts cells. rowLengths is the layout those names came from.
// An unknown cell gives null: a cut that cannot be placed exactly is never approximated.
export function cutOrdinals(cellIds, rowLengths) {
  if (!Array.isArray(cellIds) || !Array.isArray(rowLengths) || !rowLengths.every(ordinal)) return null;
  const starts = []; let total = 0;
  for (const length of rowLengths) { starts.push(total); total += length; }
  const out = cellIds.map(id => {
    const match = /^(\d+)-(\d+)$/.exec(String(id));
    if (!match) return null;
    const row = Number(match[1]), column = Number(match[2]);
    return row < rowLengths.length && column < rowLengths[row] ? starts[row] + column : null;
  });
  return out.includes(null) ? null : out;
}

// No cut, an empty cut and "all the cells" are the same finding: the whole expression.
export function canonicalCut(cut, cellCount) {
  if (cut == null) return { ok: true, cut: null };
  if (!Array.isArray(cut) || !cut.every(ordinal)) return { ok: false };
  const cells = [...new Set(cut)].sort((a, b) => a - b);
  if (!cells.length) return { ok: true, cut: null };
  // Without the size of the whole, a cut cannot be told apart from the whole, so it gets no identity.
  if (!ordinal(cellCount) || cells.at(-1) >= cellCount) return { ok: false };
  return { ok: true, cut: cells.length === cellCount ? null : cells };
}

// null means "not enough is known to name this finding". It never guesses a method, a version, a cut or a source.
// A number without a letter is a number and not an expression, so it has no gematria finding of its own.
export function gematriaFindingIdentity({ expression, methodKey, methodVersion, cut = null, cellCount = null, textSource = null } = {}) {
  const subjectKey = subjectOf(expression);
  const method = text(methodKey);
  const version = /^[1-9]\d*$/.test(typeof methodVersion === "number" ? String(methodVersion) : text(typeof methodVersion === "string" ? methodVersion : "")) ? Number(methodVersion) : null;
  const part = canonicalCut(cut, cellCount);
  const source = text(textSource) || null;
  if (!/\p{L}/u.test(subjectKey) || !method || !Number.isSafeInteger(version) || !part.ok || (source && !SOURCE_REF.test(source))) return null;
  const identity = { expression: subjectKey, methodKey: method, methodVersion: version, cut: part.cut, cellCount: part.cut ? cellCount : null, textSource: source };
  return { ...identity, id: universalFindingId({ kind: KIND, subjectKey,
    sourceIdentity: JSON.stringify([method, version, part.cut && [cellCount, ...part.cut], source]) }) };
}

// Reads an id back into its parts. Anything that is not exactly what the function above writes is null.
export function readGematriaFindingId(id) {
  try {
    const [prefix, kind, subject, source, ...rest] = String(id ?? "").split(":").map(part => decodeURIComponent(part));
    if (prefix !== "uf1" || kind !== KIND || rest.length) return null;
    const [methodKey, methodVersion, part, textSource] = JSON.parse(source);
    const [cellCount = null, ...cut] = part || [];
    const identity = gematriaFindingIdentity({ expression: subject, methodKey, methodVersion, cut: part && cut, cellCount, textSource });
    return identity?.id === id ? identity : null;
  } catch { return null; }
}

// The version of the definition that the browser's own engine calculates with, for the rooms that calculate here and do not ask
// the server. null for a method this engine does not have (a retired table, an English method): it is never guessed.
// test/finding-identity-rooms-337.test.mjs holds it equal to the live registry copy.
const SECOND_DEFINITION = ["אטבח_רבנו_חנאל", "מילוי בלבד"];
export const localMethodVersion = key => ([...METHODS, ...DEPTH_METHODS].some(method => method.key === key) ? (SECOND_DEFINITION.includes(key) ? 2 : 1) : null);

// A method with several inputs (a composed method, a method of a book) asks a question and not one expression. Its finding is the
// method, its version and its inputs, in any order; how the page was shown is not an input.
export function composedFindingId({ methodKey, methodVersion, inputs } = {}) {
  const method = text(methodKey), version = Number(methodVersion);
  const given = Object.entries(inputs || {}).map(([key, value]) => [key, text(value)]).filter(([, value]) => value).sort(([a], [b]) => (a < b ? -1 : 1));
  if (!method || !Number.isSafeInteger(version) || version < 1 || !given.length) return null;
  return universalFindingId({ kind: "composed_method", subjectKey: method, sourceIdentity: JSON.stringify([version, given]) });
}

// Rows saved before this identity existed stay exactly as they are. A saved expression can be named only when it
// recorded both its method and that method's version; an older row that did not is left unnamed.
export function gematriaIdentityOfSavedPhrase(item) {
  if (item?.type !== "phrase") return null;
  return gematriaFindingIdentity({ expression: item.ref, methodKey: item.metadata?.method, methodVersion: item.metadata?.methodVersion });
}
