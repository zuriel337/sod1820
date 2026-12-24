// Royal Community — acceptance tour, version 2 (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224). PREVIEW ONLY (owner-review build).
// Five chapters: the community in three complete alternatives, the researchers' square, the researcher's page, the Home front, the numbers.
// Two views of the same entries: the VISITOR sees the finding; the MANAGER also sees stages, readers and the protected queue. The first tour stays at ?view=tour.
// View only: no write, no send, no live connection. Everything is a real public row frozen on 24.12.2026, and the page says so.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { applySeo } from "../../lib/seo.js";
import { tourEntries, CHAPTERS, ALTERNATIVES, STAT_MODES, DEFAULTS, isChapter, isAlt, isStatMode, researchers, communityEntries } from "../../lib/community/communityRoyalTour2029.js";
import { dayKey } from "../../lib/community/communityRoyal2029.js";
import { River, Scroll, Sky } from "./RoyalTourCommunity2029.jsx";
import { Square, ResearcherPage } from "./RoyalTourPeople2029.jsx";
import HomeMini from "./RoyalTourHome2029.jsx";
import Stats, { LibraryCoins } from "./RoyalTourStats2029.jsx";
import InfoSheet from "./RoyalTourInfo2029.jsx";
import { Sheet, Figure, Crown, Door, Observatory } from "./RoyalTourRhythm2029.jsx";
import Findings from "./RoyalTourFindings2029.jsx";
import AdminDesk from "./RoyalTourAdmin2029.jsx";
import { useMetrics, FindingsCoins } from "./RoyalTourMetrics2029.jsx";
import "../experience2029/royal2029.css";
import "./communityRoyalTour2029.css";

const WITH_STATS = ["community", "square", "researcher"];

