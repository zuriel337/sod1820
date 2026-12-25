// Royal Community — acceptance tour, version 4 (ZURIEL 24.12.2026, COMMUNITY_GATEWAY_337_20261224). PREVIEW ONLY (owner-review build).
// Three alternatives for the community front and the researchers' square, switchable from the phone: ?view=tour4&alt=hall|atlas|codex&room=front|square|researcher.
// The Royal Statistics figures (week clock, four-year board, conversation spiral) are set inside each one. Same entries as the earlier tours, which stay at ?view=tour, tour2, tour3.
// Site publications are on by default with a visible switch; they never count as researchers' contributions. View only: no write, no send, no live connection.
import React, { useCallback, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { applySeo } from "../../lib/seo.js";
import { tourEntries, researchers, communityEntries } from "../../lib/community/communityRoyalTour2029.js";
import { dayKey } from "../../lib/community/communityRoyal2029.js";
import { showSitePublications } from "../../lib/community/siteVsCommunity2029.js";
import { ALTS, isAlt4, DEFAULT_ALT4, ROOMS4, isRoom4, LOOK_OF_ALT } from "../../lib/community/communityRoyalTour4.js";
import { useNow } from "./RoyalT3Ago2029.jsx";
import { HallFront, HallSquare } from "./RoyalT4Hall2029.jsx";
import { AtlasFront, AtlasSquare } from "./RoyalT4Atlas2029.jsx";
import { CodexFront, CodexSquare } from "./RoyalT4Codex2029.jsx";
import Researcher from "./RoyalT3Researcher2029.jsx";
import { useMetrics } from "./RoyalTourMetrics2029.jsx";
import "../experience2029/royal2029.css";
import "./communityRoyalTour2029.css";
import "./communityRoyalTour3.css";
import "./communityRoyalTour4.css";

export default function CommunityRoyalTour4() {
  const [params, setParams] = useSearchParams();
  const all = useMemo(() => tourEntries(), []);
  const showSite = showSitePublications(params);
  const entries = useMemo(() => (showSite ? all : communityEntries(all)), [all, showSite]);
  const people = useMemo(() => communityEntries(all), [all]);   // the square and the researcher pages are the community's own
  const alt = isAlt4(params.get("alt")) ? params.get("alt") : DEFAULT_ALT4;
  const room = isRoom4(params.get("room")) ? params.get("room") : "front";
  const manager = params.get("v") === "admin";
  const viewer = useMemo(() => (manager ? { admin: true, member: true } : {}), [manager]);
  const metrics = useMetrics({ manager, wantsSample: false });
  const now = useNow();
  const slug = params.get("r") || researchers(people)[0]?.slug;
  useEffect(() => { applySeo({ title: "סיור קבלה — קהילת הרמז", description: "סיור קבלה פרטי.", path: "/community?view=tour4", noindex: true }); }, []);
  const patch = useCallback(fn => { const next = new URLSearchParams(params); fn(next); setParams(next, { replace: true, preventScrollReset: true }); }, [params, setParams]);
  const openResearcher = s => patch(n => { n.set("room", "researcher"); n.set("r", s); });
  const marksOf = s => new Set(people.filter(e => e.slug === s).map(e => dayKey(e.at)).map(d => String(d).slice(0, 10)));
  const marks = useMemo(() => marksOf(slug), [people, slug]); // eslint-disable-line react-hooks/exhaustive-deps

  return <section className="r29 rt t4" dir="rtl" lang="he" data-alt={alt} data-room={room} data-community-mode="tour4-preview" data-viewer={manager ? "manager" : "visitor"}>
    <header className="t4-masthead">
      <span className="rt-gleam" aria-hidden="true" />
      <p className="rt-seal"><span aria-hidden="true">◆</span> קהילת הרמז <span aria-hidden="true">◆</span></p>
      <h1>{room === "square" || room === "researcher" ? "כיכר החוקרים" : "הגילויים של כולנו"}</h1>
    </header>

    <nav className="t4-alts" aria-label="שלוש חלופות עיצוב">
      {ALTS.map(a => <button key={a.id} type="button" className="r29-chip" aria-pressed={a.id === alt} onClick={() => patch(n => n.set("alt", a.id))}><b>{a.label}</b></button>)}
    </nav>
    <p className="t4-ask">{ALTS.find(a => a.id === alt).ask}</p>

    <nav className="rt-chapters t4-rooms" aria-label="חדרים">
      {ROOMS4.filter(r => r[0] !== "researcher" || room === "researcher").map(([id, label]) => <button key={id} type="button" aria-current={id === room ? "true" : undefined} onClick={() => patch(n => n.set("room", id))}>{label}</button>)}
    </nav>

    {room === "front" && <div className="t3-site t4-site">
      <button type="button" className="r29-chip" role="switch" aria-checked={showSite} onClick={() => patch(n => (showSite ? n.set("site", "0") : n.delete("site")))}><i aria-hidden="true" /><span>פרסומי האתר</span><b>{showSite ? "מוצגים" : "מוסתרים"}</b></button>
    </div>}

    <main className="t4-main" id="rt-main" key={alt + room}>
      {room === "front" && alt === "hall" && <HallFront entries={entries} viewer={viewer} />}
      {room === "front" && alt === "atlas" && <AtlasFront entries={entries} viewer={viewer} now={now} />}
      {room === "front" && alt === "codex" && <CodexFront entries={entries} viewer={viewer} />}
      {room === "square" && alt === "hall" && <HallSquare entries={people} onOpen={openResearcher} />}
      {room === "square" && alt === "atlas" && <AtlasSquare entries={people} viewer={viewer} onOpen={openResearcher} />}
      {room === "square" && alt === "codex" && <CodexSquare entries={people} viewer={viewer} onOpen={openResearcher} marksOf={marksOf} />}
      {room === "researcher" && <Researcher entries={people} viewer={viewer} slug={slug} look={LOOK_OF_ALT[alt]} metrics={metrics} marks={marks} onPick={s => patch(n => n.set("r", s))} onSquare={() => patch(n => n.set("room", "square"))} />}
    </main>
  </section>;
}
