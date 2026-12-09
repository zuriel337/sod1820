// The reusable "חישוב" button + calculation stage (ZURIEL 8.12.2026, task 337 "מחשבון 2029 — עומק בתוך המחשבון").
// Pure model only: no engine, no registry, no network. The stage draws the ONE canonical SpatialMethodStage2029 from the ONE canonical trace
// (gematria_method_trace); everything below only decides what a tab shows and where the stage sits in a grid.
import { isReportableValue } from "./calculator2029Input.js";

const clean = (value) => value == null ? "" : String(value).trim();

/** The five tabs of a calculation stage, in reading order. */
export const CALCULATION_STAGE_TABS = Object.freeze([
  Object.freeze({ key: "illustration", label: "המחשה" }),
  Object.freeze({ key: "steps", label: "שלבים" }),
  Object.freeze({ key: "meaning", label: "משמעות" }),
  Object.freeze({ key: "compare", label: "השוואה" }),
  Object.freeze({ key: "research", label: "מחקר" }),
]);

/**
 * The distinction the owner asked to keep (ZURIEL 8.12.2026): the calculation illustration, the cumulative opening, the method lens, direct decoding and Raziel are FIVE
 * capabilities with five owners. The stage never merges them; its research tab names each one and hands over to its own owner.
 */
export const CALCULATION_CAPABILITIES = Object.freeze([
  Object.freeze({ key: "illustration", label: "המחשת חישוב", hint: "איך השיטה מגיעה למספר, צעד אחר צעד. זה מה שמוצג כאן." }),
  Object.freeze({ key: "opening", label: "פתיחה מצטברת", hint: "פירוק הביטוי למילים ולחלקים דרך אותו מנוע קנוני. לא שיטה חדשה." }),
  Object.freeze({ key: "lens", label: "עדשת שיטה", hint: "ביטויים אחרים שמאומתים באותה שיטה ובאותו ערך, עם הפרדה בין עצמאי לתלוי." }),
  Object.freeze({ key: "direct", label: "פענוח ישיר", hint: "פרשנות בלחיצה: הפרשן (Claude), האנליטי (Gemini) והשוואה, בשיטה אחת או בכולן. בלי רזיאל ובלי זיכרון אישי." }),
  Object.freeze({ key: "raziel", label: "רזיאל", hint: "ליווי ושיחה על הבחירה הזאת. אינו מחשב ואינו מכריע." }),
]);

/** Index (among the tiles) of the last tile of the grid row that holds `index`; the stage opens right after it, spanning the whole row. */
export function lastIndexOfGridRow(index, columns, total) {
  const count = Math.max(0, Math.floor(Number(total) || 0));
  if (!count) return -1;
  const cols = Math.max(1, Math.floor(Number(columns) || 1));
  const at = Math.min(Math.max(0, Math.floor(Number(index) || 0)), count - 1);
  return Math.min(count - 1, (Math.floor(at / cols) + 1) * cols - 1);
}

/** Number of tracks of a CSS grid from its computed `grid-template-columns` ("104px 104px 104px"); a single track or an unreadable value is one column. */
export function gridColumnCount(template) {
  const tracks = clean(template).split(/\s+/).filter((part) => /^[\d.]+(px|%|fr|em|rem)$/.test(part));
  return Math.max(1, tracks.length);
}

/** The tab after/before `current` (wrapping), for arrow-key movement; `rtl` flips the arrows because the first tab sits on the right. */
export function nextTabKey(current, key, { rtl = true } = {}) {
  const keys = CALCULATION_STAGE_TABS.map((tab) => tab.key);
  const at = Math.max(0, keys.indexOf(current));
  if (key === "Home") return keys[0];
  if (key === "End") return keys[keys.length - 1];
  const forward = rtl ? "ArrowLeft" : "ArrowRight";
  const backward = rtl ? "ArrowRight" : "ArrowLeft";
  if (key === forward) return keys[(at + 1) % keys.length];
  if (key === backward) return keys[(at - 1 + keys.length) % keys.length];
  return current;
}

/**
 * The comparison tab: every canonical method's value for the SAME expression, those equal to the active value first. Only values the profile already holds;
 * a preview row or a value that is not reportable (0 / missing) is never listed as a result. A count of equal methods is a count of METHODS, not of independent
 * evidence (the same wording the Pro calculator already uses), so the readout always says so.
 */
export function buildComparisonModel(rows = [], activeKey, activeValue) {
  const active = isReportableValue(activeValue) ? Number(activeValue) : null;
  const listed = (Array.isArray(rows) ? rows : [])
    .filter((row) => row && !row.previewOnly && isReportableValue(row.computedValue))
    .map((row) => ({ methodKey: clean(row.methodKey), label: clean(row.publicLabel || row.label || row.displayLabel || row.methodKey), value: Number(row.computedValue) }))
    .filter((row) => row.methodKey);
  const same = listed.filter((row) => active != null && row.value === active && row.methodKey !== activeKey);
  const other = listed.filter((row) => row.methodKey !== activeKey && !same.includes(row));
  const readout = same.length
    ? `אותו ערך מופיע ב־${same.length + 1} שיטות · ספירת שיטות, לא ראיות עצמאיות`
    : "אין שיטה נוספת עם אותו ערך לביטוי הזה";
  return Object.freeze({ active, same, other, readout, total: listed.length });
}

/** The label of the small button; the open state is spoken, not only coloured. */
export function calculationButtonLabel(methodLabel, open) {
  const name = clean(methodLabel) || "השיטה";
  return open ? `סגור את המחשת החישוב של ${name}` : `הצג את המחשת החישוב של ${name}`;
}

/** A tile may carry the button only when its value is a reportable canonical result of a registered (non-preview) method. */
export function tileHasCalculation(method) {
  return Boolean(method && !method.previewOnly && isReportableValue(method.computedValue) && clean(method.methodKey) && !clean(method.methodKey).startsWith("en_"));
}
