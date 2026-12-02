// relative_time_display_law v5: full dates in both calendars. Relative time is an optional addition.
import { timeAgoHe } from "./format.js";
import { formatFullContentCardDate } from "./research/contentCardDate2029.js";
import { formatBilingualDate } from "./research/timeline2029.js";

// A timestamp up to this far ahead of the clock is clock skew between the device and the server ("לפני רגע"); anything later is a
// future time and must never read as "ago".
export const FUTURE_SKEW_MS = 5 * 60 * 1000;

/** Main Home only. "לפני 3 ימים" / "אתמול" / "לפני שעה". Missing or invalid input returns `missing` (never a date).
 *  A genuinely future time returns the bilingual date instead of a false "לפני …". */
export function relativeTimeLabel(value, missing = "") {
  if (!value) return missing;
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return missing;
  if (time - Date.now() > FUTURE_SKEW_MS) return timelineDateLabel(value, missing);
  return timeAgoHe(value);
}

export function timelineDateLabel(value, missing = "") {
  const date = formatBilingualDate(value);
  return date ? `${date.hebrew} · ${date.gregorian}` : missing;
}

/** Full Hebrew and Gregorian dates. Missing or invalid input returns `missing`. */
export function bilingualDateLabel(value, missing = "") {
  const date = formatFullContentCardDate(value instanceof Date && Number.isFinite(+value) ? value.toISOString() : value);
  return date ? `${date.hebrew} · ${date.gregorian}` : missing;
}

/** Full calendars are always visible. A civil date can express age in days without assigning a publication hour. */
export function recordTimeLabel(value, mode = "bilingual", missing = "") {
  const full = bilingualDateLabel(value);
  if (!full || mode === "bilingual") return full || missing;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    const localDay = formatFullContentCardDate(new Date(Date.now()).toISOString()).gregorian.split(".").reverse().join("-");
    const days = (Date.parse(localDay) - Date.parse(value.trim())) / 86400000;
    return days < 0 ? full : `${full} · ${days ? timeAgoHe(Date.now() - days * 86400000) : "היום"}`;
  }
  return new Date(value).getTime() > Date.now() ? full : `${full} · ${relativeTimeLabel(value)}`;
}
