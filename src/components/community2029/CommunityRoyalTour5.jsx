// Royal Community — acceptance tour, version 5 (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224). PREVIEW ONLY (owner-review build).
// The community shows the material as it arrives, as messages, with no research-approval requirement. Two alternatives over the SAME existing message component
// (LiveThread, CommunityLive2029.jsx): ?view=tour5&alt=chat (the existing chat style, unchanged) and ?view=tour5&alt=stream (a royal stream of the same messages).
// The preview is read-only: like, reply and share behave exactly as the existing component does in a read-only build. A message here is not a finding in the tree.
import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { applySeo } from "../../lib/seo.js";
import { tourEntries, communityEntries } from "../../lib/community/communityRoyalTour2029.js";
import { showSitePublications } from "../../lib/community/siteVsCommunity2029.js";
import { ALTS5, isAlt5, DEFAULT_ALT5, PAGE5, messageRow, sortNewest, byDay5, voiceChanges, writersOf } from "../../lib/community/communityRoyalTour5.js";
import { dayLabel } from "../../lib/community/communityRoyal2029.js";
import { LiveThread } from "./CommunityLive2029.jsx";
import { Voice } from "./RoyalTourParts2029.jsx";
import { WeekClock } from "./CommunityRoyalFigures2029.jsx";
import "../experience2029/royal2029.css";
import "../../pages/community2029.css";
import "./communityRoyalTour2029.css";
import "./communityRoyalTour3.css";
import "./communityRoyalTour4.css";
import "./communityRoyalTour5.css";

const NO_REPLY_COUNTS = Object.freeze({});
const noop = () => {};

function Messages({ entries, alt }) {
  const rows = useMemo(() => new Map(entries.map(e => [e.id, messageRow(e)])), [entries]);
  const counts = useMemo(() => Object.fromEntries(entries.map(e => [e.id, 0])), [entries]);
  const days = useMemo(() => byDay5(entries), [entries]);
  return <div className="t5-stream" data-alt={alt}>
    {days.map(d => {
      const heads = voiceChanges(d.list);
      return <section key={d.key} className="t5-day" aria-label={dayLabel(d.key)}>
        <h2 className="t5-dayhead"><span>{dayLabel(d.key)}</span></h2>
        {d.list.map((e, i) => <React.Fragment key={e.id}>
          {alt === "stream" && heads[i] && <p className="t5-voice" data-hue={e.kind === "site" ? "azure" : undefined}><Voice id={e.source} /></p>}
          <div className="t5-msg" data-kind={e.kind} data-media={e.video ? "video" : e.image ? "image" : undefined}>
            <LiveThread row={rows.get(e.id)} instance="t5-" accountProfiles={NO_REPLY_COUNTS} replyCounts={counts} onRepliesLoaded={noop} refreshToken={0} />
          </div>
        </React.Fragment>)}
      </section>;
    })}
  </div>;
}

export default function CommunityRoyalTour5() {
  const [params, setParams] = useSearchParams();
  const all = useMemo(() => tourEntries(), []);
  const showSite = showSitePublications(params);
  const alt = isAlt5(params.get("alt")) ? params.get("alt") : DEFAULT_ALT5;
  const who = params.get("who") || null;
  const shown = Math.max(PAGE5, Number(params.get("n")) || PAGE5);
  const base = useMemo(() => sortNewest(showSite ? all : communityEntries(all)), [all, showSite]);
  const writers = useMemo(() => writersOf(base), [base]);
  const list = useMemo(() => (who ? base.filter(e => e.slug === who) : base), [base, who]);
  const visible = list.slice(0, shown);
  const patch = useCallback(fn => { const next = new URLSearchParams(params); fn(next); setParams(next, { replace: true, preventScrollReset: true }); }, [params, setParams]);
  const top = useRef(null);
  useEffect(() => { applySeo({ title: "סיור קבלה — קהילת הרמז", description: "סיור קבלה פרטי.", path: "/community?view=tour5", noindex: true }); }, []);

  return <section className="r29 rt t4 t5" dir="rtl" lang="he" data-alt={alt} data-community-mode="tour5-preview" ref={top}>
    <header className="t5-masthead">
      <p className="rt-seal"><span aria-hidden="true">◆</span> קהילת הרמז <span aria-hidden="true">◆</span></p>
      <h1>הקהילה</h1>
      <p className="t5-lead">ההודעות כפי שנכנסו. הממצאים המאושרים בעץ הם מקום אחר.</p>
    </header>
    <nav className="t4-alts t5-alts" aria-label="שתי חלופות">
      {ALTS5.map(a => <button key={a.id} type="button" className="r29-chip" aria-pressed={a.id === alt} onClick={() => patch(n => n.set("alt", a.id))}><b>{a.label}</b></button>)}
    </nav>
    <p className="t4-ask">{ALTS5.find(a => a.id === alt).ask}</p>
    <div className="t3-site t4-site">
      <button type="button" className="r29-chip" role="switch" aria-checked={showSite} onClick={() => patch(n => (showSite ? n.set("site", "0") : n.delete("site")))}><i aria-hidden="true" /><span>פרסומי האתר</span><b>{showSite ? "מוצגים" : "מוסתרים"}</b></button>
    </div>
    {alt === "chat" && <p className="t5-live"><Link to="/community/chat">לצ׳אט החי עם תגובות ולייקים בזמן אמת</Link></p>}
    <div className="t5-layout">
      <main className="t5-main" id="rt-main">
        {who && <p className="t5-filter" role="status">מוצגות הודעות של {writers.find(w => w.slug === who)?.name} <button type="button" className="r29-btn" onClick={() => patch(n => { n.delete("who"); n.delete("n"); })}>הצגת כולן</button></p>}
        <Messages entries={visible} alt={alt} />
        {list.length > shown && <p className="t5-more"><button type="button" className="r29-btn" onClick={() => patch(n => n.set("n", String(shown + PAGE5)))}>עוד הודעות</button></p>}
        {list.length === 0 && <p className="t4-empty">אין הודעות להצגה.</p>}
      </main>
      {alt === "stream" && <aside className="t5-aside" aria-label="חוקרים ושעות">
        <div className="t5-writers" role="group" aria-label="סינון לפי כותב">
          <button type="button" className="r29-chip" aria-pressed={!who} onClick={() => patch(n => { n.delete("who"); n.delete("n"); })}>כולם</button>
          {writers.map(w => <button key={w.slug} type="button" className="r29-chip" aria-pressed={who === w.slug} onClick={() => patch(n => { n.set("who", w.slug); n.delete("n"); })}>{w.name}<small>{w.n}</small></button>)}
        </div>
        <div className="t5-clock"><WeekClock quiet /></div>
      </aside>}
    </div>
  </section>;
}
