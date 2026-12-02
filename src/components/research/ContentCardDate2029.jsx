import React from "react";
import { formatFullContentCardDate } from "../../lib/research/contentCardDate2029.js";

export default function ContentCardDate2029({ value, label }) {
  const date = formatFullContentCardDate(value);
  return <small className="sod29-muted">
    {label} · {date ? <time dateTime={date.dateTime}>{date.hebrew} · <bdi dir="ltr">{date.gregorian}</bdi></time> : "לא צוין"}
  </small>;
}

export const renderFindingCardDate = (value) => <ContentCardDate2029 label="נוסף למחקר" value={value} />;
