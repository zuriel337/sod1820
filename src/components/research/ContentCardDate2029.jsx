import React from "react";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";
import { relativeTimeLabel } from "../../lib/relativeTime2029.js";

export default function ContentCardDate2029({ value, label, recentRelative = false }) {
  const date = formatFullContentCardDate(value);
  const age = recentRelative && date?.dateTime.includes("T") ? Date.now() - Date.parse(date.dateTime) : NaN;
  const relative = age >= 0 && age < 86_400_000 ? relativeTimeLabel(date.dateTime) : "";
  return <small className="sod29-muted">
    {label} · {date ? <time dateTime={date.dateTime}>{date.hebrew} · <bdi dir="ltr">{date.gregorian}</bdi></time> : "לא צוין"}
    {relative ? ` · ${relative}` : null}
  </small>;
}
