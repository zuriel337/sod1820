import { hebrewDayNumeral } from "./timeline2029.js";

const CIVIL_DATE = /^\d{4}-\d{2}-\d{2}$/;
const INSTANT = /^\d{4}-\d{2}-\d{2}[T ](?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)$/i;
const jerusalemDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jerusalem", calendar: "gregory", year: "numeric", month: "2-digit", day: "2-digit",
});
const hebrewDay = new Intl.DateTimeFormat("he-u-ca-hebrew", {
  timeZone: "UTC", year: "numeric", month: "long", day: "numeric",
});
const ONES = "אבגדהוזחט";
const TENS = "יכלמנסעפצ";
const HUNDREDS = "קרשת";

function punctuate(letters) {
  return letters.length === 1 ? `${letters}׳` : `${letters.slice(0, -1)}״${letters.at(-1)}`;
}

function hebrewYear(year) {
  const thousands = Math.floor(year / 1000);
  let rest = year % 1000;
  let letters = "ת".repeat(Math.floor(rest / 400));
  rest %= 400;
  letters += HUNDREDS[Math.floor(rest / 100) - 1] || "";
  rest %= 100;
  letters += rest === 15 ? "טו" : rest === 16 ? "טז" : (TENS[Math.floor(rest / 10) - 1] || "") + (ONES[rest % 10 - 1] || "");
  const prefix = thousands > 0 && thousands <= 9 ? `${ONES[thousands - 1]}׳` : thousands ? `${thousands}׳` : "";
  return prefix + (letters ? punctuate(letters) : "");
}

/** Full public card date. Civil dates stay on that date; instants use the Israeli calendar day. */
export function formatFullContentCardDate(value) {
  const input = typeof value === "string" ? value.trim() : "";
  if (!CIVIL_DATE.test(input) && !INSTANT.test(input)) return null;
  const originDay = input.slice(0, 10);
  const noon = new Date(`${originDay}T12:00:00Z`);
  if (!Number.isFinite(+noon) || noon.toISOString().slice(0, 10) !== originDay || originDay.startsWith("0000")) return null;
  const dateTime = CIVIL_DATE.test(input) ? input : input.replace(" ", "T").replace(/z$/i, "Z").replace(/([+-]\d{2})$/, "$1:00");
  const date = dateTime === originDay ? noon : new Date(dateTime);
  if (!Number.isFinite(+date)) return null;
  const local = Object.fromEntries(jerusalemDay.formatToParts(date).map(({ type, value: part }) => [type, part]));
  const localNoon = new Date(`${local.year.padStart(4, "0")}-${local.month}-${local.day}T12:00:00Z`);
  if (!Number.isFinite(+localNoon)) return null;
  const hebrew = Object.fromEntries(hebrewDay.formatToParts(localNoon).map(({ type, value: part }) => [type, part]));
  return {
    hebrew: `${hebrewDayNumeral(hebrew.day)} ב${hebrew.month} ${hebrewYear(Number(hebrew.year))}`,
    gregorian: `${local.day}.${local.month}.${local.year.padStart(4, "0")}`,
    dateTime,
  };
}

export function fullContentCardDateLabel(value, missing = "") {
  const date = formatFullContentCardDate(value);
  return date ? `${date.hebrew} · ${date.gregorian}` : missing;
}