export default function CommunityRoyalTour2029() {
  const [params, setParams] = useSearchParams();
  const all = useMemo(() => tourEntries(), []);
  const withSite = params.get("site") === "1";
  // The community's own stream is contributions and places in the tree. The site's publications join it only when asked, and are then marked.
  const entries = useMemo(() => (withSite ? all : communityEntries(all)), [all, withSite]);
  const chapter = isChapter(params.get("c")) ? params.get("c") : DEFAULTS.chapter;
  const alt = isAlt(params.get("alt")) ? params.get("alt") : DEFAULTS.alt;
  const stat = isStatMode(params.get("st")) ? params.get("st") : DEFAULTS.stat;
  const manager = params.get("v") === "admin";
  const [sheet, setSheet] = useState(null);
  const viewer = useMemo(() => (manager ? { admin: true, member: true } : {}), [manager]);
  const metrics = useMetrics({ manager, wantsSample: params.get("m") === "sample" });
  const slug = params.get("r") || researchers(entries)[0]?.slug;
  useEffect(() => { applySeo({ title: "סיור קבלה — קהילת הרמז", description: "סיור קבלה פרטי.", path: "/community?view=tour2", noindex: true }); }, []);
  const patch = useCallback(fn => { const next = new URLSearchParams(params); fn(next); setParams(next, { replace: true, preventScrollReset: true }); }, [params, setParams]);
  const openResearcher = s => patch(n => { n.set("c", "researcher"); n.set("r", s); });
  const marks = useMemo(() => {
    const who = researchers(entries).find(r => r.slug === slug);
    return new Set([...entries.filter(e => e.slug === slug).map(e => dayKey(e.at)), who?.firstAt, who?.lastAt].filter(Boolean).map(d => String(d).slice(0, 10)));
  }, [entries, slug]);
  const current = ALTERNATIVES.find(a => a.id === alt);

  return <section className="r29 rt" dir="rtl" lang="he" data-community-mode="tour2-preview" data-viewer={manager ? "manager" : "visitor"}>
    <header className="rt-crown">
      <span className="rt-gleam" aria-hidden="true" />
      <p className="rt-seal"><span aria-hidden="true">◆</span> קהילת הרמז <span aria-hidden="true">◆</span></p>
      <h1>הגילויים של כולנו</h1>
      <button type="button" className="rt-info" onClick={() => setSheet("info")} aria-label="מידע על התצוגה">i</button>
    </header>

    <details className="rt-review">
      <summary><span>חלופות</span><b>{[chapter === "community" ? current.label : null, STAT_MODES.find(m => m.id === stat).label, manager ? "מנהל" : null].filter(Boolean).join(" · ")}</b></summary>
      <div className="rt-review-body">
        <div className="rt-preview-bar" role="group" aria-label="תצוגה">
          <span>תצוגה</span>
          <button type="button" className="r29-chip" aria-pressed={!manager} onClick={() => patch(n => n.delete("v"))}>מבקר</button>
          <button type="button" className="r29-chip" aria-pressed={manager} onClick={() => patch(n => n.set("v", "admin"))}>מנהל</button>
          {manager && <button type="button" className="r29-chip" aria-pressed={params.get("m") === "sample"} onClick={() => patch(n => (n.get("m") === "sample" ? n.delete("m") : n.set("m", "sample")))}>מדדים מחוברים (הדגמה)</button>}
        </div>
        {chapter === "community" && <div className="rt-alts" role="group" aria-label="שלוש חלופות לקהילה">
          {ALTERNATIVES.map(a => <button key={a.id} type="button" className="r29-chip" aria-pressed={a.id === alt} onClick={() => patch(n => n.set("alt", a.id))}><b>{a.label}</b></button>)}
        </div>}
        <div className="rt-alts is-stat" role="group" aria-label="שילוב הסטטיסטיקה">
          <span>סטטיסטיקה</span>
          {STAT_MODES.map(m => <button key={m.id} type="button" className="r29-chip" aria-pressed={m.id === stat} onClick={() => patch(n => n.set("st", m.id))}><b>{m.label}</b></button>)}
        </div>
        <div className="rt-alts is-stat" role="group" aria-label="פרסומי האתר בזרם"><span>פרסומי האתר</span><button type="button" className="r29-chip" aria-pressed={!withSite} onClick={() => patch(n => n.delete("site"))}><b>בנפרד</b></button><button type="button" className="r29-chip" aria-pressed={withSite} onClick={() => patch(n => n.set("site", "1"))}><b>בתוך הזרם</b></button></div>
        <Link to="/community?view=tour" className="rt-prev">הסיור הקודם להשוואה</Link>
      </div>
    </details>

    <nav className="rt-chapters" aria-label="פרקי הסיור">
      {CHAPTERS.map(c => <button key={c.id} type="button" aria-current={c.id === chapter ? "true" : undefined} onClick={() => patch(n => n.set("c", c.id))}>{c.id === "stats" && stat === "observatory" ? "המצפה" : c.label}</button>)}
    </nav>

    {WITH_STATS.includes(chapter) && stat === "crown" && <Crown place={chapter} metrics={metrics} slug={slug} onOpen={() => setSheet("rhythm")} />}
    {WITH_STATS.includes(chapter) && stat === "observatory" && <Door onOpen={() => patch(n => n.set("c", "stats"))} />}

    <main className="rt-main" id="rt-main" key={chapter + (chapter === "community" ? alt : "")}>
      {chapter === "community" && alt === "river" && <River entries={entries} viewer={viewer} stat={stat} />}
      {chapter === "community" && alt === "scroll" && <Scroll entries={entries} viewer={viewer} stat={stat} />}
      {chapter === "community" && alt === "sky" && <Sky entries={entries} viewer={viewer} stat={stat} />}
      {chapter === "square" && <Square entries={entries} viewer={viewer} onOpen={openResearcher} metrics={metrics} stat={stat} />}
      {chapter === "researcher" && <ResearcherPage entries={entries} viewer={viewer} slug={slug} onPick={s => patch(n => n.set("r", s))} metrics={metrics} stat={stat} marks={marks} />}
      {chapter === "findings" && <Findings number={Number(params.get("n")) || 1237} onNumber={x => patch(q => q.set("n", String(x)))} viewer={viewer} />}
      {chapter === "home" && <HomeMini entries={all} viewer={viewer} metrics={metrics} />}
      {chapter === "stats" && (stat === "observatory" ? <Observatory metrics={metrics}><FindingsCoins view={metrics} /><LibraryCoins /></Observatory> : <Stats viewer={viewer} metrics={metrics} />)}
    </main>

    {manager && <AdminDesk />}

    {sheet === "info" && <InfoSheet manager={manager} onClose={() => setSheet(null)} />}
    {sheet === "rhythm" && <Sheet title="הקהילה בשעות ובשנים" onClose={() => setSheet(null)}>
      <Figure id="clock" /><Figure id="board" marks={chapter === "researcher" ? marks : null} /><Figure id="spiral" />
    </Sheet>}
  </section>;
}
