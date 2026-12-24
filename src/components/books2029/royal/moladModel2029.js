// The author's rule under the tables of the Megillot (p.43): which molad falls on a given moment of the week.
// Parts are counted from the evening that opens Sunday. All of it is whole-number arithmetic on the constants he prints.
import { AHAVAT_MOLAD_2029 as RULE } from "../../../data/ahavatTorahMegillotSecond2029.js";

export const DAYS = Object.freeze(["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"]);
export const PARTS = 1080, DAY = 24 * PARTS;
const wrap = value => ((value % RULE.week) + RULE.week) % RULE.week;
export const momentOf = ({ day, hour, part }) => (day * 24 + hour) * PARTS + part;
export const splitMoment = moment => ({ day: Math.floor(moment / DAY), hour: Math.floor(moment % DAY / PARTS), part: moment % PARTS });
export const moladOf = months => wrap(RULE.beharad + wrap(RULE.month) * (months % RULE.week));
// 74,377 months move the molad by one part, so every part away from the first molad costs 74,377 months.
export const monthsTo = moment => wrap(moment - RULE.beharad) * RULE.months % RULE.week;
export const tishrei = year => Math.floor((235 * (year - 1) + 1) / 19);
export function yearOf(months) { let year = Math.floor(months * 19 / 235) + 1; while (tishrei(year + 1) <= months) year++; while (tishrei(year) > months) year--; return { year, month: months - tishrei(year) + 1 }; }
const PLAIN = ["תשרי", "חשוון", "כסלו", "טבת", "שבט", "אדר", "ניסן", "אייר", "סיוון", "תמוז", "אב", "אלול"], LEAP = [...PLAIN.slice(0, 5), "אדר א׳", "אדר ב׳", ...PLAIN.slice(6)];
export const monthsOf = year => (tishrei(year + 1) - tishrei(year) === 13 ? LEAP : PLAIN);
export const monthName = months => { const { year, month } = yearOf(months); return { year, name: monthsOf(year)[month - 1] }; };
