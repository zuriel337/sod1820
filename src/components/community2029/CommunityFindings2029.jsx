// The shared view of the community's latest findings — one component, two forms (ZURIEL 24.12.2026).
//   variant="full"    the community space: the finding is the centre, with both dates, who, what was verified, what was approved, and its place in the tree.
//   variant="compact" Home and the "now" window: one line per finding, the same facts in the same order, the rest one tap away.
// Props only: no fetch, no store, no router state of its own. The Home integration is the release manager's, with the World session: it passes items from the
// existing readers through `latestFindings`. Only PUBLIC items can ever be shown here (the view-model refuses the rest), whatever the caller passes.
import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { latestFindings, numberHref } from "../../lib/community/communityGateway2029.js";
import "./communityGateway2029.css";

const DATE = new Intl.DateTimeFormat("he-IL", { timeZone: "Asia/Jerusalem", day: "numeric", month: "numeric", year: "numeric" });
const dateOf = iso => (Number.isFinite(Date.parse(iso)) ? DATE.format(new Date(iso)) : null);
const initialOf = name => [...String(name || "").replace(/[^\p{L}]/gu, "")][0] || "·";
// A number is a plain link whose whole text is the number: the site's one number window opens it through the existing mechanism.
export function NumberLink({ value }) {
  const href = numberHref(value);
  return href ? <a className="r29-coin cg-number" href={href}><b>{value}</b></a> : <span className="r29-coin"><b>{value}</b></span>;
}
const WORD = Object.freeze({
  calc: { done: "החישוב אומת", pending: "אימות החישוב בהמתנה", none: "אימות החישוב לא נרשם" },
  research: { done: "אושר מחקרית", pending: "אישור מחקרי בהמתנה", none: "אישור מחקרי לא נרשם" },
});
const HUE = Object.freeze({ finding: "post", cipher: "channel", mail_message: "series", channel_update: "channel", group_message: "group", post: "post" });

function Marks({ f }) {
  return <ul className="cf-marks" aria-label="מצב הממצא">
    <li data-state={f.verification.calc}>{WORD.calc[f.verification.calc]}</li>
    <li data-state={f.verification.research}>{WORD.research[f.verification.research]}</li>
    <li data-state={f.publication.approved ? "done" : "none"}>{f.publication.approved ? "אושר לפרסום: " + f.publication.destinations.join(" · ") : "לא אושר לפרסום"}</li>
    <li data-state={f.tree ? "done" : "none"}>{f.tree ? <><span className="r29-badge is-pinned">שולב בעץ</span> <Link to={f.tree.href}>המיקום המדויק: {f.tree.place}</Link></> : "טרם שולב בעץ"}</li>
  </ul>;
}

function Dates({ f }) {
  const found = dateOf(f.discoveredAt), taken = dateOf(f.intakeAt);
  return <p className="cf-dates"><span>תאריך הקליטה <time dateTime={f.intakeAt || undefined}>{taken || "לא נרשם"}</time></span><span>תאריך הגילוי (מקורי) <time dateTime={f.discoveredAt || undefined}>{found || "לא נרשם"}</time></span></p>;
}

export default function CommunityFindings2029({ items, variant = "full", limit, heading = true }) {
  const rows = useMemo(() => latestFindings(items || [], { limit: limit ?? (variant === "compact" ? 3 : 4) }), [items, limit, variant]);
  if (!rows.length) return null;
  if (variant === "compact") {
    return <section className="cf cf-compact" aria-label="ממצאי הקהילה האחרונים" data-variant="compact">
      {heading && <h2 className="cf-heading">ממצאי קהילת הרמז</h2>}
      <ul>{rows.map(f => <li key={f.id} data-state={f.state} data-r29-kind={HUE[f.kind]} data-example={f.example || undefined}>
        <span className="r29-medal cf-medal" aria-hidden="true">{initialOf(f.researcher)}</span>
        <div><b className="cf-title">{f.title}</b>
          <small>{f.researcher}{f.example ? " · דוגמה" : ""} · נקלט {dateOf(f.intakeAt) || "לא נרשם"} · גילוי {dateOf(f.discoveredAt) || "לא נרשם"} · {f.verification.research === "done" ? "אושר" : f.verification.calc === "done" ? "החישוב אומת" : "נקלט"}{f.publication.approved ? " · אושר לפרסום" : ""}</small></div>
        {f.tree && <Link className="r29-badge is-pinned cf-seal" to={f.tree.href} aria-label={`שולב בעץ: ${f.tree.place}`}>בעץ</Link>}
      </li>)}</ul>
    </section>;
  }
  return <section className="cf cf-full" aria-label="הממצאים החדשים בקהילה" data-variant="full">
    {heading && <h2 className="cf-heading">הממצאים החדשים</h2>}
    <ol>{rows.map((f, i) => <li key={f.id} className={i === 0 ? "is-lead" : ""} data-state={f.state} data-r29-kind={HUE[f.kind]} data-example={f.example || undefined}>
      <span className="r29-medal cf-medal" aria-hidden="true">{initialOf(f.researcher)}</span>
      <article>
        <header><b className="cf-researcher">{f.researcher}</b>{f.example && <span className="r29-badge">דוגמה</span>}{!f.researcherCanonical && !f.example && <span className="r29-badge" title="השם אינו מזהות קנונית ב־contributors">זהות לא אומתה</span>}<small>{f.source}</small></header>
        <h3 className="cf-title">{f.title}</h3>
        <p className="cf-excerpt">{f.excerpt}</p>
        {f.numbers.length > 0 && <p className="cf-numbers" aria-label="מספרים בממצא">{f.numbers.map(n => <NumberLink key={n} value={n} />)}</p>}
        <Dates f={f} />
        <Marks f={f} />
      </article>
    </li>)}</ol>
  </section>;
}
