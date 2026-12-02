import { cipherAnchorNumber } from "../elsSavedMatrix.js";
import { extractGregDates, extractHebrewDates, getCurrentTemporalContext } from "../timeFlow.js";

// Projection over an admitted cipher and evidence already supplied by canonical readers.
// A verified phrase is a definition of a number. It does not by itself link a cipher to that number.
export function projectCipherMeaning(cipher, { definitions = [], sourceRelations = [], temporal = getCurrentTemporalContext() } = {}) {
  if (!cipher?.id) return { links: [], dates: [] };
  const numbers = new Set([cipher.primary_number, ...(cipher.anchor_numbers || [])].map(cipherAnchorNumber).filter(Boolean));
  const links = [];
  for (const definition of definitions) {
    const value = cipherAnchorNumber(definition.value);
    if (!value || !definition.verified || !definition.expression || links.some(link => link.value === value)) continue;
    const source = numbers.has(value) ? null : sourceRelations.find(relation => relation.recordId === cipher.id
      && relation.value === value && relation.canonicalResult === value && relation.input === cipher.skip
      && relation.transform === "digit_reverse" && relation.excerpt && cipher.description?.includes(relation.excerpt));
    if (!numbers.has(value) && !source) continue;
    links.push({
      value, expression: definition.expression, method: definition.method, meaning: definition.meaning || "",
      provenance: source ? "description" : "saved_anchor", input: source?.input ?? null,
    });
  }

  const text = [cipher.title, cipher.term, cipher.description].filter(Boolean);
  const dates = [];
  for (const source of text) {
    for (const date of extractGregDates(source)) {
      if (date.iso && date.y && temporal?.gregorian?.year && date.y !== temporal.gregorian.year) dates.push(date.raw);
    }
    for (const date of extractHebrewDates(source)) {
      // The generic date extractor can see a substring of a word or treat an
      // ordinary Hebrew word after a month as a year. Require explicit notation.
      const yearToken = date.raw.split(/\s+/).at(-1);
      const explicitYear = /^(?:[א-ה][׳'])?[א-ת]{1,4}[״"][א-ת]$|^ה?תש[א-ת]{1,2}$/u.test(yearToken);
      const at = source.indexOf(date.raw);
      const fullStart = at >= 0 && !/[א-ת]/u.test(source.charAt(at - 1));
      if (fullStart && explicitYear && date.iso && date.hebYear && temporal?.hebrew?.year && date.hebYear !== temporal.hebrew.year) dates.push(date.raw);
    }
  }
  // A typed literal-year finding is admitted only with the same record identity and original text.
  for (const mention of cipher.yearMentions || []) {
    if (mention.recordId === cipher.id && mention.proof === "verified_saved_finding"
      && Number.isInteger(mention.year) && temporal?.hebrew?.year && mention.year !== temporal.hebrew.year && mention.label) dates.push(mention.label);
  }
  return { links, dates: [...new Set(dates)] };
}
