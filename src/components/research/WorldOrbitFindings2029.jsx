import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { worldExactSourceHref } from "../../lib/research/worldExactSource2029.js";
import ContentCardDate2029 from "./ContentCardDate2029.jsx";

// Editorial captions for existing public findings. The actual findings and
// messages always open in their canonical readers, which read them by ID.
const selections = [
  { id: "a79afbf4-0b2d-416e-a695-162da2158fbd", sourceId: "95371cd2-d212-4341-afd1-995fecf84e88",
    title: "הר הזיתים ומחזוריות", value: 677, date: "2026-10-22T00:37:27.485372Z" },
  { id: "c2eaec59-0a50-4ab6-93ab-6597e4423266", sourceId: "bc0aa8ce-30fc-4a22-b42d-113a456f5e58",
    title: "שרית ועוד שרית, סוד כפול י־הוה", value: 1820, date: "2026-10-21T22:27:35.321475Z" },
  { id: "abdf6745-6aeb-4d18-a7c9-022b7c5c8747", sourceId: "2c0abe32-fcfb-4f05-8d0a-d1e5ac84d874",
    title: "אמת ושבעים ואחד", value: 441, date: "2026-10-21T21:53:32.641421Z" },
  { id: "bc6c3827-688f-4e68-82df-d6beb824093a", sourceId: "448c54d8-94fe-4428-9039-c9b2fbfd2725",
    title: "אחות קטנה ואליך ישברו", value: 579, date: "2026-09-19T23:12:29.187274Z" },
];
const storageKey = "sod29.world.orbitFinding";
const anchorFor = (id) => `world-orbit-finding-${id}`;

function pickFinding() {
  let previous;
  try { previous = sessionStorage.getItem(storageKey); } catch { /* storage is optional */ }
  const pool = selections.filter((entry) => entry.id !== previous);
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export default function WorldOrbitFindings2029({ children, showFindings }) {
  const location = useLocation();
  const [random] = useState(pickFinding);
  const requested = new URLSearchParams(location.search).get("orbit");
  const requestedIndex = selections.findIndex((entry) => entry.id === requested);
  const firstIndex = requestedIndex < 0 ? selections.findIndex((entry) => entry.id === random) : requestedIndex;
  const chosen = selections[firstIndex];
  const other = selections[(firstIndex + 1) % selections.length];

  useEffect(() => {
    if (!showFindings) return;
    try { sessionStorage.setItem(storageKey, chosen.id); } catch { /* storage is optional */ }
    if (!location.hash.startsWith("#world-orbit-finding-")) return;
    const card = document.getElementById(location.hash.slice(1));
    card?.scrollIntoView({ block: "center" });
    card?.querySelector("a")?.focus({ preventScroll: true });
  }, [chosen.id, location.hash, showFindings]);

  function card(entry) {
    const anchor = anchorFor(entry.id);
    const returnTo = `/world?orbit=${chosen.id}#${anchor}`;
    return <article id={anchor} key={entry.id} className="sod29-world-orbit-finding">
      <bdi className="sod29-orbit-finding-value">{entry.value}</bdi>
      <h2><Link to={`/world?${new URLSearchParams({ finding: entry.id, returnTo })}`}>{entry.title}</Link></h2>
      <small>צבי (OPOC)</small>
      <ContentCardDate2029 label="נוסף למחקר" value={entry.date} />
      <Link className="sod29-orbit-finding-source" to={worldExactSourceHref(`channel_updates:${entry.sourceId}`)}
        state={{ returnTo }}>הודעת המקור</Link>
    </article>;
  }

  return <div className={showFindings ? "sod29-world-orbit-stage" : undefined}>
    {showFindings ? card(chosen) : null}
    {children}
    {showFindings ? card(other) : null}
  </div>;
}
