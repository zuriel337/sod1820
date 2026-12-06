import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { worldChannelOccurrenceHref } from "../../lib/research/worldContributorSourceLocator.js";

export default function ZviFindingOccurrences2029({ findingId, members = [], returnTo, sourceAllowed = null, openDestination = null }) {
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
  const destination = (href, label) => openDestination
    ? <button type="button" className="sod29-action" onClick={() => openDestination(href)}>{label}</button>
    : <Link to={href} state={{ returnTo }}>{label}</Link>;
  return <details onToggle={event => { if (event.currentTarget.open) setOpened(true); }}>
    <summary>{rows.length > 1 ? `${rows.length} הופעות · ${sources.size} מקורות` : "הופעות מקור"}</summary>
    {opened && !result ? <p role="status">בודק הופעות נוספות בקורא הציבורי…</p> : null}
    {result?.failed ? <p role="status">קריאת הופעות נוספות נכשלה.</p> : null}
    {result && !result.failed && !result.complete ? <p>מוצגות ההופעות הזמינות בחלון הקריאה.</p> : null}
    {sources.size > 1 ? <p>הופעות בכמה הודעות. עצמאות הראיות טרם נקבעה.</p> : null}
    <ul>{rows.map(row => {
      const preciseHref = worldChannelOccurrenceHref(row.sourceRef, { focusedFinding: row.id, via: "zvi" });
      return <li key={row.id}>
        {row.sourceHref && (!sourceAllowed || sourceAllowed(row.sourceHref)) ? destination(preciseHref || row.sourceHref, "הודעת המקור") : null}
        {row.createdAt ? <> · {bilingualDateLabel(row.createdAt)}</> : null}
        {row.findingHref ? <> · {destination(row.findingHref, "פרטי ההופעה")}</> : null}
      </li>;
    })}</ul>
    {result?.numberLink?.href ? <p>
      {destination(result.numberLink.href, `דף המספר ${result.numberLink.value}`)}{" · "}
      {result.numberLink.basis === "documented_attachment" ? "חיבור מתועד בעץ"
        : "חישוב מאומת לביטוי שמופיע במקור"}
    </p> : null}
    {result?.topics?.length ? <ul>{result.topics.map(topic => <li key={topic.topicId}>
      {destination(topic.href, topic.title)}{" · "}
      {topic.connectionState === "documented_attachment" ? "חיבור מתועד" : "שיוך בבדיקה"}
    </li>)}</ul> : null}
    {result?.related?.length ? <>
      <p>נוסחים דומים לבדיקה. כל ממצא והמקור שלו מוצגים בנפרד.</p>
      <ul>{result.related.map(row => <li key={row.id}>{destination(row.findingHref, row.title)}</li>)}</ul>
    </> : null}
  </details>;
}
