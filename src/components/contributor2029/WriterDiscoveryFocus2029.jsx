import React, { useState } from "react";
import { Link } from "react-router-dom";
import GematriaLine2029 from "../experience2029/GematriaLine2029.jsx";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { NUMBER_PAGE_BASE } from "../../lib/research/numberPageAddress.js";

// "הגילויים האחרונים" at the head of a writer page (337, 24.12.2026): the writer's newest public gematria, newest first, each as the site's one gematria line
// (the exact value in the medallion, the phrase, the method). Dates are the source dates; nothing is promoted by re-dating or re-attributed. The full history opens below.
export const WRITER_DISCOVERIES_SHOWN = 6;

/** The writer's whole history by number: each number opens to its phrases and leads to its own page. One list, used here and on the writer's tree. */
export function WriterDiscoveryGroups2029({ groups }) {
  return <ul className="pc-discovery-groups">
    {groups.map(group => <li key={group.value} className="pc-discovery-group"><details>
      <summary>
        <Link to={`${NUMBER_PAGE_BASE}/${group.value}`} onClick={event => event.stopPropagation()}><bdi className="pc-number">{group.value}</bdi></Link>
        <span className="pc-discovery-count">{group.count === 1 ? "גימטריה אחת" : `${group.count} גימטריות`}{group.total > group.count ? ` מתוך ${group.total}` : ""}</span>
        {bilingualDateLabel(group.latestAt) ? <time dateTime={group.latestAt}>{bilingualDateLabel(group.latestAt)}</time> : null}
      </summary>
      <ul className="pc-discovery-members">{group.members.map(discoveryLine)}</ul>
    </details></li>)}
  </ul>;
}
const discoveryLine = row => <li key={row.id}><GematriaLine2029 value={row.value} phrase={row.phrase} method={row.method || null} at={row.createdAt} /></li>;

export default function WriterDiscoveryFocus2029({ discoveries, name }) {
  const [open, setOpen] = useState(false);
  if (!discoveries || discoveries.availability !== "ok" || !discoveries.history.length) return null;
  const { history, complete, groups = [] } = discoveries, first = history.slice(0, WRITER_DISCOVERIES_SHOWN), rest = history.slice(WRITER_DISCOVERIES_SHOWN);
  return <section className="pc-discoveries" aria-labelledby="pc-discoveries-title">
    <div className="pc-discoveries-head">
      <h2 id="pc-discoveries-title">הגילויים האחרונים</h2>
      <p className="pc-reason">גימטריות ציבוריות שאומתו במנוע ומשויכות ל{name}, מהחדשה לישנה. התאריכים הם תאריכי המקור.</p>
    </div>
    <ul className="pc-discovery-lines">{first.map(discoveryLine)}</ul>
    {rest.length || !complete || groups.some(group => group.count > 1) ? <details className="pc-discovery-history" onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>כל היסטוריית הגילויים ({history.length}{complete ? "" : "+"})</summary>
      {/* The rest of the history is drawn only when it is opened: a long history is not 200 lines of DOM at the first paint. */}
      {open ? <>
        <ul className="pc-discovery-lines">{rest.map(discoveryLine)}</ul>
        {/* The grouping by number that the page always had: each number opens to its phrases. */}
        <WriterDiscoveryGroups2029 groups={groups} />
      </> : null}
    </details> : null}
  </section>;
}
