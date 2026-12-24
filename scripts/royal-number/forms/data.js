// A frozen reading of the registered engine (public.gematria_method_trace and its per-letter companion
// functions), taken 24.12.2026. Nothing here is calculated by the page: check.mjs re-reads it against
// itself and against gematriaCore to catch a copying mistake.

// letter: [spelled name, miluy, miluy demiluy, atbash value, albam value]
export const LETTERS = {
  א: ["אלף", 111, 266, 400, 30], ב: ["בית", 412, 848, 300, 40], ג: ["גימל", 83, 257, 200, 50], ד: ["דלת", 434, 924, 100, 60],
  ה: ["הי", 15, 35, 90, 70], ו: ["ויו", 22, 64, 80, 80], ז: ["זין", 67, 193, 70, 90], ח: ["חית", 418, 854, 60, 100],
  ט: ["טית", 419, 855, 50, 200], י: ["יוד", 20, 476, 40, 300], כ: ["כף", 100, 181, 30, 400], ל: ["למד", 74, 588, 20, 1],
  מ: ["מם", 80, 160, 10, 2], נ: ["נון", 106, 234, 9, 3], ס: ["סמך", 120, 300, 8, 4], ע: ["עין", 130, 256, 7, 5],
  פ: ["פא", 81, 192, 6, 6], צ: ["צדי", 104, 558, 5, 7], ק: ["קוף", 186, 289, 4, 8], ר: ["ריש", 510, 890, 3, 9],
  ש: ["שין", 360, 486, 2, 10], ת: ["תיו", 416, 458, 1, 20],
};
export const ALEF = "אבגדהוזחטיכלמנסעפצקרשת";
const FINALS = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };
export const base = c => FINALS[c] || c;
export const letter = c => LETTERS[base(c)];

// word: [ragil, miluy, miluy demiluy, misratar, atbash, albam, misratar steps]
const row = (ragil, miluy, demiluy, misratar, atbash, albam, steps) => ({ ragil, miluy, demiluy, misratar, atbash, albam, steps });
export const WORDS = {
  משיח: row(358, 878, 1976, 552, 112, 412, [260, 290, 2]),
  נחש: row(358, 884, 1574, 334, 71, 113, [42, 292]),
  אהבה: row(13, 553, 1184, 10, 880, 210, [4, 3, 3]),
  אחד: row(13, 963, 2044, 11, 560, 190, [7, 4]),
  אמת: row(441, 607, 884, 399, 411, 52, [39, 360]),
  שלום: row(376, 536, 1298, 328, 112, 93, [270, 24, 34]),
  תורה: row(611, 963, 1447, 783, 174, 179, [394, 194, 195]),
  ישראל: row(541, 1075, 2706, 618, 465, 350, [290, 100, 199, 29]),
  בראשית: row(913, 1829, 3424, 1376, 746, 409, [198, 199, 299, 290, 390]),
  משה: row(345, 455, 681, 555, 102, 82, [260, 295]),
  דוד: row(14, 890, 1912, 4, 280, 200, [2, 2]),
  אור: row(207, 643, 1220, 199, 483, 119, [5, 194]),
  חי: row(18, 438, 1330, 2, 100, 400, [2]),
  גאולה: row(45, 305, 1210, 56, 790, 231, [2, 5, 24, 25]),
};
export const TAKEN = "24.12.2026";
