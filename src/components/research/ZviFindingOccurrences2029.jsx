import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";

export default function ZviFindingOccurrences2029({ findingId, members = [], returnTo, sourceAllowed = null }) {
  const [opened, setOpened] = useState(false);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!opened) return undefined;
    let active = true;
    import("../../lib/research/worldPublicFindingReader.js")
      .then(({ fetchZviFindingOccurrences }) => fetchZviFindingOccurrences(findingId))
      .then(value => { if (active) setResult(value); })
      .catch(() => { if (active) setResult({ failed: true }); });
    return () => { active = false; };
  }, [findingId, opened]);

  const rows = [...new Map([...members, ...(result?.rows || [])].map(row => [row.id, row])).values()];
  const sources = new Set(rows.map(row => row.sourceRef).filter(Boolean));
  return <details onToggle={event => { if (event.currentTarget.open) setOpened(true); }}>
    <summary>{rows.length > 1 ? `${rows.length} הופעות · ${sources.size} מקורות` : "הופעות מקור"}</summary>
    {opened && !result ? <p role="status">בודק הופעות נוספות בקורא הציבורי…</p> : null}
    {result?.failed ? <p role="status">קריאת הופעות נוספות נכשלה.</p> : null}
    {result && !result.failed && !result.complete ? <p>מוצגות ההופעות הזמינות בחלון הקריאה.</p> : null}
    <ul>{rows.map(row => <li key={row.id}>
      {row.sourceHref && (!sourceAllowed || sourceAllowed(row.sourceHref)) ? <Link to={row.sourceHref}>הודעת המקור</Link> : null}
      {row.createdAt ? <> · {bilingualDateLabel(row.createdAt)}</> : null}
      {row.findingHref ? <> · <Link to={row.findingHref} state={{ returnTo }}>פרטי ההופעה</Link></> : null}
    </li>)}</ul>
  </details>;
}
