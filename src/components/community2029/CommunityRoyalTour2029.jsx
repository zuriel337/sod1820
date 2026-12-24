// Royal Community — acceptance tour, version 2 (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224). PREVIEW ONLY (owner-review build).
// Five chapters: the community in three complete alternatives, the researchers' square, the researcher's page, the Home front, the numbers.
// Two views of the same entries: the VISITOR sees the finding; the MANAGER also sees stages, readers and the protected queue. The first tour stays at ?view=tour.
// View only: no write, no send, no live connection. Everything is a real public row frozen on 24.12.2026, and the page says so.
import React, { useCallback, useEffect, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { applySeo } from "../../lib/seo.js";
import { tourEntries, tourPhoto, CHAPTERS, ALTERNATIVES, DEFAULTS, isChapter, isAlt, researchers } from "../../lib/community/communityRoyalTour2029.js";
import { River, Scroll, Sky } from "./RoyalTourCommunity2029.jsx";
import { Square, ResearcherPage } from "./RoyalTourPeople2029.jsx";
import HomeMini from "./RoyalTourHome2029.jsx";
import Stats from "./RoyalTourStats2029.jsx";
import AdminDesk from "./RoyalTourAdmin2029.jsx";
import { useMetrics } from "./RoyalTourMetrics2029.jsx";
import "../experience2029/royal2029.css";
import "./communityRoyalTour2029.css";

const DAY = new Intl.DateTimeFormat("he-IL", { timeZone: "UTC", day: "numeric", month: "numeric", year: "numeric" });

export default function CommunityRoyalTour2029() {
  const [params, setParams] = useSearchParams();
  const entries = useMemo(() => tourEntries(), []);
  const chapter = isChapter(params.get("c")) ? params.get("c") : DEFAULTS.chapter;
  const alt = isAlt(params.get("alt")) ? params.get("alt") : DEFAULTS.alt;
  const manager = params.get("v") === "admin";
  const viewer = useMemo(() => (manager ? { admin: true, member: true } : {}), [manager]);
  const metrics = useMetrics({ manager, wantsSample: params.get("m") === "sample" });
  const slug = params.get("r") || researchers(entries)[0]?.slug;
  useEffect(() => { applySeo({ title: "סיור קבלה — קהילת הרמז", description: "סיור קבלה פרטי.", path: "/community?view=tour2", noindex: true }); }, []);
  const patch = useCallback(fn => { const next = new URLSearchParams(params); fn(next); setParams(next, { replace: true, preventScrollReset: true }); }, [params, setParams]);
  const openResearcher = s => patch(n => { n.set("c", "researcher"); n.set("r", s); });
  const frozen = DAY.format(new Date(tourPhoto.frozenOn + "T12:00:00Z"));
  const current = ALTERNATIVES.find(a => a.id === alt);

  return <section className="r29 rt" dir="rtl" lang="he" data-community-mode="tour2-preview" data-viewer={manager ? "manager" : "visitor"}>
    <header className="rt-crown">
      <span className="rt-gleam" aria-hidden="true" />
      <p className="rt-seal"><span aria-hidden="true">◆</span> קהילת הרמז <span aria-hidden="true">◆</span></p>
      <h1>הגילויים של כולנו</h1>
      <p className="rt-crown-lead">מספר, מילים, מי אמר ומאיפה. כל הקולות של הקהילה במקום אחד.</p>
    </header>

    <div className="rt-preview-bar" role="group" aria-label="תצוגת בדיקה">
      <span>תצוגה</span>
      <button type="button" aria-pressed={!manager} onClick={() => patch(n => n.delete("v"))}>מבקר</button>
      <button type="button" aria-pressed={manager} onClick={() => patch(n => n.set("v", "admin"))}>מנהל</button>
      {manager && <button type="button" aria-pressed={params.get("m") === "sample"} onClick={() => patch(n => (n.get("m") === "sample" ? n.delete("m") : n.set("m", "sample")))}>מדדים מחוברים (הדגמה)</button>}
      <Link to="/community?view=tour" className="rt-prev">הסיור הקודם להשוואה</Link>
    </div>

    <nav className="rt-chapters" aria-label="פרקי הסיור">
      {CHAPTERS.map(c => <button key={c.id} type="button" aria-current={c.id === chapter ? "true" : undefined} onClick={() => patch(n => n.set("c", c.id))}>{c.label}</button>)}
    </nav>

    {chapter === "community" && <div className="rt-alts" role="group" aria-label="שלוש חלופות לקהילה">
      {ALTERNATIVES.map(a => <button key={a.id} type="button" aria-pressed={a.id === alt} onClick={() => patch(n => n.set("alt", a.id))}><b>{a.label}</b></button>)}
      <p>{current.ask}</p>
    </div>}

    <main className="rt-main" id="rt-main" key={chapter + (chapter === "community" ? alt : "")}>
      {chapter === "community" && alt === "river" && <River entries={entries} viewer={viewer} />}
      {chapter === "community" && alt === "scroll" && <Scroll entries={entries} viewer={viewer} />}
      {chapter === "community" && alt === "sky" && <Sky entries={entries} viewer={viewer} />}
      {chapter === "square" && <Square entries={entries} viewer={viewer} onOpen={openResearcher} metrics={metrics} />}
      {chapter === "researcher" && <ResearcherPage entries={entries} viewer={viewer} slug={slug} onPick={s => patch(n => n.set("r", s))} metrics={metrics} />}
      {chapter === "home" && <HomeMini entries={entries} viewer={viewer} metrics={metrics} />}
      {chapter === "stats" && <Stats viewer={viewer} metrics={metrics} />}
    </main>

    {manager && <AdminDesk />}

    <footer className="rt-foot-note">
      <p>צילום של שורות ציבוריות אמיתיות מ־{frozen}, לא חי. מדגם של הפריטים האחרונים מכל מקור, ולא כל הארכיון.</p>
      <p>{tourPhoto.limits[0]}.</p>
    </footer>
  </section>;
}
