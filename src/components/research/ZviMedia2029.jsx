import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";
import { zviMediaCards } from "../../lib/research/zviMediaDuplicateProjection2029.js";

export default function ZviMedia2029({ items }) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    let active = true;
    zviMediaCards(items).then(groups => { if (active) setResult({ items, groups }); })
      .catch(() => { if (active) setResult({ items, error: true }); });
    return () => { active = false; };
  }, [items]);
  const [limit, setLimit] = useState(12);
  if (result?.items !== items) return <p role="status">פותח את המדיה…</p>;
  if (result.error) return <p role="status">קריאת המדיה נכשלה.</p>;
  const { groups } = result;
  return <div aria-label="מדיה מקורפוס צבי">
    <p>{groups.length} פריטי מדיה בתצוגה · {groups.reduce((total, group) => total + group.items.length, 0)} הופעות מקור</p>
    <div className="sod29-world-public-material-grid">
      {groups.slice(0, limit).map(({ key, mediaKind, items: occurrences }) => {
        const item = occurrences[0];
        return <article key={key}>
          <h3>{item.title}</h3>
          {mediaKind === "image" ? <img loading="lazy" decoding="async" src={item.mediaUrl} alt="" /> : null}
          {occurrences.length > 1 ? <details>
            <summary>{occurrences.length} הודעות עם אותו קובץ</summary>
            <ul>{occurrences.map(occurrence => <li key={occurrence.sourceRef}>
              <Link to={worldChannelOccurrenceHref(occurrence.sourceRef, { via: "zvi" })}>{occurrence.title}</Link>
              {occurrence.date ? <> · {bilingualDateLabel(occurrence.date)}</> : null}
            </li>)}</ul>
          </details> : <Link to={worldChannelOccurrenceHref(item.sourceRef, { via: "zvi" })}>למקור המדויק</Link>}
        </article>;
      })}
    </div>
    {groups.length > limit ? <button className="sod29-action" type="button" onClick={() => setLimit(current => current + 12)}>עוד מדיה</button> : null}
  </div>;
}
