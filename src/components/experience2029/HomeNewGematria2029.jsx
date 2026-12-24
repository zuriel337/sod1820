// "גימטריות חדשות" on the Home (ZURIEL 24.12.2026): the newest public gematria, by number and writer, in one short row before the reality stream.
// It owns no data, no order and no window: the rows are the existing discovery reader's groups (one shared request with /stats), newest first, and every
// number and phrase is the shared control that opens the one Number window. The reader is asked only when the row comes near the screen; its place is held from the start.
import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { readDiscoveryFeed, writerHref } from "../../lib/research/discoveryCenter2029.js";
import { HOME_NEW_GEMATRIA_GROUPS, newestGematriaGroups } from "../../lib/research/homeNewGematria2029.js";
import { recordTimeLabel } from "../../lib/relativeTime2029.js";
import { useApproach2029 } from "./useApproach2029.js";
import { GemExpression2029, GemValue2029 } from "./GemOperand2029.jsx";
import "./homeNewGematria2029.css";

const PHRASES = 2;

function Waiting() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => { const timer = setInterval(() => setSeconds(value => value + 1), 1000); return () => clearInterval(timer); }, []);
  return <p className="hng29-note" role="status">טוען את הגימטריות החדשות{seconds > 0 ? <span aria-hidden="true"> · {seconds} שנ׳</span> : null}</p>;
}

function Finding({ group }) {
  const [all, setAll] = useState(false);
  const members = all ? group.members : group.members.slice(0, PHRASES);
  const rest = group.members.length - PHRASES;
  const first = group.members[0];
  const writer = writerHref(group.creditSlug);
  return <li data-new-gematria={group.value}>
    <span className="r29-medal" dir="ltr" data-long={group.value > 999 || undefined} data-huge={group.value > 99999 || undefined}><GemValue2029 className="hng29-num" value={group.value} phrase={first.phrase} method={first.method} /></span>
    <div className="hng29-words">
      {members.map(item => <strong key={`${item.id}:${item.method}`}><GemExpression2029 phrase={item.phrase} value={item.value} method={item.method} />{item.method !== "רגיל" ? <i> · {item.methodLabel}</i> : null}</strong>)}
      {rest > 0 ? <button type="button" aria-expanded={all} onClick={() => setAll(value => !value)}>{all ? "פחות" : rest === 1 ? "ועוד אחת" : `ועוד ${rest}`}</button> : null}
      {group.creditName ? <small>מאת {writer ? <Link to={writer}>{group.creditName}</Link> : group.creditName}</small> : null}
      <small>{recordTimeLabel(group.latestAt, "relative")}</small>
    </div>
  </li>;
}

export default function HomeNewGematria2029() {
  const [ref, near] = useApproach2029(true, { rootMargin: "480px 0px" });
  const [state, setState] = useState({ status: "loading", groups: [] });
  const [turn, setTurn] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!near) return undefined;
    let live = true;
    readDiscoveryFeed().then(feed => { if (live) setState({ status: feed ? "ready" : "failed", groups: newestGematriaGroups(feed) }); });
    return () => { live = false; };
  }, [near, turn]);
  const again = useCallback(() => { setState({ status: "loading", groups: [] }); setTurn(value => value + 1); }, []);
  const { status, groups } = state;
  const shown = open ? groups : groups.slice(0, HOME_NEW_GEMATRIA_GROUPS);
  const more = groups.length - HOME_NEW_GEMATRIA_GROUPS;
  return <section ref={ref} className="hng29 r29" aria-labelledby="hng29-title" data-home-new-gematria={status}>
    <h2 id="hng29-title">גימטריות חדשות</h2>
    {status === "loading" ? <Waiting /> : null}
    {status === "failed" ? <p className="hng29-note" role="status">הגימטריות החדשות לא נטענו. <button type="button" onClick={again}>לנסות שוב</button></p> : null}
    {status === "ready" && !groups.length ? <p className="hng29-note">אין כרגע גימטריות חדשות להצגה.</p> : null}
    {shown.length ? <ul>{shown.map(group => <Finding key={`${group.value}:${group.creditSlug || group.creditName || ""}`} group={group} />)}</ul> : null}
    {more > 0 ? <button type="button" className="hng29-more" aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? "רק האחרונות" : "עוד גימטריות חדשות"}</button> : null}
  </section>;
}
