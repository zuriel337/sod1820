import React from "react";
import { GemExpression2029, GemValue2029 } from "../experience2029/GemOperand2029.jsx";
import { Link } from "react-router-dom";
import { bilingualDateLabel } from "../../lib/relativeTime2029.js";
import { NUMBER_PAGE_BASE } from "../../lib/research/numberPageAddress.js";

// "הגילויים האחרונים" at the head of a writer page: the newest public gematria discoveries bundled by number, each bundle opening to
// its phrases, and the full history below in source-time order. Dates are the source dates; nothing is promoted by re-dating.
export default function WriterDiscoveryFocus2029({ discoveries, name }) {
  if (!discoveries || discoveries.availability !== "ok" || !discoveries.history.length) return null;
  const { groups, history, complete } = discoveries;
  return <section className="pc-discoveries" aria-labelledby="pc-discoveries-title">
    <div className="pc-discoveries-head">
      <h2 id="pc-discoveries-title">הגילויים האחרונים</h2>
      <p className="pc-reason">גימטריות ציבוריות שאומתו במנוע ומשויכות ל{name}. מקובצות לפי מספר; התאריכים הם תאריכי המקור.</p>
    </div>
    <ul className="pc-discovery-groups">
      {groups.map((group) => <li key={group.value} className="pc-discovery-group">
        <details>
          <summary>
            <Link to={`${NUMBER_PAGE_BASE}/${group.value}`} onClick={(event) => event.stopPropagation()}><bdi className="pc-number">{group.value}</bdi></Link>
            <span className="pc-discovery-count">{group.count === 1 ? "גימטריה אחת" : `${group.count} גימטריות`}{group.total > group.count ? ` מתוך ${group.total}` : ""}</span>
            {bilingualDateLabel(group.latestAt) ? <time dateTime={group.latestAt}>{bilingualDateLabel(group.latestAt)}</time> : null}
          </summary>
          <ul className="pc-discovery-members">
            {group.members.map((row) => <li key={row.id}><bdi><GemExpression2029 phrase={row.phrase} value={row.value} method={row.method} /></bdi> = <bdi><GemValue2029 value={row.value} phrase={row.phrase} method={row.method} /></bdi>{row.method !== "רגיל" ? <span className="pc-discovery-method"> ({row.method})</span> : null}</li>)}
          </ul>
        </details>
      </li>)}
    </ul>
    {history.length > groups.reduce((sum, group) => sum + group.count, 0) || !complete ? <details className="pc-discovery-history">
      <summary>כל היסטוריית הגילויים ({history.length}{complete ? "" : "+"})</summary>
      <ol>
        {history.map((row) => <li key={row.id}>
          {bilingualDateLabel(row.createdAt) ? <time dateTime={row.createdAt}>{bilingualDateLabel(row.createdAt)}</time> : null}
          <span><bdi><GemExpression2029 phrase={row.phrase} value={row.value} method={row.method} /></bdi> = <Link to={`${NUMBER_PAGE_BASE}/${row.value}`}><bdi>{row.value}</bdi></Link>{row.method !== "רגיל" ? ` (${row.method})` : ""}</span>
        </li>)}
      </ol>
    </details> : null}
  </section>;
}
