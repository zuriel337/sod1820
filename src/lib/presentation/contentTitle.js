import { stripHtml } from "../format.js";
import { decodePublicEntities } from "./htmlEntities.js";

const LEGACY_TRAILING_SEGMENT = /^(?:פוסט\s*(?:אין|in)?\s*#?\d*|פוסט\s*#?\d+|פוסט(?:\s+[^|]{1,24}){1,2}\s+(?:#\d+|\d+#)|#\d+)$/i;

function unescapeStoredQuotes(value) {
  return String(value || "")
    .replace(/\\(["'])/g, "$1")
    .replace(/\\{2,}/g, "\\");
}

export { decodePublicEntities };

/** Readable media caption, never a replacement for stored provenance/OCR input.
 * Decode WP-style quote escapes without deleting URL slashes, paths, numeric
 * brackets, equations, line breaks or arbitrary runs of meaningful backslashes.
 * The result is plain React text, NOT HTML to inject into a document.
 */
export function publicMediaCaption(value) {
  return decodePublicEntities(value)
    .replace(/\\+(["'])/g, "$1")
    .replace(/<br\s*\/?\s*>|<\/(?:p|div|li|h[1-6])\s*>/gi, "\n")
    .replace(/<\/?(?:p|div|span|strong|b|i|em|u|ul|ol|li|a|h[1-6])\b[^>]*>/gi, "")
    .replace(/\r\n?/g, "\n")
    .trim();
}

/** Historical gallery update notices are provenance, not image headlines.
 * Unicode-aware boundaries are deliberate: JS \\b/\\w do not cover Hebrew.
 */
export function publicMediaTitle(value) {
  const text = publicMediaCaption(value);
  if (!text || text === "תמונה"
    || /^עדכון(?=$|[\s:—־*\-])/u.test(text)
    || /^נוספ(?:ה|ו)?\s+(?:\d+\s+)?(?:תמונ(?:ה|ות)|מסר(?:ים)?)(?=$|\s)/u.test(text)) return null;
  return text;
}

function dropDisplayOnlyLegacySuffixes(value) {
  const parts = String(value || "")
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean);
  while (parts.length > 1 && LEGACY_TRAILING_SEGMENT.test(parts[parts.length - 1])) parts.pop();
  return parts.join(" | ");
}

function boundedWords(value, max) {
  const text = String(value || "").trim();
  if (!max || text.length <= max) return text;
  const cut = text.slice(0, Math.max(1, max - 1));
  const wordBoundary = cut.lastIndexOf(" ");
  const bounded = wordBoundary > Math.floor(max * .6) ? cut.slice(0, wordBoundary) : cut;
  return bounded.trimEnd() + "…";
}

/**
 * Presentation-only cleanup for content/post titles arriving from legacy/WP-shaped sources.
 * Never mutates canonical content or source identity.
 */
export function humanContentTitle(value, { max = 96 } = {}) {
  const decoded = stripHtml(decodePublicEntities(unescapeStoredQuotes(value)))
    .replace(/\s*\|\s*/g, " | ")
    .replace(/\s+/g, " ")
    .trim();
  return boundedWords(dropDisplayOnlyLegacySuffixes(decoded), max);
}

export default humanContentTitle;
