// PREVIEW ONLY · 337 · קיר החיפושים ודופק המציאות. This file is the place of two readers that do not exist yet, and it never goes to main.
// REALITY: real figures, computed once on 28.12.2026 from public rows only (documentation of the gallery, published ciphers, findings whose calculation the engine verified, approved topics, documented tree links), and every event or source is counted once (reality_pulse.query.sql).
//   A mark is MMDD, a kind (d documentation, c cipher, f finding, g a gematria of a public message that the engine confirmed and that is not a finding yet), how many different sources that day (repeats are already out), and after "a" how many of them were approved (of a documentation: in how many the number is the centre). Nothing is taken from a closed community. No search, no view and no visitor is in it.
// WALL: examples. They are expressions that the site itself published, never something a person typed. The site has no search that was made under a public notice, so there is nothing real to show.
const N = (n, marks, all, first, prev, topics, tree, ciphers) => ({ n, marks, all, first, prev, topics, tree, ciphers });
export const REALITY_ANSWER = Object.freeze({ version: 1, through: "2026-12-28", days: 90, rivers: [14, 16, 45], numbers: [
  N(14, "1216d1a1 1102d1a1 1001d1a1 1001f1", 276, "2015-12-01", "2026-08-27", 3, 0, 1),
  N(16, "1216d1a1 1214g1 1214d1a1 1102d1", 106, "2015-11-01", "2025-09-01", 1, 0, 0),
  N(424, "1226d1 1106d1a1 1020f1a1", null, null, "2026-08-20", 0, 0, 0),
  N(787, "1029g1 1026f1a1 1019f2a1 1018f2a1 1016f4a4 1015f2a1 1010f1 1008f1 1004f1a1 1002f1a1 0930f6a5", 19, "2026-09-10", "2026-09-26", 0, 1, 0),
  N(1237, "1224f3a3 1126f3a3 1112g1 1111g1 1109d1a1 1015f1", null, "2016-12-01", "2026-09-15", 4, 4, 0),
  N(75, "1221d1 1006f1a1 1001d1", null, "2015-11-01", "2026-08-25", 1, 1, 0),
  N(254, "1108g1 1102f1a1 1101f1a1", null, "2020-06-01", "2026-07-13", 1, 0, 0),
  N(620, "1020f1a1 1018f1 1017f2a1 1015f1a1 1013f1a1", 20, "2026-07-10", "2026-09-24", 1, 2, 0),
  N(1073, "1126f4a4 1015f1 1013f1a1 1004f2a2 1003f1a1 1002f3a3", 5, "2026-10-02", null, 0, 1, 0),
  N(292, "1015f1a1 1013f1a1 1012f2a1 1011f1a1", 4, "2026-10-11", null, 0, 0, 0),
  N(146, "1011f1 1009f1 1003f1a1 1001f2a2", 4, "2026-10-01", null, 0, 0, 0),
  N(1074, "1014f1 1003f1a1 1002f1a1", 3, "2026-10-02", null, 0, 0, 0),
  N(31, "1019f2 1015f2a2 1004f1a1", 11, "2018-05-01", "2026-08-09", 0, 0, 0),
  N(73, "1015f1 1012f1 1010f1", 9, "2019-07-01", "2026-09-16", 0, 1, 0),
  N(227, "1010f2a2 1009f1a1 1008f1", 6, "2019-09-01", "2026-08-05", 0, 0, 0),
  N(454, "1010f2a2 1008f2 1007f1", 3, "2026-10-07", null, 0, 0, 0),
] });
const W = (source, kind, term, value, when) => ({ source, kind, term, value, when });
export const WALL_ANSWER = Object.freeze({ version: 1, sample: true, rows: [
  W("calc", "phrase", "משיח", 358, "now"), W("cipher", "phrase", "אור הגאולה", 257, "now"), W("calc", "number", null, 787, "now"), W("calc", "new", null, 424, "now"),
  W("calc", "verse", "בראשית ברא אלהים", 1202, "hour"), W("calc", "phrase", "בית המקדש", 861, "hour"), W("calc", "number", null, 14, "hour"), W("cipher", "phrase", "ירושלים", 596, "hour"), W("calc", "new", null, 611, "hour"),
  W("calc", "phrase", "שמע ישראל", 951, "day"), W("calc", "phrase", "תורה", 611, "day"), W("cipher", "new", null, 743, "day"), W("calc", "number", null, 1237, "day"), W("calc", "phrase", "אמת", 441, "day"), W("calc", "new", null, 1073, "day"),
] });
// GROUPS: real figures, computed once on 28.12.2026: the public messages of the two open research groups, whole days, Israel time, every message once.
//   Only messages that were taken in for the public and are not private. Nothing is taken from a closed group, and there is no name and no text here.
const MONTHS = { "2026-11": [11, 9, 12, 15, 16, 5, 7, 8, 18, 14, 11, 29, 22, 4, 25, 13, 7, 5, 8, 6, 1, 11, 15, 32, 9, 14, 6, 8, 20, 18], "2026-12": [13, 17, 27, 51, 14, 10, 11, 26, 26, 19, 21, 11, 16, 23, 6, 14, 15, 5, 7, 20, 9, 13, 2, 10, 7, 11, 12] };
export const GROUPS_ANSWER = Object.freeze({ version: 1, after: "2026-10-31", through: "2026-12-27", total: 795,
  groups: [{ id: "torat-haremez", now: 54, before: 87 }, { id: "gilui-yomi", now: 10, before: 3 }],
  cal: Object.fromEntries(Object.entries(MONTHS).flatMap(([m, list]) => list.map((n, i) => [`${m}-${String(i + 1).padStart(2, "0")}`, n]))),
  hours: [
    [6, 5, 9, 1, 3, 6, 2, 7, 3, 0, 1, 6, 16, 7, 5, 7, 4, 3, 5, 10, 10, 7, 6, 4],
    [2, 0, 0, 0, 1, 6, 3, 8, 6, 0, 0, 4, 0, 6, 11, 19, 7, 2, 9, 14, 10, 1, 2, 5],
    [4, 0, 3, 1, 2, 0, 6, 3, 8, 6, 0, 0, 5, 7, 10, 11, 6, 1, 3, 25, 2, 12, 2, 6],
    [3, 0, 0, 0, 0, 1, 1, 1, 10, 6, 5, 3, 1, 4, 3, 12, 5, 0, 20, 5, 4, 12, 2, 1],
    [1, 4, 1, 0, 0, 0, 4, 6, 9, 1, 8, 2, 2, 2, 13, 11, 7, 1, 11, 10, 16, 16, 11, 2],
    [2, 4, 4, 3, 2, 1, 3, 10, 3, 10, 16, 8, 18, 23, 10, 4, 2, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 9, 17, 3, 14, 11, 8]
  ] });
