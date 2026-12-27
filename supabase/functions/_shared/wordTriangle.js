// The words of a phrase arranged as a triangle: one word in the first row and one more in each row, in their order.
// Geometry only, shared by the calculator and the AI server. No gematria here: values come from the engine of each caller. Pure: no I/O.
export const TRIANGLE_ROWS = Object.freeze({ 6: 3, 10: 4, 15: 5, 21: 6, 28: 7, 36: 8 });

// The Hebrew words of a phrase, without vowels, accents and punctuation; a maqaf separates words. null when any part is not a Hebrew word.
export function hebrewWords(phrase) {
  const words = String(phrase ?? "").normalize("NFD").replace(/\u05BE/g, " ").replace(/[\u0591-\u05C7]/g, "")
    .replace(/[.,:;!?"'()\[\]{}\u05C0\u05C3\u05F3\u05F4\u2013\u2014-]/g, " ").split(/\s+/).filter(Boolean);
  return words.length && words.every((word) => /^[\u05D0-\u05EA]+$/.test(word)) ? words : null;
}

// Positions of the words: by row, on the two slanted sides (first and last of every row), and all the others. null when the count makes no triangle.
export function wordTriangle(count) {
  const size = TRIANGLE_ROWS[count];
  if (!size) return null;
  const rows = [], sides = [], inner = [];
  for (let r = 0, at = 0; r < size; r += 1) {
    const row = Array.from({ length: r + 1 }, () => at++);
    rows.push(row);
    row.forEach((index, place) => (place === 0 || place === r ? sides : inner).push(index));
  }
  return { rows, sides, inner };
}

export const sumAt = (values, indexes) => indexes.reduce((sum, index) => sum + values[index], 0);
