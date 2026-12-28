// "עדכונים אחרונים" of the Home (ZURIEL 28.12.2026): what is new since the last visit, on one golden thread of time and with no boxes.
// The rows are the shared ones (postLatestModels2029 over the one feed of the frame); the rules are lib/homeSince.js. "פתח עוד" still opens the whole list.
import React, { useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { SystemFeedContext2029 } from "./systemFeedContext2029.js";
import { groupNews, homeNews, keepVisit, kindName, kindWords, readVisit } from "../../lib/homeSince.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import WaitingLine from "../WaitingLine.jsx";
import "./homeSince.css";

const ago = at => recordTimeLabel(new Date(at).toISOString(), "relative");
const he = n => Number(n).toLocaleString("he-IL");

function Go({ model, updates, children, ...rest }) {
  const see = () => updates?.see?.(model.row), to = model.href;
  return /^[/#]/.test(to || "") ? <Link to={to} onClick={see} {...rest}>{children}</Link> : <a href={to} onClick={see} {...rest}>{children}</a>;
}
const Row = ({ x, updates }) => <li data-home-update-item={x.model.id}>
  <Go model={x.model} updates={updates}><strong>{x.model.title}</strong><small>{kindName(x.kind)} · <time dateTime={x.at}>{ago(x.at)}</time></small></Go></li>;

/** Several of one kind are one line. It opens in its place, and nothing is dropped. */
function Together({ line, updates }) {
  const [open, setOpen] = useState(false), n = line.items.length;
  return <li data-together={line.kind}>
    <button type="button" data-action-id="updates.together" aria-expanded={open} onClick={() => setOpen(v => !v)}>
      <strong><b>{he(n)}</b> {kindWords(line.kind, n)}</strong><small>{line.items.map(x => x.model.title).join(" · ")}</small></button>
    {open ? <ul>{line.items.map(x => <Row key={x.model.id} x={x} updates={updates} />)}</ul> : null}
  </li>;
}

function Said({ news }) {
  const n = news.count, many = <><b>{he(n)}</b> {n === 1 ? "חידוש" : "חידושים"} באתר</>;
  if (news.mode === "since") return <>{many} מאז הביקור האחרון</>;
  if (news.mode === "week") return <>{many} בשבוע האחרון</>;
  return news.mode === "seen" ? "אין חידוש באתר מאז הביקור האחרון" : "האחרונים שעלו לאתר";
}

export default function HomeSince({ models, loading, leadMedia }) {
  const updates = useContext(SystemFeedContext2029);
  const [visit] = useState(readVisit), [groups, setGroups] = useState(null), [all, setAll] = useState(false);
  useEffect(() => {
    const keep = () => { if (document.visibilityState !== "visible") keepVisit(visit); };
    keepVisit(visit); document.addEventListener("visibilitychange", keep);
    return () => { document.removeEventListener("visibilitychange", keep); keepVisit(visit); };
  }, [visit]);
  const news = useMemo(() => (loading ? null : homeNews(models, visit.since)), [loading, models, visit]);
  // The groups come after the site's own news are on the screen, from the reader «עכשיו» already uses. Their line has its place, so nothing moves.
  const ready = Boolean(news?.lead);
  useEffect(() => {
    if (!ready) return undefined;
    let live = true;
    const read = () => import("../../lib/research/worldGroupSource.js").then(m => m.fetchGroupSourceArrivals({ limit: 40 })).then(list => { if (live) setGroups(list); }, () => {});
    const idle = typeof requestIdleCallback === "function", id = idle ? requestIdleCallback(read, { timeout: 3000 }) : setTimeout(read, 1200);
    return () => { live = false; if (idle) cancelIdleCallback(id); else clearTimeout(id); };
  }, [ready]);
  const talk = news ? groupNews(groups, news.mode === "seen" ? news.since : news.from) : null, lead = news?.lead;
  // What the thread already tells is not told again in the open list.
  const told = new Set(news ? [lead, ...news.lines.flatMap(line => line.items)].filter(Boolean).map(x => x.model.id) : []), rest = news ? models.filter(model => !told.has(model.id)) : [];
  return <section className="hs337" aria-labelledby="hs337-title" aria-busy={loading} data-home-top-updates="live" data-news={news?.mode}>
    <h2 id="hs337-title">עדכונים אחרונים</h2>
    {loading ? <WaitingLine className="hs337-said">בודק מה התחדש מאז הביקור האחרון…</WaitingLine>
      : <p className="hs337-said" role="status">{lead ? <Said news={news} /> : updates?.error || updates?.siteUpdateSources?.error ? "העדכונים לא נטענו כרגע." : "אין כרגע עדכונים זמינים."}</p>}
    {loading ? <div className="hs337-path" aria-hidden="true" /> : lead ? <div className="hs337-path">
      <div className="hs337-lead" data-home-update-lead={lead.model.id} data-home-update-item={lead.model.id}>
        <Go model={lead.model} updates={updates}>
          {lead.model.thumb && leadMedia ? <span className="hs337-pic">{leadMedia(lead.model)}</span> : null}
          <span><small>{kindWords(lead.kind)} · <time dateTime={lead.at}>{ago(lead.at)}</time></small><strong>{lead.model.title}</strong></span></Go>
      </div>
      <ul>{news.lines.map(line => line.items.length === 1 ? <Row key={line.kind} x={line.items[0]} updates={updates} /> : <Together key={line.kind} line={line} updates={updates} />)}
        {talk ? <li data-together="groups"><Link to="/community"><strong><b>{he(talk.count)}{talk.more ? "+" : ""}</b> {talk.count === 1 ? "הודעה" : "הודעות"} בקבוצות המחקר</strong><small>{talk.names.join(" · ")}</small></Link></li> : null}</ul>
      {all ? <ul className="hs337-all" aria-label="עדכונים קודמים">{rest.map(model => <Row key={model.id} x={{ model, at: model.at, kind: model.row?.edited || model.updated ? "edited" : model.item.sourceKind }} updates={updates} />)}</ul> : null}
      {news.since && news.mode === "since" ? <p className="hs337-end">הביקור הקודם · {ago(news.since)}</p> : null}
    </div> : null}
    {rest.length ? <button type="button" data-action-id="updates.all" data-post-latest-more="true" aria-expanded={all} onClick={() => setAll(v => !v)}>{all ? "סגור" : "פתח עוד"}</button> : null}
  </section>;
}
