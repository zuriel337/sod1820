// Royal Community — acceptance tour, version 3 (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224). PREVIEW ONLY (owner-review build).
// Three complete royal looks over the SAME entries: switch between them from the phone. The earlier tours stay at ?view=tour and ?view=tour2.
// Visitor face: the material itself, relative times, site publications on by default and kept visibly apart from the community's own.
// Everything technical (frozen dates, readers, the closed groups' samples) lives on the manager's desk (&v=admin) and nowhere else.
// View only: no write, no send, no live connection.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { applySeo } from "../../lib/seo.js";
import { tourEntries, researchers, communityEntries } from "../../lib/community/communityRoyalTour2029.js";
import { LOOKS, isLook, DEFAULT_LOOK } from "../../lib/community/communityRoyalTour3.js";
import { dayKey } from "../../lib/community/communityRoyal2029.js";
import { showSitePublications } from "../../lib/community/siteVsCommunity2029.js";
import { River, Scroll, Sky } from "./RoyalTourCommunity2029.jsx";
import { Square } from "./RoyalTourPeople2029.jsx";
import { Constellation, Rail } from "./RoyalT3Square2029.jsx";
import Researcher from "./RoyalT3Researcher2029.jsx";
import Findings from "./RoyalTourFindings2029.jsx";
import HomeMini from "./RoyalTourHome2029.jsx";
import { Sheet, Figure, Crown } from "./RoyalTourRhythm2029.jsx";
import { useMetrics } from "./RoyalTourMetrics2029.jsx";
import Desk from "./RoyalT3Desk2029.jsx";
import "../experience2029/royal2029.css";
import "./communityRoyalTour2029.css";
import "./communityRoyalTour3.css";

const ROOMS = [["community", "הקהילה"], ["square", "החוקרים"], ["researcher", "חוקר"], ["findings", "מספרים"], ["home", "הבית"]];
const isRoom = id => ROOMS.some(r => r[0] === id);

export default function CommunityRoyalTour3() {
  const [params, setParams] = useSearchParams();
  const all = useMemo(() => tourEntries(), []);
  const manager = params.get("v") === "admin";
  const showSite = showSitePublications(params);
  const entries = useMemo(() => (showSite ? all : communityEntries(all)), [all, showSite]);
  const look = isLook(params.get("look")) ? params.get("look") : DEFAULT_LOOK;
  const room = isRoom(params.get("c")) ? params.get("c") : "community";
  const viewer = useMemo(() => (manager ? { admin: true, member: true } : {}), [manager]);
  const metrics = useMetrics({ manager, wantsSample: false });
  const [sheet, setSheet] = useState(null);
  const slug = params.get("r") || researchers(communityEntries(all))[0]?.slug;
  useEffect(() => { applySeo({ title: "סיור קבלה — קהילת הרמז", description: "סיור קבלה פרטי.", path: "/community?view=tour3", noindex: true }); }, []);
  const patch = useCallback(fn => { const next = new URLSearchParams(params); fn(next); setParams(next, { replace: true, preventScrollReset: true }); }, [params, setParams]);
  const people = useMemo(() => communityEntries(all), [all]);   // the square and researcher pages are the community's own: site publications are not contributions
  const openResearcher = s => patch(n => { n.set("c", "researcher"); n.set("r", s); });
  const marks = useMemo(() => {
    const who = researchers(people).find(r => r.slug === slug);
    return new Set([...people.filter(e => e.slug === slug).map(e => dayKey(e.at)), who?.firstAt, who?.lastAt].filter(Boolean).map(d => String(d).slice(0, 10)));
  }, [people, slug]);
  const hasSiteRoom = room === "community" || room === "home";

  return <section className="r29 rt t3" dir="rtl" lang="he" data-look={look} data-community-mode="tour3-preview" data-viewer={manager ? "manager" : "visitor"}>
    <header className="rt-crown t3-crown">
      <span className="rt-gleam" aria-hidden="true" />
      <p className="rt-seal"><span aria-hidden="true">◆</span> קהילת הרמז <span aria-hidden="true">◆</span></p>
      <h1>הגילויים של כולנו</h1>
    </header>

    <nav className="t3-looks" aria-label="שלוש חלופות עיצוב">
      {LOOKS.map(l => <button key={l.id} type="button" className="r29-chip" aria-pressed={l.id === look} onClick={() => patch(n => n.set("look", l.id))}><b>{l.label}</b></button>)}
    </nav>

    <nav className="rt-chapters t3-rooms" aria-label="חדרי הקהילה">
      {ROOMS.map(([id, label]) => <button key={id} type="button" aria-current={id === room ? "true" : undefined} onClick={() => patch(n => n.set("c", id))}>{label}</button>)}
    </nav>

    {hasSiteRoom && <div className="t3-site">
      <button type="button" className="r29-chip" role="switch" aria-checked={showSite} onClick={() => patch(n => (showSite ? n.set("site", "0") : n.delete("site")))}><i aria-hidden="true" /><span>פרסומי האתר</span><b>{showSite ? "מוצגים" : "מוסתרים"}</b></button>
    </div>}

    {(room === "community" || room === "square" || room === "researcher") && <Crown place={room} metrics={metrics} slug={slug} onOpen={() => setSheet("rhythm")} />}

    <main className="rt-main" id="rt-main" key={room + look}>
      {room === "community" && look === "hall" && <River entries={entries} viewer={viewer} stat="crown" />}
      {room === "community" && look === "dome" && <Sky entries={entries} viewer={viewer} stat="crown" />}
      {room === "community" && look === "scroll" && <Scroll entries={entries} viewer={viewer} stat="crown" />}
      {room === "square" && look === "hall" && <Square entries={people} viewer={viewer} onOpen={openResearcher} metrics={metrics} stat="crown" />}
      {room === "square" && look === "dome" && <Constellation entries={people} viewer={viewer} onOpen={openResearcher} />}
      {room === "square" && look === "scroll" && <Rail entries={people} viewer={viewer} onOpen={openResearcher} />}
      {room === "researcher" && <Researcher entries={people} viewer={viewer} slug={slug} look={look} metrics={metrics} marks={marks} onPick={s => patch(n => n.set("r", s))} onSquare={() => patch(n => n.set("c", "square"))} />}
      {room === "findings" && <Findings number={Number(params.get("n")) || 1237} onNumber={x => patch(q => q.set("n", String(x)))} viewer={viewer} />}
      {room === "home" && <HomeMini entries={entries} viewer={viewer} metrics={metrics} />}
    </main>

    {manager ? <Desk look={look} /> : <p className="t3-admin"><button type="button" onClick={() => patch(n => n.set("v", "admin"))}>תצוגת מנהל</button></p>}
    {sheet === "rhythm" && <Sheet title="הקהילה בשעות ובשנים" onClose={() => setSheet(null)}>
      <Figure id="clock" /><Figure id="board" marks={room === "researcher" ? marks : null} /><Figure id="spiral" />
    </Sheet>}
  </section>;
}
