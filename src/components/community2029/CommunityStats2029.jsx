import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { afterReadableContent2029 } from "../../lib/publicReadingRelease2029.js";
import { readResearchPulse } from "../../lib/researchPulse2029.js";
import { readDiscoveryStats, readDiscoveryFeed } from "../../lib/research/discoveryCenter2029.js";
import { communityBaseline, communityLifetime, communityMetrics } from "../../lib/community/communityStats2029.js";
import ErrorBoundary2029 from "../experience2029/ErrorBoundary2029.jsx";

const number = new Intl.NumberFormat("he-IL");
const format = n => number.format(n);

// One owner above both Activity panes. Read only the same cached public responses as /stats.
function useCommunityStats(enabled) {
  const [data, setData] = useState({});
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    function refresh() {
      if (document.hidden) return;
      readResearchPulse(168).then(week => {
        if (active) setData(old => ({...old, week}));
      }).catch(() => {});
      readDiscoveryStats().then(stats => {
        if (active && stats) setData(old => ({...old, stats, total: communityLifetime(stats, old.total)}));
      }).catch(() => {});
      if (expanded) readDiscoveryFeed().then(feed => {
        if (active && feed) setData(old => ({...old, feed}));
      }).catch(() => {});
    }
    const cancel = afterReadableContent2029(window.location.pathname, () => {
      refresh();
      document.addEventListener("visibilitychange", refresh);
    });
    return () => {
      active = false;
      cancel();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [enabled, expanded]);
  return { data, expanded, setExpanded };
}

function Details({ data, expanded, setExpanded }) {
  const m = communityMetrics(data);
  const base = communityBaseline.messages;
  const metrics = [
    ["הודעות בקהילה ב־7 ימים", m.added],
    ["כתבים עם פרופיל ציבורי וחומר", m.writers, "/community/researchers"],
    ["צפנים ציבוריים בספרייה", m.ciphers, "/codes"],
    ["גילויים חדשים השבוע", m.discoveries, "/stats#stats29-discoveries"],
    ["חומרים שחוברו לעץ השבוע", m.attachments],
    ["רשומות מחקר ציבוריות", m.research, "/world"],
    ["תגובות לתרומות בכל האתר", m.replies],
  ].filter(([,value]) => value !== null);

  return <section className="r29 community-stats" dir="rtl" aria-label="סטטיסטיקת הקהילה">
    <button type="button" className="community-stats-toggle" aria-expanded={expanded}
      aria-controls="community-stats-detail" onClick={() => setExpanded(!expanded)}>
      <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M3 4v16h18M7 16v-4m5 4V6m5 10V9"/>
      </svg>
      <span><bdi>{format(data.total ?? base)}</bdi>{data.total == null ? "הודעות היסטוריות" : "הודעות ותגובות"}</span>
      {m.views !== null
        ? <span><bdi>{format(m.views)}</bdi>צפיות במדור · 7 ימים</span>
        : <span>נתוני הקהילה</span>}
      <i aria-hidden="true"/>
    </button>
    <div id="community-stats-detail" hidden={!expanded}>
      <div className="community-stats-note">
        {format(base)} הודעות ותגובות בצ׳אט הוותיק עד 31.10.2026.
        {data.total == null ? " הספירה המצטברת מאז טרם זמינה." :
          " מאז תועדו " + format(data.total - base) + " פרסומים ראשונים."}
        {m.views !== null && " הצפיות נספרות בדפי המדור כולו."}
      </div>
      {metrics.length > 0 && <dl>{metrics.map(([label, value, href]) =>
        <div key={label}><dt>{href ? <Link to={href}>{label}</Link> : label}</dt><dd><bdi>{format(value)}</bdi></dd></div>)}</dl>}
      <Link className="community-stats-link" to="/stats">לכל נתוני האתר ←</Link>
    </div>
  </section>;
}

export default function CommunityStats2029({ enabled, slot }) {
  const model = useCommunityStats(enabled);
  if (!enabled || !slot) return null;
  return createPortal(<ErrorBoundary2029 fallback={<Link to="/stats">{format(communityBaseline.messages)} · נתוני האתר</Link>}>
    <Details {...model}/>
  </ErrorBoundary2029>, slot);
}
