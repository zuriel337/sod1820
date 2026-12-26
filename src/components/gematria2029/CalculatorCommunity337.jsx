import React from "react";
import { Link } from "react-router-dom";
import { publicSpeakerName } from "../../lib/publicIdentity.js";
import { useKeptList337, useLeave337 } from "./calculatorLeave337.js";
import "./richNumbers337.css";

// ZURIEL 26.12.2026: one thin line of the community's life above the full calculator. The figures come from the site's
// own reader of approved public messages (community_rhythm_v1: whole days, up to yesterday); here they are only added up.
// The line leads to the shares themselves: each one to its own discussion and to the place it was written from, never to
// a general entrance. The list is read only when it is pressed, with the community's own readers.
const DAYS = 30, SHARES = 6;
const addDays = (day, n) => new Date(Date.parse(day + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
// The places a share can be written from that have a page of their own.
const PLACES = { number: id => ["/number/" + encodeURIComponent(id), "דף המספר " + id], topic: id => ["/topic/" + encodeURIComponent(id), "דף הנושא"], book: id => ["/book/" + encodeURIComponent(id), "דף הספר"] };
const excerpt = row => String(row.title || row.body || "").replace(/https?:\/\/\S+/g, "(קישור)").replace(/\s+/g, " ").trim().slice(0, 80) || "שיתוף בתמונה";

function weekOf(rhythm) {
  if (rhythm?.version !== 1 || !rhythm.through) return null;
  // a day's list has one entry for every share that opened a conversation; replies are not counted as shares
  const bars = Array.from({ length: DAYS }, (_, i) => String(rhythm.threads?.[addDays(rhythm.through, i - DAYS + 1)] ?? "").split(",").filter(Boolean).length);
  const week = bars.slice(-7).reduce((sum, n) => sum + n, 0);
  return week ? { week, bars, top: Math.max(...bars) } : null;
}

async function readShares() {
  const [archive, here, view] = await Promise.all([import("../../lib/community/communityArchive.js"), import("../../lib/community/hereCommunity2029.js"), import("../../lib/research/researchViewMode.js")]);
  const rows = (await archive.fetchCommunityArchivePage({ limit: SHARES })).rows.filter(row => !row.isDeleted);
  // The feed names a Post on its own rows; the other places are one read of the same rows' targets. Without it the discussion link still stands.
  let targets = new Map();
  try {
    const { data } = await view.getPublicResearchClient().from("research_contributions").select("id,target_type,target_id").in("id", rows.map(row => row.id)).eq("status", "approved");
    targets = new Map((data || []).map(item => [item.id, item]));
  } catch { targets = null; }
  return rows.map(row => {
    const target = targets?.get(row.id), made = target && PLACES[target.target_type]?.(target.target_id);
    const source = row.postLink ? [row.postLink.href, row.postLink.title] : made || null;
    return { id: row.id, text: excerpt(row), author: publicSpeakerName(row.authorName), thread: here.communityThreadHref(row.id), source, chat: Boolean(target) && !source && (!target.target_type || target.target_type === "home") };
  });
}

export default function CalculatorCommunity337({ point }) {
  const [facts, setFacts] = React.useState(null);
  const [open, setOpen] = useKeptList337("community");
  const [shares, setShares] = React.useState({ status: "idle", list: [] });
  const leave = useLeave337(point);
  React.useEffect(() => {
    let alive = true;
    const load = () => import("../../lib/research/researchMetrics2029.js").then(reader => {
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date());
      return reader.readCommunityRhythm(addDays(today, -(DAYS + 1)));
    }).then(data => alive && setFacts(weekOf(data)), () => {});
    const idle = window.requestIdleCallback ? window.requestIdleCallback(load, { timeout: 2500 }) : window.setTimeout(load, 800);
    return () => { alive = false; (window.cancelIdleCallback || window.clearTimeout)(idle); };
  }, []);
  const load = () => {
    setShares({ status: "loading", list: [] });
    readShares().then(list => setShares({ status: "ready", list }), () => setShares({ status: "error", list: [] }));
  };
  // An open list stays open when the reader comes back to this address.
  React.useEffect(() => { if (open && shares.status === "idle") { load(); } }, []);
  const toggle = () => {
    if (!open && (shares.status === "idle" || shares.status === "error")) load();
    setOpen(!open);
  };
  const go = to => event => leave(event, to);
  // The line keeps its height from the first frame, so nothing under it moves when the figure arrives.
  const count = facts && (facts.week === 1 ? "שיתוף אחד" : facts.week.toLocaleString("he-IL") + " שיתופים");
  return <div className="comm337" dir="rtl">
    <p className="community337">
      {facts && <button type="button" className="rich337-toggle" aria-expanded={open} aria-label={`שיתופי הקהילה: ${count} בשבוע האחרון`} onClick={toggle}>
        <svg viewBox={`0 0 ${DAYS * 3} 20`} aria-hidden="true">{facts.bars.map((n, i) => <rect key={i} x={(DAYS - 1 - i) * 3} y={20 - Math.max(1.5, 20 * n / facts.top)} width="2" height={Math.max(1.5, 20 * n / facts.top)} rx="1" opacity={i >= DAYS - 7 ? 1 : .45} />)}</svg>
        <span><strong>{facts.week.toLocaleString("he-IL")}</strong><i> {facts.week === 1 ? "שיתוף" : "שיתופים"}</i> בקהילה<i> השבוע</i></span>
      </button>}
    </p>
    {open && <div className="rich337-panel comm337-panel">
      {shares.status === "loading" ? <p role="status">קורא את השיתופים האחרונים…</p> : null}
      {shares.status === "error" ? <p role="alert">לא הצלחנו לקרוא את השיתופים. לחצו שוב כדי לנסות.</p> : null}
      {shares.status === "ready" && !shares.list.length ? <p role="status">אין כרגע שיתופים להצגה.</p> : null}
      {shares.status === "ready" && shares.list.length ? <ul aria-label="השיתופים האחרונים בקהילה">
        {shares.list.map(item => <li key={item.id}>
          <Link className="comm337-item" to={item.thread} onClick={go(item.thread)}><bdi>{item.text}</bdi><small>{item.author} · {item.chat ? "צ׳אט" : "לדיון"}</small></Link>
          {item.source ? <Link className="comm337-source" to={item.source[0]} onClick={go(item.source[0])}>המקור: <bdi>{item.source[1]}</bdi></Link> : null}
        </li>)}
      </ul> : null}
    </div>}
  </div>;
}
