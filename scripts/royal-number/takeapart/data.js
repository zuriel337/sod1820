// The same frozen engine reading as ../forms/data.js, with the further methods read on 24.12.2026 through
// public.gematria_method_trace and the per-letter functions fn_kadmi_letter. Nothing is calculated here.
export { LETTERS, ALEF, WORDS, base, letter, TAKEN } from "../forms/data.js";

// fn_kadmi_letter: what each letter is worth in משולש (קדמי)
export const KADMI = { א: 1, ב: 3, ג: 6, ד: 10, ה: 15, ו: 21, ז: 28, ח: 36, ט: 45, י: 55, כ: 75, ל: 105, מ: 145, נ: 195, ס: 255, ע: 325, פ: 405, צ: 495, ק: 595, ר: 795, ש: 1095, ת: 1495 };

// word: [kadmi, ribua, stair, gadol, siduri, hidden (מילוי בלבד)]
const row = (kadmi, ribua, stair, gadol, siduri, hidden, rows) => ({ kadmi, ribua, stair, gadol, siduri, hidden, rows });
export const MORE = {
  משיח: row(1331, 1088, 702, 358, 52, 520, [40, 340, 350, 358]),
  נחש: row(1326, 466, 966, 358, 43, 526, [50, 58, 358]),
  אהבה: row(34, 28, 37, 13, 13, 540, [1, 6, 8, 13]),
  אחד: row(47, 23, 29, 13, 13, 950, [1, 9, 13]),
  אמת: row(1641, 483, 1281, 441, 36, 166, [1, 41, 441]),
  שלום: row(1366, 1342, 538, 936, 52, 160, [300, 330, 336, 376]),
  תורה: row(2326, 2023, 1032, 611, 53, 352, [400, 406, 606, 611]),
  ישראל: row(2051, 1882, 1364, 541, 64, 534, [10, 310, 510, 511, 541]),
  בראשית: row(3444, 2336, 4055, 913, 76, 916, [2, 202, 203, 503, 513, 913]),
  משה: row(1255, 725, 655, 345, 39, 110, [40, 340, 345]),
  דוד: row(41, 28, 28, 14, 14, 876, [4, 10, 14]),
  אור: row(817, 215, 613, 207, 27, 436, [1, 7, 207]),
  חי: row(91, 26, 28, 18, 18, 420, [8, 18]),
  גאולה: row(148, 102, 168, 45, 27, 260, [3, 4, 10, 40, 45]),
};
