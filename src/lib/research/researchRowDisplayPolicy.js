// The World's public display rule for a research row, for Raziel's guest reading. The rule is owned by
// worldZviApprovedFindings2029.js, whose import graph cannot run in a server function; the blocks below are
// its text unchanged, and test/raziel-review-b640c436-337.test.mjs fails if the two differ. One module for
// both is a follow-up once the open World pull requests are decided.
import { resolveResearchObjectPresentation } from "./researchObjectPresentation.js";

const text = (value) => value == null ? "" : String(value).replace(/\s+/g, " ").trim();
const mentionsOwner = (value) => text(value).normalize("NFKD").replace(/[\u0591-\u05c7\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").includes("צוריאל");
// Public research should not become a contact directory. Do not alter the
// stored record; keep it out of this public list pending review.
const hasContactDetails = (value) => {
  const valueText = text(value);
  return /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(valueText)
    || /(?:^|[^\d])(?:\+972[\s().\-\u2010-\u2015]*|0)(?:5\d|[23489])(?:[\s().\-\u2010-\u2015]*\d){7}(?!\d)/.test(valueText)
    || /(?:^|[^\d])\+[1-9]\d{0,2}(?:[\s().\-\u2010-\u2015]*\d){7,14}(?!\d)/.test(valueText);
};
// ONE display policy for a research row (review finding CR-X2, 13.11.2026), used by the list (project below), the exact finding
// (worldPublicFindingReader) and the share card (api/og.js). It runs over the fields those surfaces actually show, not only the
// stored statement: the stored Hebrew presentation (title, summary, source label, context line) and what the shared presenter derives
// from it. A row with a contact detail in any of them, or an owner mention in its statement, contributor or human-written Hebrew
// texts, is kept out of every surface. Nothing is stored or rewritten. (The derived fallback title is not checked for the owner
// name: the presenter itself writes it for "Zuriel research thread" statements, which stay as they are.)
function storedHebrewVariant(row) {
  const variants = row?.meta?.ext?.presentation?.variants;
  const he = variants && typeof variants === "object" ? variants.he : null;
  return he && typeof he === "object" ? he : {};
}
export function researchRowDisplayPolicyOk(row) {
  let derived;
  try { derived = resolveResearchObjectPresentation(row, { locale: "he" }) || {}; } catch { return false; }
  const he = storedHebrewVariant(row);
  const contactTexts = [row?.statement, row?.contributor, derived.title, derived.summary, derived.sourceLabel, derived.contextLine,
    he.title, he.summary, he.source_label, he.context_line];
  const ownerTexts = [row?.statement, row?.contributor, he.title, he.summary, derived.summary];
  return !contactTexts.some(hasContactDetails) && !ownerTexts.some(mentionsOwner);
}
