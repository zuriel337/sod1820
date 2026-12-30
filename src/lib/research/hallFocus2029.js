// What of the open research a room of the Hall stands on, and how a page hands its own research to a laboratory and gets it back. Pure functions over the one
// Research Context (researchContext.js): no store, no address of their own and no request. A room that shows HallKeep2029 gets all of this by itself.
const HEB = /[^א-ת]+/gu;
export const plain = text => String(text || "").normalize("NFD").replace(/[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7"'׳״]/g, "").replace(HEB, " ").trim();
// The place inside a laboratory, as its own document writes it: [the shape or the source /] heichal / the word / the method / the style / the cells.
const PLACE = /(?:^|\/)heichal\/([^/]+)\/\d+\/\d+\/(?:all|\d+(?:\.\d+)*)$/u;
const labWord = locator => (typeof locator === "string" && PLACE.exec(locator)?.[1]) || "";

/** The subject that is held: a word with its method and its exact place, or a number that has no word. Null when nothing is. */
export function heldSubject(context) {
  const s = context?.selection; if (!s) return null;
  const inLab = labWord(s.locator), word = inLab || plain(s.expression);
  if (word) return word.length > 500 ? null : { word, method: s.method || null, locator: inLab ? s.locator : null, value: s.resultValue ?? null };
  const n = Number(s.resultValue ?? (s.entityType === "number" ? s.entityId : NaN));
  return Number.isSafeInteger(n) && n > 0 ? { word: "", method: null, locator: null, value: n } : null;
}
/** Does this arrival continue the research? A page or a room sent it on, or it is the same entry after a refresh, or the last stop was in the Hall. */
export const continues = (context, { state, entry } = {}) => !!context && (state?.sodResearchIntent === "continue" || (!!entry && context.dimensions?.viewEntry === entry) || context.lens === "heichal");

const HERE = { surfaceSections: [], numberFocusSource: null, cutLabel: null, cutValue: null };
/** What a room writes to "כאן". `value` is a calculated line, `thing` an entity (a verse, a chapter, a result). A room with neither only takes the held subject on. */
export function focusPatch(context, { value, thing, at, href, entry, room, carried, dimensions, returnTo }) {
  const now = context?.selection, dims = { ...HERE, viewEntry: entry, surfaceContextHref: href, surfaceFocus: null, ...dimensions };
  if (!value && !thing) return carried && now ? { lens: "heichal", dimensions: dims } : null;
  const patch = { lens: "heichal", dimensions: dims, ...(returnTo && { returnTo }) };
  // `at` is the place in the document of a laboratory, so a refresh opens it there again.
  if (thing) dims.surfaceFocus = { id: thing.id, type: thing.type, sectionLabel: room, label: thing.title, primary: thing.title, reference: thing.ref, href: thing.link, ...(at && { locator: at }) };
  else {
    const id = String(value.resultValue), word = plain(value.expression);
    // The same word stands in the next room without a cut of its own, so the exact place that was chosen before stays with it.
    const before = carried && !value.locator && word ? heldSubject(context) : null; if (before?.locator && before.word === word) return patch;
    patch.selection = { entityId: id, entityType: "number", expression: value.expression || null, method: value.method || null, resultValue: value.resultValue, ...(value.locator && { locator: value.locator }), sourceRef: value.locator ? "heichal-v14" : "heichal", focusKind: "calculation" };
  }
  // The root of the research stays what it was. A research that began here has the number of its subject as the root.
  const root = context?.subject, outer = carried && root && !(root.type === "number" && root.id === String(now?.resultValue) && context.returnTo?.subject?.id !== root.id);
  if (!outer && value) patch.subject = { type: "number", id: patch.selection.entityId, label: patch.selection.entityId, href: `/number/${patch.selection.entityId}` };
  else if (!carried && thing) Object.assign(patch, { subject: null, selection: null });
  return patch;
}

const HALL = "/heichal", clean = (value, most) => String(value ?? "").replace(/\s+/g, " ").trim().slice(0, most);
/** The laboratory that fits a subject: a word, a phrase, a number or a place in the Tanakh opens in all the calculation spaces, `space` chooses one of them. */
export const labFor = ({ word, number, place, space } = {}) => { const q = clean(word || place || (number ?? ""), 90); return q ? `${HALL}?${new URLSearchParams([["lab", "methods"], ["v", "one"], ["q", q], ...(space ? [["in", space]] : [])])}` : ""; };
/** A page hands its research to a laboratory: where to go, the state of that step, and the patch for updateResearchContext. `from` is the exact way back
 *  ({ href, label, subject, lens, dimensions }), and Back, "כאן" and the frame return through it. */
export function toLab({ word, number, method, place, space }, from, context) {
  const value = Number.isSafeInteger(number) ? number : null, word_ = clean(word, 100);
  const selection = word_ || value !== null ? { ...(value !== null && { entityId: String(value), entityType: "number", resultValue: value }), expression: word_ || null, method: word_ ? method || null : null, focusKind: "calculation" } : null;
  const subject = from?.subject || context?.subject || null;
  return { to: labFor({ word: word_, number, place, space }), state: { sodResearchIntent: "continue" },
    patch: { ...(selection && { selection }), ...(subject && { subject }), lens: "heichal", dimensions: { ...HERE, surfaceFocus: null },
      ...(from?.href && { returnTo: { href: from.href, label: from.label, subject, selection, lens: from.lens || null, dimensions: { ...context?.dimensions, ...from.dimensions }, journey: context?.journey } }) } };
}
