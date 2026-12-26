// The priestly blessing (Numbers 6:24-26) as a structure: its fifteen words, in the order they are written, in five rows of one to five words.
// One source for the room of the crossings and for Post 5084. Only the words and their places stand here; every value is counted by the site's own letters.
import { calcGem } from "../gematriaCore.js";

export const BIRKAT_ROWS = Object.freeze([["יברכך"], ["יהוה", "וישמרך"], ["יאר", "יהוה", "פניו"], ["אליך", "ויחנך", "ישא", "יהוה"], ["פניו", "אליך", "וישם", "לך", "שלום"]]);
export const BIRKAT_SPATIAL_ID = "sg_birkat_kohanim_outer_inner_v1", BIRKAT_POST = "/post/birkat-kohanim-spatial-1820-898";

/** The frame is the first and the last word of every row; what stands between them is the heart. */
export const BIRKAT_STONES = Object.freeze(BIRKAT_ROWS.flatMap((words, row) => words.map((word, at) => Object.freeze({ id: `${row}-${at}`, row, at, word, value: calcGem(word), heart: at > 0 && at < row }))));
export const sumOf = stones => stones.reduce((total, stone) => total + stone.value, 0);
export const FRAME = BIRKAT_STONES.filter(stone => !stone.heart), HEART = BIRKAT_STONES.filter(stone => stone.heart);

/** What the heart meets: an expression of the site with the same number, in the same method. */
export const MEETS = Object.freeze({ words: ["פנים", "חדשות"], phrase: "פנים חדשות", method: "רגיל", value: calcGem("פנים חדשות") });
export const CROSS_EXAMPLE = Object.freeze({ expression: MEETS.phrase, method: MEETS.method, resultValue: MEETS.value });
/** The author of the book of the site prints the Name as ידו״ד, and so does the whole Hall. */
export const printed = word => word.replace(/יהוה/g, "ידו״ד");
